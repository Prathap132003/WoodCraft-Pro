-- Run with: supabase test db
-- Uses the demo accounts from seed.sql plus fixtures created below.
begin;
create extension if not exists pgtap with schema extensions;
select no_plan();

-- ---------------------------------------------------------------------
-- Helpers
-- ---------------------------------------------------------------------
create function pg_temp.login(uid uuid) returns void language plpgsql as $$
begin
  perform set_config('role', 'authenticated', true);
  perform set_config('request.jwt.claims', json_build_object('sub', uid, 'role', 'authenticated')::text, true);
end $$;

create function pg_temp.logout() returns void language plpgsql as $$
begin
  perform set_config('role', 'postgres', true);
  perform set_config('request.jwt.claims', '', true);
end $$;

-- Demo ids from seed.sql
--   owner    10000000-0000-4000-8000-000000000001
--   staff    10000000-0000-4000-8000-000000000002
--   customer 10000000-0000-4000-8000-000000000003  ("customer A")

-- Fixtures (as postgres) ------------------------------------------------
insert into auth.users (instance_id, id, aud, role, email, raw_user_meta_data)
values ('00000000-0000-0000-0000-000000000000', '20000000-0000-4000-8000-0000000000b1',
        'authenticated', 'authenticated', 'customer-b@test.local', '{"full_name":"Customer B"}');

update public.customers set id = '40000000-0000-4000-8000-0000000000a1'
where profile_id = '10000000-0000-4000-8000-000000000003';

insert into public.projects (id, business_id, customer_id, title, project_type, status)
select '30000000-0000-4000-8000-0000000000a1', c.business_id, c.id, 'Fixture project A', 'WARDROBES', 'IN_PROGRESS'
from public.customers c where c.profile_id = '10000000-0000-4000-8000-000000000003';
insert into public.projects (id, business_id, customer_id, title, project_type, status)
select '30000000-0000-4000-8000-0000000000b1', c.business_id, c.id, 'Fixture project B', 'WOODEN_DOORS', 'PLANNING'
from public.customers c where c.profile_id = '20000000-0000-4000-8000-0000000000b1';

insert into public.worker_assignments (business_id, worker_id, project_id)
select w.business_id, w.id, '30000000-0000-4000-8000-0000000000a1'
from public.workers w where w.profile_id = '10000000-0000-4000-8000-000000000002';

insert into storage.objects (bucket_id, name)
values ('project-files', '00000000-0000-4000-8000-000000000001/30000000-0000-4000-8000-0000000000a1/kitchen.jpg');
insert into public.project_files (business_id, project_id, storage_path, file_name, kind, is_customer_visible, uploaded_by)
values ('00000000-0000-4000-8000-000000000001', '30000000-0000-4000-8000-0000000000a1',
        '00000000-0000-4000-8000-000000000001/30000000-0000-4000-8000-0000000000a1/kitchen.jpg', 'kitchen.jpg', 'PHOTO', true,
        '10000000-0000-4000-8000-000000000001');

-- ---------------------------------------------------------------------
-- Structural guarantees
-- ---------------------------------------------------------------------
select is(
  (select count(*)::int from pg_tables where schemaname = 'public' and not rowsecurity), 0,
  'RLS is enabled on every public table');

select ok(
  (select role from public.profiles where id = '20000000-0000-4000-8000-0000000000b1') = 'CUSTOMER'
  and exists (select 1 from public.customers where profile_id = '20000000-0000-4000-8000-0000000000b1'),
  'sign-up creates a CUSTOMER profile and a linked customer record');

select is(
  (select customer_code from public.customers where profile_id = '20000000-0000-4000-8000-0000000000b1') ~ '^CUS-[0-9]{4}$',
  true, 'customer codes are generated server-side');

-- ---------------------------------------------------------------------
-- Customer isolation
-- ---------------------------------------------------------------------
select pg_temp.login('10000000-0000-4000-8000-000000000003');
select is((select count(*)::int from public.projects), 1, 'customer A sees only their own project');
select is((select count(*)::int from public.customers), 1, 'customer A sees only their own customer record');
select throws_ok(
  $$ update public.profiles set role = 'OWNER' where id = '10000000-0000-4000-8000-000000000003' $$,
  '42501', null, 'customer cannot change their own role');
select lives_ok(
  $$ update public.profiles set full_name = 'Customer A', language = 'ta' where id = '10000000-0000-4000-8000-000000000003' $$,
  'customer can edit their own name and language');
select throws_ok(
  $$ insert into public.quotations (business_id, customer_id, expiry_date, grand_total) values
     ('00000000-0000-4000-8000-000000000001', private.my_customer_id(), current_date + 1, 1) $$,
  '42501', null, 'customer cannot write quotations directly');
select throws_ok(
  $$ select public.set_user_role('10000000-0000-4000-8000-000000000003', 'OWNER') $$,
  '42501', null, 'customer cannot call set_user_role');
select throws_ok($$ select public.owner_dashboard_stats() $$, '42501', null, 'customer cannot read owner dashboard');
select is((select count(*)::int from storage.objects where bucket_id = 'project-files'), 1,
  'customer A can read customer-visible files of their project');
select pg_temp.logout();

select pg_temp.login('20000000-0000-4000-8000-0000000000b1');
select is((select count(*)::int from public.projects where id = '30000000-0000-4000-8000-0000000000a1'), 0,
  'customer B cannot see customer A''s project');
select is((select count(*)::int from storage.objects where bucket_id = 'project-files'), 0,
  'customer B cannot read customer A''s project files');
select throws_ok(
  $$ insert into public.enquiries (customer_id, project_type, description)
     values ('40000000-0000-4000-8000-0000000000a1', 'WARDROBES', 'Trying to impersonate') $$,
  '42501', null, 'customer B cannot file an enquiry as customer A');
select lives_ok(
  $$ insert into public.enquiries (customer_id, project_type, description, budget)
     values (private.my_customer_id(), 'KITCHEN_INTERIORS', 'Need a modular kitchen', 200000) $$,
  'customer B can submit their own enquiry');
select pg_temp.logout();

select is((select count(*)::int from public.notifications
           where recipient_id = '10000000-0000-4000-8000-000000000001' and type = 'NEW_ENQUIRY'), 1,
  'owner is notified about the new enquiry');

-- ---------------------------------------------------------------------
-- Staff access is limited to assigned projects
-- ---------------------------------------------------------------------
select pg_temp.login('10000000-0000-4000-8000-000000000002');
select results_eq(
  $$ select id from public.projects $$,
  $$ values ('30000000-0000-4000-8000-0000000000a1'::uuid) $$,
  'staff sees only the assigned project');
select lives_ok(
  $$ insert into public.measurements (project_id, title) values ('30000000-0000-4000-8000-0000000000a1', 'Bedroom') $$,
  'staff can add measurements to an assigned project');
select throws_ok(
  $$ insert into public.measurements (project_id, title) values ('30000000-0000-4000-8000-0000000000b1', 'Hall') $$,
  '42501', null, 'staff cannot add measurements to an unassigned project');
select lives_ok(
  $$ select public.update_project_status('30000000-0000-4000-8000-0000000000a1', null, 40, 'Carcass assembled') $$,
  'staff can post progress on an assigned project');
select throws_ok(
  $$ select public.update_project_status('30000000-0000-4000-8000-0000000000a1', 'CANCELLED') $$,
  '42501', null, 'staff cannot cancel a project');
select is((select count(*)::int from public.quotations), 0, 'staff cannot see quotations');
select throws_ok(
  $$ select public.record_stock_transaction(gen_random_uuid(), 'CONSUMPTION', 1, 'test') $$,
  'P0002', null, 'staff without inventory permission cannot move stock');
select is((select count(*)::int from storage.objects where bucket_id = 'project-files'), 1,
  'staff can read files of an assigned project');
select pg_temp.logout();

select is((select progress_percent from public.projects where id = '30000000-0000-4000-8000-0000000000a1'), 40,
  'progress update is applied to the project');

-- ---------------------------------------------------------------------
-- Inserts through PostgREST use RETURNING; the new row must be readable.
-- ---------------------------------------------------------------------
select pg_temp.login('10000000-0000-4000-8000-000000000001');
select lives_ok($$ insert into public.customers (full_name, phone) values ('Returning Test', '9840012345') returning id $$,
  'owner can insert a customer with RETURNING');
select lives_ok($$ insert into public.enquiries (customer_id, project_type, description)
  select id, 'WARDROBES', 'Owner-captured enquiry' from public.customers where full_name = 'Returning Test' returning id $$,
  'owner can insert an enquiry with RETURNING');
select lives_ok($$ insert into public.projects (customer_id, title, project_type)
  select id, 'Returning project', 'WARDROBES' from public.customers where full_name = 'Returning Test' returning id $$,
  'owner can insert a project with RETURNING');
select pg_temp.logout();

select pg_temp.login('20000000-0000-4000-8000-0000000000b1');
select lives_ok($$
  insert into public.enquiries (customer_id, project_type, description)
  values (private.my_customer_id(), 'WOODEN_DOORS', 'Main door replacement') returning id
$$, 'customer can insert their own enquiry with RETURNING');
select pg_temp.logout();

-- ---------------------------------------------------------------------
-- Quotation workflow (server-side totals, versioned approval)
-- ---------------------------------------------------------------------
select pg_temp.login('10000000-0000-4000-8000-000000000001');
select lives_ok($$
  select public.save_quotation(
    null,
    (select id from public.customers where profile_id = '10000000-0000-4000-8000-000000000003'),
    '30000000-0000-4000-8000-0000000000a1', current_date, current_date + 30,
    500, 0, 0, 100, 18, 'Terms', null,
    '[{"item_name":"Wardrobe shutter","quantity":2.5,"rate":1000.10,"amount":999999}]'::jsonb)
$$, 'owner saves a quotation');
select results_eq(
  $$ select items_subtotal, subtotal, taxable_amount, tax_amount, grand_total from public.quotations $$,
  $$ values (2500.25::numeric, 3000.25::numeric, 2900.25::numeric, 522.05::numeric, 3422.30::numeric) $$,
  'totals are computed by the server, ignoring client-supplied amounts');
select is((select amount from public.quotation_items), 2500.25::numeric, 'line amount = round(qty × rate, 2)');
select throws_ok($$
  select public.save_quotation(null, (select id from public.customers where profile_id = '10000000-0000-4000-8000-000000000003'),
    null, current_date, current_date + 30, 0, 0, 0, 5000, 18, null, null,
    '[{"item_name":"Shelf","quantity":1,"rate":100}]'::jsonb)
$$, '22023', 'Discount cannot exceed the subtotal', 'discount larger than subtotal is rejected');
select pg_temp.logout();

select pg_temp.login('10000000-0000-4000-8000-000000000003');
select is((select count(*)::int from public.quotations), 0, 'customer cannot see draft quotations');
select pg_temp.logout();

select pg_temp.login('10000000-0000-4000-8000-000000000001');
select lives_ok($$ select public.send_quotation((select id from public.quotations limit 1)) $$, 'owner sends the quotation');
select pg_temp.logout();

select pg_temp.login('20000000-0000-4000-8000-0000000000b1');
select throws_ok($$ select public.respond_to_quotation('00000000-0000-0000-0000-000000000000', true, 1) $$,
  'P0002', null, 'unknown quotation is rejected');
select pg_temp.logout();

select pg_temp.login('10000000-0000-4000-8000-000000000003');
select is((select count(*)::int from public.quotations), 1, 'customer sees the sent quotation');
select throws_ok($$ select public.respond_to_quotation((select id from public.quotations limit 1), true, 2) $$,
  '40001', null, 'approval of a stale version is rejected');
select lives_ok($$ select public.respond_to_quotation((select id from public.quotations limit 1), true, 1, 'Looks good') $$,
  'customer approves the current version');
select pg_temp.logout();

select pg_temp.login('20000000-0000-4000-8000-0000000000b1');
select throws_ok($$ select public.respond_to_quotation(
    (select id from public.quotations where quotation_number like 'QT-%' limit 1), false, 1) $$,
  'P0002', null, 'another customer cannot respond to the quotation');
select pg_temp.logout();

select ok(exists (
  select 1 from public.quotation_revisions r join public.quotations q on q.id = r.quotation_id
  where r.action = 'APPROVED' and r.version = 1 and r.customer_id = q.customer_id
    and r.actor_id = '10000000-0000-4000-8000-000000000003'),
  'approval is recorded with customer, version, actor and timestamp');
select is((select status::text from public.projects where id = '30000000-0000-4000-8000-0000000000a1'), 'IN_PROGRESS',
  'approval does not move a project backwards');

-- ---------------------------------------------------------------------
-- Invoices and payments
-- ---------------------------------------------------------------------
select pg_temp.login('10000000-0000-4000-8000-000000000001');
select lives_ok($$ select public.create_invoice_from_quotation((select id from public.quotations limit 1)) $$,
  'owner invoices the approved quotation');
select is((select grand_total from public.invoices), 3422.30::numeric, 'invoice total matches the quotation');
select throws_ok($$ select public.create_invoice_from_quotation((select id from public.quotations limit 1)) $$,
  '23505', null, 'a quotation cannot be invoiced twice');
select throws_ok($$ select public.record_payment((select id from public.invoices limit 1), 5000, current_date, 'UPI') $$,
  '22023', null, 'overpayment is rejected');
select lives_ok($$ select public.record_payment((select id from public.invoices limit 1), 1000, current_date, 'UPI', 'UTR123') $$,
  'partial payment is recorded');
select results_eq($$ select status::text, paid_amount, outstanding_amount from public.invoices $$,
  $$ values ('PARTIALLY_PAID', 1000.00::numeric, 2422.30::numeric) $$, 'invoice reflects the partial payment');
select lives_ok($$ select public.record_payment_adjustment((select id from public.payments limit 1), 'REFUND', 200, 'Returned extra amount') $$,
  'refund adjustment is recorded');
select is((select paid_amount from public.invoices), 800.00::numeric, 'refund reduces the paid amount');
select throws_ok($$ select public.cancel_invoice((select id from public.invoices limit 1), 'Wrong customer') $$,
  '22023', null, 'an invoice with payments cannot be cancelled');
select pg_temp.logout();

select throws_ok($$ update public.payments set amount = 1 $$, 'P0001', null, 'payments are immutable even for privileged roles');
select throws_ok($$ delete from public.payment_adjustments $$, 'P0001', null, 'payment adjustments are immutable');

select pg_temp.login('10000000-0000-4000-8000-000000000003');
select is((select count(*)::int from public.invoices), 1, 'customer sees their invoice');
select is((select count(*)::int from public.payments), 1, 'customer sees their payment');
select throws_ok($$ select public.record_payment((select id from public.invoices limit 1), 1, current_date, 'CASH') $$,
  '42501', null, 'customer cannot record payments');
select pg_temp.logout();

select pg_temp.login('20000000-0000-4000-8000-0000000000b1');
select is((select count(*)::int from public.invoices), 0, 'other customers cannot see the invoice');
select pg_temp.logout();

-- ---------------------------------------------------------------------
-- Inventory ledger
-- ---------------------------------------------------------------------
select pg_temp.login('10000000-0000-4000-8000-000000000001');
insert into public.materials (name, category, unit, minimum_stock) values ('18mm BWP plywood', 'PLYWOOD', 'sheet', 5);
select lives_ok($$ select public.record_stock_transaction((select id from public.materials limit 1), 'OPENING', 10, 'Opening count') $$,
  'opening stock recorded');
select throws_ok($$ select public.record_stock_transaction((select id from public.materials limit 1), 'CONSUMPTION', 15, 'Wardrobe carcass') $$,
  '22023', null, 'stock cannot go negative');
select throws_ok($$ select public.record_stock_transaction((select id from public.materials limit 1), 'CONSUMPTION', 4, '') $$,
  '22023', null, 'a reason is mandatory');
select lives_ok($$ select public.record_stock_transaction((select id from public.materials limit 1), 'CONSUMPTION', 6,
                     'Wardrobe carcass', '30000000-0000-4000-8000-0000000000a1') $$, 'consumption recorded against a project');
select is((select current_stock from public.inventory), 4.000::numeric, 'inventory balance updated');
select is((select count(*)::int from public.stock_transactions), 2, 'every change is in the stock ledger');
select throws_ok($$ update public.inventory set current_stock = 100 $$, '42501', null, 'stock cannot be edited directly');
select pg_temp.logout();

select is((select count(*)::int from public.notifications where type = 'LOW_STOCK'), 1, 'low-stock alert raised');

-- ---------------------------------------------------------------------
-- Cross-business isolation
-- ---------------------------------------------------------------------
insert into public.businesses (id, name) values ('00000000-0000-4000-8000-000000000002', 'Other Business');
insert into auth.users (instance_id, id, aud, role, email)
values ('00000000-0000-0000-0000-000000000000', '20000000-0000-4000-8000-0000000000c1', 'authenticated', 'authenticated', 'owner2@test.local');
update public.profiles set business_id = '00000000-0000-4000-8000-000000000002', role = 'OWNER'
where id = '20000000-0000-4000-8000-0000000000c1';

select pg_temp.login('20000000-0000-4000-8000-0000000000c1');
select is((select count(*)::int from public.projects), 0, 'another business''s owner sees no projects');
select is((select count(*)::int from public.invoices), 0, 'another business''s owner sees no invoices');
select is((select count(*)::int from public.customers where profile_id is distinct from auth.uid()), 0,
  'another business''s owner sees no customers');
select throws_ok($$ select public.record_payment((select id from public.invoices limit 1), 1, current_date, 'CASH') $$,
  'P0002', null, 'another business''s owner cannot record payments');
select pg_temp.logout();

-- ---------------------------------------------------------------------
-- Anonymous visitors
-- ---------------------------------------------------------------------
set local role anon;
select ok((select count(*) from public.designs) > 0, 'anonymous visitors can browse published designs');
select throws_ok($$ select count(*) from public.customers $$, '42501', null, 'anonymous visitors cannot read customers');
reset role;

select * from finish();
rollback;
