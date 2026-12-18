-- Mobile field workflows: site location, offline idempotency, optimistic
-- concurrency, material requests and push tokens.
begin;
create extension if not exists pgtap with schema extensions;
select no_plan();

create function pg_temp.login(uid uuid) returns void language plpgsql as $$
begin
  perform set_config('role', 'authenticated', true);
  perform set_config('request.jwt.claims', json_build_object('sub', uid, 'role', 'authenticated')::text, true);
end $$;

insert into public.projects (id, business_id, customer_id, title, project_type)
select '31000000-0000-4000-8000-0000000000a1', c.business_id, c.id, 'Mobile fixture', 'CUPBOARDS'
from public.customers c where c.profile_id = '10000000-0000-4000-8000-000000000003';
insert into public.projects (id, business_id, customer_id, title, project_type)
select '31000000-0000-4000-8000-0000000000a2', c.business_id, c.id, 'Unassigned fixture', 'CUPBOARDS'
from public.customers c where c.profile_id = '10000000-0000-4000-8000-000000000003';
insert into public.worker_assignments (business_id, worker_id, project_id)
select w.business_id, w.id, '31000000-0000-4000-8000-0000000000a1' from public.workers w
where w.profile_id = '10000000-0000-4000-8000-000000000002';
insert into public.project_tasks (id, business_id, project_id, title, assigned_to)
select '32000000-0000-4000-8000-000000000001', business_id, id, 'Fix hinges', '10000000-0000-4000-8000-000000000002'
from public.projects where id = '31000000-0000-4000-8000-0000000000a1';

select pg_temp.login('10000000-0000-4000-8000-000000000002');
select lives_ok($$ select public.set_project_site_location('31000000-0000-4000-8000-0000000000a1', 11.0168, 76.9558) $$,
  'assigned staff can record the site location');
select throws_ok($$ select public.set_project_site_location('31000000-0000-4000-8000-0000000000a2', 11.0, 76.9) $$,
  'P0002', null, 'staff cannot set location on an unassigned project');
select throws_ok($$ select public.set_project_site_location('31000000-0000-4000-8000-0000000000a1', 120, 76.9) $$,
  '22023', null, 'invalid coordinates are rejected');

-- Offline replay: the same client_op_id can never create a duplicate row.
select lives_ok($$ insert into public.project_updates (project_id, message, client_op_id)
  values ('31000000-0000-4000-8000-0000000000a1', 'Offline note', '33000000-0000-4000-8000-000000000001') $$,
  'queued note inserted');
select throws_ok($$ insert into public.project_updates (project_id, message, client_op_id)
  values ('31000000-0000-4000-8000-0000000000a1', 'Offline note', '33000000-0000-4000-8000-000000000001') $$,
  '23505', null, 'a replayed note with the same op id is rejected');
select lives_ok($$ select public.update_project_status('31000000-0000-4000-8000-0000000000a1', null, 30, 'Queued', true,
  '33000000-0000-4000-8000-000000000002') $$, 'queued status update applied');
select lives_ok($$ select public.update_project_status('31000000-0000-4000-8000-0000000000a1', null, 30, 'Queued', true,
  '33000000-0000-4000-8000-000000000002') $$, 'replaying the same status op is a no-op');
select is((select count(*)::int from public.project_updates where client_op_id = '33000000-0000-4000-8000-000000000002'), 1,
  'replayed status update recorded once');

-- Optimistic concurrency used by the offline task queue.
update public.project_tasks set status = 'IN_PROGRESS'
where id = '32000000-0000-4000-8000-000000000001'
  and updated_at = (select updated_at from public.project_tasks where id = '32000000-0000-4000-8000-000000000001');
select is((select status::text from public.project_tasks where id = '32000000-0000-4000-8000-000000000001'), 'IN_PROGRESS',
  'task update with the current version applies');
update public.project_tasks set status = 'DONE'
where id = '32000000-0000-4000-8000-000000000001' and updated_at = '2000-01-01';
select is((select status::text from public.project_tasks where id = '32000000-0000-4000-8000-000000000001'), 'IN_PROGRESS',
  'task update with a stale version changes nothing');
select throws_ok($$ update public.project_tasks set title = 'Renamed' where id = '32000000-0000-4000-8000-000000000001' $$,
  '42501', null, 'staff cannot edit task details, only status');

-- Material requests: staff on assigned projects only.
select lives_ok($$ insert into public.material_requests (project_id, item_name, quantity, unit, client_op_id)
  values ('31000000-0000-4000-8000-0000000000a1', 'Soft-close hinges', 12, 'nos', gen_random_uuid()) $$,
  'staff can request material');
select throws_ok($$ insert into public.material_requests (project_id, item_name, quantity, unit)
  values ('31000000-0000-4000-8000-0000000000a2', 'Handles', 4, 'nos') $$, '42501', null, 'not for unassigned projects');

-- Push tokens are bound to the caller and re-bound on a shared phone.
select lives_ok($$ select public.register_push_token('ExponentPushToken[device-0001]', 'android', 'Test phone') $$,
  'staff registers a push token');
select pg_temp.login('10000000-0000-4000-8000-000000000003');
select lives_ok($$ select public.register_push_token('ExponentPushToken[device-0001]', 'android', 'Shared phone') $$,
  'token re-binds to the new user');
select results_eq($$ select profile_id from public.device_push_tokens $$,
  $$ values ('10000000-0000-4000-8000-000000000003'::uuid) $$, 'customer sees only their own token, now bound to them');
select throws_ok($$ select public.set_project_site_location('31000000-0000-4000-8000-0000000000a1', 11.0, 76.9) $$,
  'P0002', null, 'customers cannot set site locations');

select * from finish();
rollback;
