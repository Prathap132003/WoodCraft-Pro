-- =====================================================================
-- WoodCraft Pro – security: helpers, triggers, grants, RLS, storage
--
-- Model:
--   * Every table has RLS enabled.
--   * Table privileges are granted per column where clients may write.
--     Financial tables (quotations, invoices, payments, stock) are
--     SELECT-only for clients; all writes go through SECURITY DEFINER
--     functions in 20261218000003_workflows.sql.
--   * New sign-ups are always CUSTOMER. Only an OWNER can promote users
--     (public.set_user_role). The first OWNER is promoted from the SQL
--     editor with the service role (see README).
-- =====================================================================

grant usage on schema private to authenticated, anon;

-- ---------------------------------------------------------------------
-- Identity helpers (SECURITY DEFINER so they can read profiles without
-- recursing into profiles' own RLS policies)
-- ---------------------------------------------------------------------
create or replace function private.my_business_id()
returns uuid language sql stable security definer set search_path = '' as $$
  select p.business_id from public.profiles p where p.id = auth.uid() and p.is_active
$$;

create or replace function private.my_role()
returns public.user_role language sql stable security definer set search_path = '' as $$
  select p.role from public.profiles p where p.id = auth.uid() and p.is_active
$$;

create or replace function private.is_owner()
returns boolean language sql stable security definer set search_path = '' as $$
  select coalesce((select p.role = 'OWNER' from public.profiles p where p.id = auth.uid() and p.is_active), false)
$$;

create or replace function private.is_staff()
returns boolean language sql stable security definer set search_path = '' as $$
  select coalesce((select p.role = 'STAFF' from public.profiles p where p.id = auth.uid() and p.is_active), false)
$$;

create or replace function private.is_team()
returns boolean language sql stable security definer set search_path = '' as $$
  select coalesce((select p.role in ('OWNER', 'STAFF') from public.profiles p where p.id = auth.uid() and p.is_active), false)
$$;

-- True when the caller is an active OWNER of business b.
create or replace function private.owns_business(b uuid)
returns boolean language sql stable security definer set search_path = '' as $$
  select exists (
    select 1 from public.profiles p
    where p.id = auth.uid() and p.is_active and p.role = 'OWNER' and p.business_id = b
  )
$$;

-- True when the caller is an active OWNER or STAFF member of business b.
create or replace function private.in_team_of(b uuid)
returns boolean language sql stable security definer set search_path = '' as $$
  select exists (
    select 1 from public.profiles p
    where p.id = auth.uid() and p.is_active and p.role in ('OWNER', 'STAFF') and p.business_id = b
  )
$$;

create or replace function private.has_permission(perm text)
returns boolean language sql stable security definer set search_path = '' as $$
  select private.is_owner() or exists (
    select 1 from public.staff_permissions sp
    join public.profiles p on p.id = sp.profile_id
    where sp.profile_id = auth.uid() and sp.permission = perm and p.is_active and p.role = 'STAFF'
  )
$$;

create or replace function private.my_customer_id()
returns uuid language sql stable security definer set search_path = '' as $$
  select c.id from public.customers c
  join public.profiles p on p.id = c.profile_id
  where c.profile_id = auth.uid() and c.deleted_at is null and p.is_active
$$;

create or replace function private.my_worker_id()
returns uuid language sql stable security definer set search_path = '' as $$
  select w.id from public.workers w where w.profile_id = auth.uid() and w.deleted_at is null and w.is_active
$$;

create or replace function private.is_assigned(project uuid)
returns boolean language sql stable security definer set search_path = '' as $$
  select exists (
    select 1 from public.worker_assignments wa
    join public.workers w on w.id = wa.worker_id
    where wa.project_id = project and wa.unassigned_at is null
      and w.profile_id = auth.uid() and w.is_active and w.deleted_at is null
  )
$$;

-- Owner of the project's business, or STAFF actively assigned to it.
create or replace function private.can_work_on_project(project uuid)
returns boolean language sql stable security definer set search_path = '' as $$
  select exists (
    select 1 from public.projects pr
    where pr.id = project and pr.deleted_at is null
      and (private.owns_business(pr.business_id)
           or (private.in_team_of(pr.business_id) and private.is_staff() and private.is_assigned(pr.id)))
  )
$$;

-- The caller is the customer the project belongs to.
create or replace function private.is_project_customer(project uuid)
returns boolean language sql stable security definer set search_path = '' as $$
  select exists (
    select 1 from public.projects pr
    where pr.id = project and pr.deleted_at is null and pr.customer_id = private.my_customer_id()
  )
$$;

create or replace function private.can_view_project(project uuid)
returns boolean language sql stable security definer set search_path = '' as $$
  select private.can_work_on_project(project) or private.is_project_customer(project)
$$;

create or replace function private.can_view_enquiry(enquiry uuid)
returns boolean language sql stable security definer set search_path = '' as $$
  select exists (
    select 1 from public.enquiries e
    where e.id = enquiry and e.deleted_at is null
      and (private.owns_business(e.business_id)
           or (private.in_team_of(e.business_id)
               and (e.assigned_to = auth.uid() or private.has_permission('MANAGE_ENQUIRIES')))
           or e.customer_id = private.my_customer_id())
  )
$$;

-- STAFF member may see this customer: they work on one of the customer's
-- projects or are assigned one of the customer's enquiries.
create or replace function private.team_member_serves_customer(customer uuid)
returns boolean language sql stable security definer set search_path = '' as $$
  select exists (select 1 from public.projects pr where pr.customer_id = customer and pr.deleted_at is null and private.is_assigned(pr.id))
      or exists (select 1 from public.enquiries e where e.customer_id = customer and e.deleted_at is null and e.assigned_to = auth.uid())
$$;

create or replace function private.customer_in_business(customer uuid, b uuid)
returns boolean language sql stable security definer set search_path = '' as $$
  select exists (select 1 from public.customers c where c.id = customer and c.business_id = b and c.deleted_at is null)
$$;

create or replace function private.try_uuid(t text)
returns uuid language plpgsql immutable set search_path = '' as $$
begin
  return t::uuid;
exception when others then
  return null;
end;
$$;


-- ---------------------------------------------------------------------
-- Defaults: business_id / created_by come from the caller's session
-- ---------------------------------------------------------------------
do $$
declare t text;
begin
  foreach t in array array[
    'staff_permissions', 'customers', 'customer_addresses', 'design_categories', 'designs',
    'design_customizations', 'enquiries', 'enquiry_files', 'projects', 'project_updates',
    'project_files', 'project_milestones', 'project_tasks', 'measurements', 'measurement_items',
    'suppliers', 'materials', 'workers', 'worker_assignments', 'attendance', 'material_requests',
    'expenses', 'appointments'
  ] loop
    execute format('alter table public.%I alter column business_id set default private.my_business_id()', t);
  end loop;

  foreach t in array array[
    'customers', 'designs', 'enquiries', 'projects', 'project_milestones', 'project_tasks',
    'measurements', 'measurement_items', 'expenses', 'appointments'
  ] loop
    execute format('alter table public.%I alter column created_by set default auth.uid()', t);
  end loop;
end $$;

alter table public.project_updates alter column author_id set default auth.uid();
alter table public.project_files alter column uploaded_by set default auth.uid();
alter table public.enquiry_files alter column uploaded_by set default auth.uid();
alter table public.material_requests alter column requested_by set default auth.uid();
alter table public.worker_assignments alter column assigned_by set default auth.uid();
alter table public.attendance alter column recorded_by set default auth.uid();
alter table public.staff_permissions alter column granted_by set default auth.uid();
alter table public.favourites alter column profile_id set default auth.uid();

-- ---------------------------------------------------------------------
-- Document numbering
-- ---------------------------------------------------------------------
create or replace function private.next_document_number(p_business uuid, p_doc_type text, p_prefix text, p_yearly boolean)
returns text language plpgsql security definer set search_path = '' as $$
declare
  v_period text := case when p_yearly then to_char(now() at time zone 'Asia/Kolkata', 'YYYY') else 'ALL' end;
  v_value int;
begin
  insert into public.document_sequences as ds (business_id, doc_type, period, last_value)
  values (p_business, p_doc_type, v_period, 1)
  on conflict on constraint document_sequences_pkey
  do update set last_value = ds.last_value + 1
  returning ds.last_value into v_value;

  return p_prefix || '-' || case when p_yearly then v_period || '-' else '' end || lpad(v_value::text, 4, '0');
end;
$$;

-- TG_ARGV: column, doc_type, prefix, yearly
create or replace function private.assign_document_number()
returns trigger language plpgsql security definer set search_path = '' as $$
declare
  v_col text := tg_argv[0];
begin
  if coalesce(to_jsonb(new) ->> v_col, '') = '' then
    new := jsonb_populate_record(new, jsonb_build_object(
      v_col, private.next_document_number(new.business_id, tg_argv[1], tg_argv[2], tg_argv[3]::boolean)));
  end if;
  return new;
end;
$$;

-- '' default keeps the columns optional for inserts; the trigger replaces it.
alter table public.customers alter column customer_code set default '';
alter table public.enquiries alter column enquiry_number set default '';
alter table public.projects alter column project_number set default '';
alter table public.quotations alter column quotation_number set default '';
alter table public.invoices alter column invoice_number set default '';
alter table public.payments alter column receipt_number set default '';
alter table public.expenses alter column expense_number set default '';
alter table public.materials alter column material_code set default '';
alter table public.purchases alter column purchase_number set default '';

create trigger assign_number before insert on public.customers
  for each row execute function private.assign_document_number('customer_code', 'customer', 'CUS', 'false');
create trigger assign_number before insert on public.enquiries
  for each row execute function private.assign_document_number('enquiry_number', 'enquiry', 'ENQ', 'true');
create trigger assign_number before insert on public.projects
  for each row execute function private.assign_document_number('project_number', 'project', 'PRJ', 'true');
create trigger assign_number before insert on public.quotations
  for each row execute function private.assign_document_number('quotation_number', 'quotation', 'QT', 'true');
create trigger assign_number before insert on public.invoices
  for each row execute function private.assign_document_number('invoice_number', 'invoice', 'INV', 'true');
create trigger assign_number before insert on public.payments
  for each row execute function private.assign_document_number('receipt_number', 'receipt', 'RCPT', 'true');
create trigger assign_number before insert on public.expenses
  for each row execute function private.assign_document_number('expense_number', 'expense', 'EXP', 'true');
create trigger assign_number before insert on public.materials
  for each row execute function private.assign_document_number('material_code', 'material', 'MAT', 'false');
create trigger assign_number before insert on public.purchases
  for each row execute function private.assign_document_number('purchase_number', 'purchase', 'PUR', 'true');

-- ---------------------------------------------------------------------
-- New auth user -> profile (+ customer record). Role is always CUSTOMER;
-- anything in raw_user_meta_data.role is ignored.
-- ---------------------------------------------------------------------
create or replace function private.handle_new_user()
returns trigger language plpgsql security definer set search_path = '' as $$
declare
  v_business uuid;
  v_name text;
  v_phone text;
  v_lang public.app_language;
begin
  select id into v_business from public.businesses order by created_at limit 1;
  if v_business is null then
    raise exception 'WoodCraft Pro: no business configured. Run supabase/seed.sql or create a business first.';
  end if;

  v_name := nullif(trim(coalesce(new.raw_user_meta_data ->> 'full_name', '')), '');
  if v_name is null then
    v_name := coalesce(nullif(split_part(coalesce(new.email, ''), '@', 1), ''), 'Customer');
  end if;
  v_name := left(v_name, 120);
  if length(v_name) < 2 then v_name := 'Customer'; end if;

  v_phone := coalesce(nullif(new.phone, ''), new.raw_user_meta_data ->> 'phone');
  if v_phone is not null and v_phone !~ '^\+?[0-9 ]{7,20}$' then v_phone := null; end if;

  v_lang := case when new.raw_user_meta_data ->> 'language' = 'ta' then 'ta' else 'en' end;

  insert into public.profiles (id, business_id, role, full_name, phone, email, language)
  values (new.id, v_business, 'CUSTOMER', v_name, v_phone, new.email, v_lang);

  insert into public.customers (business_id, profile_id, full_name, phone, email, created_by)
  values (v_business, new.id, v_name, v_phone, new.email, new.id);

  return new;
end;
$$;

create trigger on_auth_user_created
  after insert on auth.users
  for each row execute function private.handle_new_user();

-- ---------------------------------------------------------------------
-- Audit log
-- ---------------------------------------------------------------------
create or replace function private.audit_row()
returns trigger language plpgsql security definer set search_path = '' as $$
declare
  v_row jsonb := to_jsonb(coalesce(new, old));
begin
  insert into public.audit_logs (business_id, actor_id, table_name, record_id, action, old_data, new_data)
  values (
    private.try_uuid(v_row ->> 'business_id'),
    auth.uid(),
    tg_table_name,
    coalesce(v_row ->> 'id', v_row ->> 'material_id'),
    tg_op,
    case when tg_op in ('UPDATE', 'DELETE') then to_jsonb(old) end,
    case when tg_op in ('INSERT', 'UPDATE') then to_jsonb(new) end
  );
  return null;
end;
$$;

do $$
declare t text;
begin
  foreach t in array array[
    'profiles', 'staff_permissions', 'customers', 'projects', 'quotations', 'invoices', 'payments',
    'payment_adjustments', 'materials', 'inventory', 'expenses', 'worker_assignments', 'business_settings'
  ] loop
    execute format(
      'create trigger audit after insert or update or delete on public.%I
         for each row execute function private.audit_row()', t);
  end loop;
end $$;

-- Ledgers are append-only, even for SECURITY DEFINER code.
create or replace function private.prevent_mutation()
returns trigger language plpgsql set search_path = '' as $$
begin
  raise exception '% rows are immutable; record an adjustment instead', tg_table_name
    using errcode = 'P0001';
end;
$$;

do $$
declare t text;
begin
  foreach t in array array['payments', 'payment_adjustments', 'stock_transactions', 'quotation_revisions', 'audit_logs'] loop
    execute format(
      'create trigger immutable before update or delete on public.%I
         for each row execute function private.prevent_mutation()', t);
  end loop;
end $$;

-- Staff may only move a task's status; everything else is owner-only.
create or replace function private.guard_task_update()
returns trigger language plpgsql set search_path = '' as $$
begin
  if not private.is_owner() then
    if (new.title, new.description, new.assigned_to, new.due_date, new.priority, new.project_id, new.milestone_id, new.business_id)
       is distinct from
       (old.title, old.description, old.assigned_to, old.due_date, old.priority, old.project_id, old.milestone_id, old.business_id) then
      raise exception 'Only the owner can edit task details' using errcode = '42501';
    end if;
  end if;
  new.completed_at := case when new.status = 'DONE' then coalesce(old.completed_at, now()) else null end;
  return new;
end;
$$;
create trigger guard_task_update before update on public.project_tasks
  for each row execute function private.guard_task_update();

create or replace function private.stamp_material_request_response()
returns trigger language plpgsql set search_path = '' as $$
begin
  if new.status is distinct from old.status then
    new.responded_by := auth.uid();
    new.responded_at := now();
  end if;
  return new;
end;
$$;
create trigger stamp_response before update on public.material_requests
  for each row execute function private.stamp_material_request_response();

create or replace function private.stamp_milestone_completion()
returns trigger language plpgsql set search_path = '' as $$
begin
  new.completed_at := case when new.status = 'DONE' then coalesce(old.completed_at, now()) else null end;
  return new;
end;
$$;
create trigger stamp_completion before update on public.project_milestones
  for each row execute function private.stamp_milestone_completion();

-- =====================================================================
-- PRIVILEGES
-- =====================================================================
revoke all on all tables in schema public from anon, authenticated;
revoke all on all sequences in schema public from anon, authenticated;

-- Public (anon) read: business contact card + published design catalogue.
grant select (id, name, tagline, phone, whatsapp, email, address_line, city, state, postal_code, logo_path)
  on public.businesses to anon;
grant select on public.design_categories, public.designs, public.design_customizations to anon;

-- Authenticated read access (RLS narrows every row).
grant select on
  public.businesses, public.business_settings, public.profiles, public.staff_permissions,
  public.customers, public.customer_addresses, public.design_categories, public.designs,
  public.design_customizations, public.favourites, public.enquiries, public.enquiry_files,
  public.projects, public.project_updates, public.project_files, public.project_milestones,
  public.project_tasks, public.measurements, public.measurement_items, public.suppliers,
  public.materials, public.inventory, public.purchases, public.purchase_items,
  public.stock_transactions, public.workers, public.worker_assignments, public.attendance,
  public.material_requests, public.quotations, public.quotation_items, public.quotation_revisions,
  public.invoices, public.invoice_items, public.payments, public.payment_adjustments,
  public.expenses, public.appointments, public.notifications, public.device_push_tokens,
  public.audit_logs
to authenticated;

-- Column-scoped writes.
grant update (name, legal_name, tagline, phone, whatsapp, email, address_line, city, state, postal_code, gstin, logo_path)
  on public.businesses to authenticated;
grant update (tax_label, default_tax_rate, quotation_validity_days, invoice_due_days, quotation_terms,
              invoice_terms, bank_details, upi_id, default_length_unit, attendance_enabled)
  on public.business_settings to authenticated;
grant update (full_name, phone, avatar_path, language) on public.profiles to authenticated;
grant insert (profile_id, permission), delete on public.staff_permissions to authenticated;

grant insert (full_name, phone, alt_phone, email, address_line, city, state, postal_code, site_location, site_lat, site_lng, notes),
      update (full_name, phone, alt_phone, email, address_line, city, state, postal_code, site_location, site_lat, site_lng, notes, deleted_at)
  on public.customers to authenticated;
grant insert (customer_id, label, address_line, city, state, postal_code, lat, lng, is_primary),
      update (label, address_line, city, state, postal_code, lat, lng, is_primary), delete
  on public.customer_addresses to authenticated;

grant insert (slug, name_en, name_ta, sort_order), update (name_en, name_ta, sort_order), delete
  on public.design_categories to authenticated;
grant insert (category_id, title, title_ta, description, description_ta, dimensions, material_info,
              price_estimate_min, price_estimate_max, image_paths, is_demo, is_published),
      update (category_id, title, title_ta, description, description_ta, dimensions, material_info,
              price_estimate_min, price_estimate_max, image_paths, is_demo, is_published, deleted_at)
  on public.designs to authenticated;
grant insert (design_id, option_type, name, value, price_delta, sort_order),
      update (option_type, name, value, price_delta, sort_order), delete
  on public.design_customizations to authenticated;
grant insert (design_id), delete on public.favourites to authenticated;

grant insert (customer_id, project_type, description, budget, site_address, preferred_date, source, design_id, assigned_to),
      update (project_type, description, budget, site_address, preferred_date, status, assigned_to, deleted_at)
  on public.enquiries to authenticated;
grant insert (enquiry_id, storage_path, file_name, mime_type, size_bytes), delete on public.enquiry_files to authenticated;

grant insert (customer_id, enquiry_id, title, project_type, description, site_address, site_lat, site_lng,
              start_date, expected_completion_date, budget, status),
      update (title, project_type, description, site_address, site_lat, site_lng, start_date,
              expected_completion_date, actual_completion_date, budget, cover_photo_path, deleted_at)
  on public.projects to authenticated;
grant insert (project_id, update_type, message, is_customer_visible, client_op_id) on public.project_updates to authenticated;
grant insert (project_id, storage_path, file_name, mime_type, size_bytes, kind, stage, caption, is_customer_visible, client_op_id),
      update (caption, is_customer_visible, deleted_at)
  on public.project_files to authenticated;
grant insert (project_id, title, description, due_date, status, sort_order),
      update (title, description, due_date, status, sort_order), delete
  on public.project_milestones to authenticated;
grant insert (project_id, milestone_id, title, description, assigned_to, due_date, status, priority),
      update (milestone_id, title, description, assigned_to, due_date, status, priority), delete
  on public.project_tasks to authenticated;

grant insert (project_id, title, taken_on, notes, client_op_id), update (title, taken_on, notes), delete
  on public.measurements to authenticated;
grant insert (measurement_id, room, item_name, category, width_mm, height_mm, depth_mm, thickness_mm, input_unit, quantity, notes, photo_paths, client_op_id),
      update (room, item_name, category, width_mm, height_mm, depth_mm, thickness_mm, input_unit, quantity, notes, photo_paths), delete
  on public.measurement_items to authenticated;

grant insert (name, contact_person, phone, email, address, gstin, notes),
      update (name, contact_person, phone, email, address, gstin, notes, deleted_at)
  on public.suppliers to authenticated;
grant insert (name, category, brand, thickness, size, unit, purchase_price, selling_price, minimum_stock, supplier_id, notes),
      update (name, category, brand, thickness, size, unit, purchase_price, selling_price, minimum_stock, supplier_id, notes, is_active, deleted_at)
  on public.materials to authenticated;

grant insert (full_name, phone, trade, daily_wage, joined_on, notes),
      update (full_name, phone, trade, daily_wage, joined_on, is_active, notes, deleted_at)
  on public.workers to authenticated;
grant insert (worker_id, project_id, role_on_project), update (role_on_project, unassigned_at)
  on public.worker_assignments to authenticated;
grant insert (worker_id, work_date, status, check_in, check_out, project_id, notes),
      update (status, check_in, check_out, project_id, notes)
  on public.attendance to authenticated;
grant insert (project_id, material_id, item_name, quantity, unit, notes, client_op_id),
      update (status, response_note)
  on public.material_requests to authenticated;

grant insert (category, amount, expense_date, description, supplier_id, project_id, payment_method, receipt_path),
      update (category, amount, expense_date, description, supplier_id, project_id, payment_method, receipt_path, deleted_at)
  on public.expenses to authenticated;

grant insert (customer_id, project_id, enquiry_id, appointment_type, title, notes, starts_at, ends_at, address, lat, lng, assigned_to, status, reminder_minutes),
      update (customer_id, project_id, appointment_type, title, notes, starts_at, ends_at, address, lat, lng, assigned_to, status, reminder_minutes),
      delete
  on public.appointments to authenticated;

grant update (read_at) on public.notifications to authenticated;
grant update (revoked_at) on public.device_push_tokens to authenticated;

-- =====================================================================
-- ROW LEVEL SECURITY
-- =====================================================================
do $$
declare t text;
begin
  for t in select tablename from pg_tables where schemaname = 'public' loop
    execute format('alter table public.%I enable row level security', t);
  end loop;
end $$;

-- BUSINESS -------------------------------------------------------------
create policy businesses_public_read on public.businesses for select to anon using (true);
create policy businesses_member_read on public.businesses for select to authenticated
  using (id = (select private.my_business_id()));
create policy businesses_owner_update on public.businesses for update to authenticated
  using (private.owns_business(id)) with check (private.owns_business(id));

create policy settings_member_read on public.business_settings for select to authenticated
  using (business_id = (select private.my_business_id()));
create policy settings_owner_update on public.business_settings for update to authenticated
  using (private.owns_business(business_id)) with check (private.owns_business(business_id));

-- document_sequences: no policies -> no client access.

-- USERS ----------------------------------------------------------------
create policy profiles_self_read on public.profiles for select to authenticated
  using (id = (select auth.uid()));
create policy profiles_owner_read on public.profiles for select to authenticated
  using (private.owns_business(business_id));
-- Everyone in the business can see who the team members are (names on updates).
create policy profiles_team_read on public.profiles for select to authenticated
  using (business_id = (select private.my_business_id()) and role in ('OWNER', 'STAFF'));
create policy profiles_self_update on public.profiles for update to authenticated
  using (id = (select auth.uid())) with check (id = (select auth.uid()));

create policy staff_permissions_read on public.staff_permissions for select to authenticated
  using (profile_id = (select auth.uid()) or private.owns_business(business_id));
create policy staff_permissions_owner_insert on public.staff_permissions for insert to authenticated
  with check (private.owns_business(business_id)
              and exists (select 1 from public.profiles p where p.id = profile_id and p.business_id = staff_permissions.business_id and p.role = 'STAFF'));
create policy staff_permissions_owner_delete on public.staff_permissions for delete to authenticated
  using (private.owns_business(business_id));

-- CUSTOMERS ------------------------------------------------------------
create policy customers_read on public.customers for select to authenticated
  using (
    profile_id = (select auth.uid())
    or (deleted_at is null and private.owns_business(business_id))
    or (deleted_at is null and private.in_team_of(business_id) and private.has_permission('VIEW_CUSTOMERS'))
    or (deleted_at is null and private.in_team_of(business_id) and private.team_member_serves_customer(id))
  );
create policy customers_owner_insert on public.customers for insert to authenticated
  with check (private.owns_business(business_id));
create policy customers_owner_update on public.customers for update to authenticated
  using (private.owns_business(business_id)) with check (private.owns_business(business_id));
create policy customers_self_update on public.customers for update to authenticated
  using (profile_id = (select auth.uid()) and deleted_at is null)
  with check (profile_id = (select auth.uid()) and deleted_at is null);

create policy customer_addresses_read on public.customer_addresses for select to authenticated
  using (exists (select 1 from public.customers c where c.id = customer_id));  -- inherits customers RLS
create policy customer_addresses_write on public.customer_addresses for all to authenticated
  using (private.owns_business(business_id)
         or customer_id = (select private.my_customer_id()))
  with check (private.customer_in_business(customer_id, business_id)
              and (private.owns_business(business_id) or customer_id = (select private.my_customer_id())));

-- DESIGNS --------------------------------------------------------------
create policy design_categories_read on public.design_categories for select to anon, authenticated using (true);
create policy design_categories_owner_write on public.design_categories for all to authenticated
  using (private.owns_business(business_id)) with check (private.owns_business(business_id));

create policy designs_public_read on public.designs for select to anon, authenticated
  using (is_published and deleted_at is null);
create policy designs_owner_read on public.designs for select to authenticated
  using (private.owns_business(business_id));
create policy designs_owner_insert on public.designs for insert to authenticated
  with check (private.owns_business(business_id));
create policy designs_owner_update on public.designs for update to authenticated
  using (private.owns_business(business_id)) with check (private.owns_business(business_id));

create policy design_customizations_read on public.design_customizations for select to anon, authenticated
  using (exists (select 1 from public.designs d where d.id = design_id));
create policy design_customizations_owner_write on public.design_customizations for all to authenticated
  using (private.owns_business(business_id)) with check (private.owns_business(business_id));

create policy favourites_own on public.favourites for all to authenticated
  using (profile_id = (select auth.uid())) with check (profile_id = (select auth.uid()));

-- ENQUIRIES ------------------------------------------------------------
-- Policies evaluate the row's own columns (not a lookup by id) so that
-- INSERT ... RETURNING can see the row being inserted.
create policy enquiries_read on public.enquiries for select to authenticated
  using (
    private.owns_business(business_id)
    or (deleted_at is null and (
          (private.in_team_of(business_id) and (assigned_to = (select auth.uid()) or private.has_permission('MANAGE_ENQUIRIES')))
          or customer_id = (select private.my_customer_id())))
  );
create policy enquiries_insert on public.enquiries for insert to authenticated
  with check (
    business_id = (select private.my_business_id())
    and status = 'NEW'
    and private.customer_in_business(customer_id, business_id)
    and (
      private.owns_business(business_id)
      or (private.has_permission('MANAGE_ENQUIRIES') and private.in_team_of(business_id))
      or (customer_id = (select private.my_customer_id()) and assigned_to is null)
    )
  );
create policy enquiries_team_update on public.enquiries for update to authenticated
  using (private.owns_business(business_id)
         or (private.in_team_of(business_id) and (assigned_to = (select auth.uid()) or private.has_permission('MANAGE_ENQUIRIES'))))
  with check (status <> 'CONVERTED'
              and (private.owns_business(business_id)
                   or (private.in_team_of(business_id) and (assigned_to = (select auth.uid()) or private.has_permission('MANAGE_ENQUIRIES')))));

create policy enquiry_files_read on public.enquiry_files for select to authenticated
  using (private.can_view_enquiry(enquiry_id));
create policy enquiry_files_insert on public.enquiry_files for insert to authenticated
  with check (private.can_view_enquiry(enquiry_id)
              and business_id = (select e.business_id from public.enquiries e where e.id = enquiry_id)
              and storage_path like business_id::text || '/' || enquiry_id::text || '/%');
create policy enquiry_files_delete on public.enquiry_files for delete to authenticated
  using (private.owns_business(business_id) or uploaded_by = (select auth.uid()));

-- PROJECTS -------------------------------------------------------------
create policy projects_read on public.projects for select to authenticated
  using (
    private.owns_business(business_id)
    or (deleted_at is null and (
          (private.is_staff() and private.in_team_of(business_id) and private.is_assigned(id))
          or customer_id = (select private.my_customer_id())))
  );
create policy projects_owner_insert on public.projects for insert to authenticated
  with check (private.owns_business(business_id) and private.customer_in_business(customer_id, business_id));
create policy projects_owner_update on public.projects for update to authenticated
  using (private.owns_business(business_id)) with check (private.owns_business(business_id));

create policy project_updates_read on public.project_updates for select to authenticated
  using (private.can_work_on_project(project_id)
         or (is_customer_visible and private.is_project_customer(project_id)));
create policy project_updates_insert on public.project_updates for insert to authenticated
  with check (author_id = (select auth.uid())
              and update_type in ('NOTE', 'PHOTO', 'VOICE_NOTE')
              and private.can_work_on_project(project_id)
              and business_id = (select pr.business_id from public.projects pr where pr.id = project_id));

create policy project_files_read on public.project_files for select to authenticated
  using (deleted_at is null and (private.can_work_on_project(project_id)
         or (is_customer_visible and private.is_project_customer(project_id))));
create policy project_files_insert on public.project_files for insert to authenticated
  with check (private.can_work_on_project(project_id)
              and business_id = (select pr.business_id from public.projects pr where pr.id = project_id)
              and storage_path like business_id::text || '/' || project_id::text || '/%');
create policy project_files_update on public.project_files for update to authenticated
  using (private.owns_business(business_id) or (uploaded_by = (select auth.uid()) and private.can_work_on_project(project_id)))
  with check (private.owns_business(business_id) or (uploaded_by = (select auth.uid()) and private.can_work_on_project(project_id)));

create policy milestones_read on public.project_milestones for select to authenticated
  using (private.can_view_project(project_id));
create policy milestones_owner_write on public.project_milestones for all to authenticated
  using (private.owns_business(business_id))
  with check (private.owns_business(business_id)
              and business_id = (select pr.business_id from public.projects pr where pr.id = project_id));

create policy tasks_read on public.project_tasks for select to authenticated
  using (private.can_work_on_project(project_id) or assigned_to = (select auth.uid()));
create policy tasks_owner_insert on public.project_tasks for insert to authenticated
  with check (private.owns_business(business_id)
              and business_id = (select pr.business_id from public.projects pr where pr.id = project_id));
create policy tasks_owner_delete on public.project_tasks for delete to authenticated
  using (private.owns_business(business_id));
create policy tasks_update on public.project_tasks for update to authenticated
  using (private.owns_business(business_id)
         or (private.can_work_on_project(project_id) and (assigned_to = (select auth.uid()) or assigned_to is null)))
  with check (private.owns_business(business_id) or private.can_work_on_project(project_id));

-- MEASUREMENTS ---------------------------------------------------------
create policy measurements_read on public.measurements for select to authenticated
  using (private.can_view_project(project_id));
create policy measurements_write on public.measurements for all to authenticated
  using (private.can_work_on_project(project_id))
  with check (private.can_work_on_project(project_id)
              and business_id = (select pr.business_id from public.projects pr where pr.id = project_id));

create policy measurement_items_read on public.measurement_items for select to authenticated
  using (exists (select 1 from public.measurements m where m.id = measurement_id));
create policy measurement_items_write on public.measurement_items for all to authenticated
  using (exists (select 1 from public.measurements m where m.id = measurement_id and private.can_work_on_project(m.project_id)))
  with check (exists (select 1 from public.measurements m
                      where m.id = measurement_id and m.business_id = measurement_items.business_id
                        and private.can_work_on_project(m.project_id)));

-- SUPPLIERS / INVENTORY ------------------------------------------------
create policy suppliers_read on public.suppliers for select to authenticated
  using (private.owns_business(business_id) or (private.in_team_of(business_id) and private.has_permission('MANAGE_INVENTORY')));
create policy suppliers_write on public.suppliers for all to authenticated
  using (private.owns_business(business_id) or (private.in_team_of(business_id) and private.has_permission('MANAGE_INVENTORY')))
  with check (private.owns_business(business_id) or (private.in_team_of(business_id) and private.has_permission('MANAGE_INVENTORY')));

-- Team members can see the material catalogue (to raise requests).
create policy materials_read on public.materials for select to authenticated
  using (private.in_team_of(business_id));
create policy materials_write on public.materials for insert to authenticated
  with check (private.owns_business(business_id) or (private.in_team_of(business_id) and private.has_permission('MANAGE_INVENTORY')));
create policy materials_update on public.materials for update to authenticated
  using (private.owns_business(business_id) or (private.in_team_of(business_id) and private.has_permission('MANAGE_INVENTORY')))
  with check (private.owns_business(business_id) or (private.in_team_of(business_id) and private.has_permission('MANAGE_INVENTORY')));

create policy inventory_read on public.inventory for select to authenticated
  using (private.in_team_of(business_id));
create policy stock_transactions_read on public.stock_transactions for select to authenticated
  using (private.owns_business(business_id) or (private.in_team_of(business_id) and private.has_permission('MANAGE_INVENTORY')));
create policy purchases_read on public.purchases for select to authenticated
  using (private.owns_business(business_id) or (private.in_team_of(business_id) and private.has_permission('MANAGE_INVENTORY')));
create policy purchase_items_read on public.purchase_items for select to authenticated
  using (exists (select 1 from public.purchases p where p.id = purchase_id));

-- STAFF / WORKSHOP -----------------------------------------------------
create policy workers_read on public.workers for select to authenticated
  using (private.owns_business(business_id) or profile_id = (select auth.uid()));
create policy workers_owner_insert on public.workers for insert to authenticated
  with check (private.owns_business(business_id));
create policy workers_owner_update on public.workers for update to authenticated
  using (private.owns_business(business_id)) with check (private.owns_business(business_id));

create policy assignments_read on public.worker_assignments for select to authenticated
  using (private.owns_business(business_id) or worker_id = (select private.my_worker_id()));
create policy assignments_owner_insert on public.worker_assignments for insert to authenticated
  with check (private.owns_business(business_id)
              and exists (select 1 from public.workers w where w.id = worker_id and w.business_id = worker_assignments.business_id and w.is_active)
              and exists (select 1 from public.projects pr where pr.id = project_id and pr.business_id = worker_assignments.business_id));
create policy assignments_owner_update on public.worker_assignments for update to authenticated
  using (private.owns_business(business_id)) with check (private.owns_business(business_id));

create policy attendance_read on public.attendance for select to authenticated
  using (private.owns_business(business_id)
         or (private.in_team_of(business_id) and private.has_permission('RECORD_ATTENDANCE'))
         or worker_id = (select private.my_worker_id()));
create policy attendance_write on public.attendance for insert to authenticated
  with check (private.owns_business(business_id) or (private.in_team_of(business_id) and private.has_permission('RECORD_ATTENDANCE')));
create policy attendance_update on public.attendance for update to authenticated
  using (private.owns_business(business_id) or (private.in_team_of(business_id) and private.has_permission('RECORD_ATTENDANCE')))
  with check (private.owns_business(business_id) or (private.in_team_of(business_id) and private.has_permission('RECORD_ATTENDANCE')));

create policy material_requests_read on public.material_requests for select to authenticated
  using (private.owns_business(business_id) or requested_by = (select auth.uid())
         or (private.in_team_of(business_id) and private.has_permission('MANAGE_INVENTORY')));
create policy material_requests_insert on public.material_requests for insert to authenticated
  with check (requested_by = (select auth.uid()) and status = 'PENDING'
              and private.can_work_on_project(project_id)
              and business_id = (select pr.business_id from public.projects pr where pr.id = project_id));
create policy material_requests_respond on public.material_requests for update to authenticated
  using (private.owns_business(business_id) or (private.in_team_of(business_id) and private.has_permission('MANAGE_INVENTORY')))
  with check (private.owns_business(business_id) or (private.in_team_of(business_id) and private.has_permission('MANAGE_INVENTORY')));

-- QUOTATIONS / INVOICES / PAYMENTS (read-only for clients) -------------
create policy quotations_read on public.quotations for select to authenticated
  using ((deleted_at is null or private.owns_business(business_id))
         and (private.owns_business(business_id)
              or (status <> 'DRAFT' and customer_id = (select private.my_customer_id()))));
create policy quotation_items_read on public.quotation_items for select to authenticated
  using (exists (select 1 from public.quotations q where q.id = quotation_id));
create policy quotation_revisions_read on public.quotation_revisions for select to authenticated
  using (private.owns_business(business_id)
         or (action <> 'SAVED' and exists (select 1 from public.quotations q where q.id = quotation_id)));

create policy invoices_read on public.invoices for select to authenticated
  using (private.owns_business(business_id) or customer_id = (select private.my_customer_id()));
create policy invoice_items_read on public.invoice_items for select to authenticated
  using (exists (select 1 from public.invoices i where i.id = invoice_id));
create policy payments_read on public.payments for select to authenticated
  using (private.owns_business(business_id) or customer_id = (select private.my_customer_id()));
create policy payment_adjustments_read on public.payment_adjustments for select to authenticated
  using (exists (select 1 from public.payments p where p.id = payment_id));

-- FINANCE ----------------------------------------------------------------
create policy expenses_owner_all on public.expenses for all to authenticated
  using (private.owns_business(business_id)) with check (private.owns_business(business_id));

-- SCHEDULING -----------------------------------------------------------
create policy appointments_read on public.appointments for select to authenticated
  using (private.owns_business(business_id)
         or (private.in_team_of(business_id) and (assigned_to = (select auth.uid()) or private.has_permission('MANAGE_APPOINTMENTS')))
         or (customer_id is not null and customer_id = (select private.my_customer_id())));
create policy appointments_insert on public.appointments for insert to authenticated
  with check (private.owns_business(business_id) or (private.in_team_of(business_id) and private.has_permission('MANAGE_APPOINTMENTS')));
create policy appointments_update on public.appointments for update to authenticated
  using (private.owns_business(business_id)
         or (private.in_team_of(business_id) and (assigned_to = (select auth.uid()) or private.has_permission('MANAGE_APPOINTMENTS'))))
  with check (private.owns_business(business_id)
              or (private.in_team_of(business_id) and (assigned_to = (select auth.uid()) or private.has_permission('MANAGE_APPOINTMENTS'))));
create policy appointments_delete on public.appointments for delete to authenticated
  using (private.owns_business(business_id));

-- NOTIFICATIONS --------------------------------------------------------
create policy notifications_own_read on public.notifications for select to authenticated
  using (recipient_id = (select auth.uid()));
create policy notifications_own_update on public.notifications for update to authenticated
  using (recipient_id = (select auth.uid())) with check (recipient_id = (select auth.uid()));

create policy push_tokens_own on public.device_push_tokens for select to authenticated
  using (profile_id = (select auth.uid()));
create policy push_tokens_own_update on public.device_push_tokens for update to authenticated
  using (profile_id = (select auth.uid())) with check (profile_id = (select auth.uid()));

-- SYSTEM ---------------------------------------------------------------
create policy audit_logs_owner_read on public.audit_logs for select to authenticated
  using (private.owns_business(business_id));

-- =====================================================================
-- STORAGE
-- Paths: <business_id>/<project_id|enquiry_id>/<file>
-- =====================================================================
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types) values
  ('project-files', 'project-files', false, 52428800,
     array['image/jpeg', 'image/png', 'image/webp', 'image/heic', 'application/pdf',
           'audio/m4a', 'audio/x-m4a', 'audio/mp4', 'audio/mpeg', 'audio/aac', 'audio/webm']),
  ('enquiry-files', 'enquiry-files', false, 26214400,
     array['image/jpeg', 'image/png', 'image/webp', 'image/heic', 'application/pdf']),
  ('receipts', 'receipts', false, 10485760,
     array['image/jpeg', 'image/png', 'image/webp', 'application/pdf']),
  ('designs', 'designs', true, 10485760, array['image/jpeg', 'image/png', 'image/webp']),
  ('avatars', 'avatars', true, 2097152, array['image/jpeg', 'image/png', 'image/webp'])
on conflict (id) do nothing;

-- project-files
create policy project_files_obj_read on storage.objects for select to authenticated
  using (bucket_id = 'project-files' and (
    private.can_work_on_project(private.try_uuid((storage.foldername(name))[2]))
    or exists (select 1 from public.project_files pf
               where pf.storage_path = name and pf.is_customer_visible and pf.deleted_at is null
                 and private.is_project_customer(pf.project_id))));
create policy project_files_obj_insert on storage.objects for insert to authenticated
  with check (bucket_id = 'project-files'
              and private.try_uuid((storage.foldername(name))[1]) = private.my_business_id()
              and private.can_work_on_project(private.try_uuid((storage.foldername(name))[2])));
create policy project_files_obj_delete on storage.objects for delete to authenticated
  using (bucket_id = 'project-files'
         and private.owns_business(private.try_uuid((storage.foldername(name))[1])));

-- enquiry-files
create policy enquiry_files_obj_read on storage.objects for select to authenticated
  using (bucket_id = 'enquiry-files' and private.can_view_enquiry(private.try_uuid((storage.foldername(name))[2])));
create policy enquiry_files_obj_insert on storage.objects for insert to authenticated
  with check (bucket_id = 'enquiry-files'
              and private.try_uuid((storage.foldername(name))[1]) = private.my_business_id()
              and private.can_view_enquiry(private.try_uuid((storage.foldername(name))[2])));

-- receipts (owner only)
create policy receipts_owner_all on storage.objects for all to authenticated
  using (bucket_id = 'receipts' and private.owns_business(private.try_uuid((storage.foldername(name))[1])))
  with check (bucket_id = 'receipts' and private.owns_business(private.try_uuid((storage.foldername(name))[1])));

-- designs (public read via public bucket URL; owner writes)
create policy designs_obj_owner_write on storage.objects for insert to authenticated
  with check (bucket_id = 'designs' and private.owns_business(private.try_uuid((storage.foldername(name))[1])));
create policy designs_obj_owner_update on storage.objects for update to authenticated
  using (bucket_id = 'designs' and private.owns_business(private.try_uuid((storage.foldername(name))[1])));
create policy designs_obj_owner_delete on storage.objects for delete to authenticated
  using (bucket_id = 'designs' and private.owns_business(private.try_uuid((storage.foldername(name))[1])));

-- avatars: <user_id>/<file>
create policy avatars_own_write on storage.objects for insert to authenticated
  with check (bucket_id = 'avatars' and (storage.foldername(name))[1] = (select auth.uid())::text);
create policy avatars_own_update on storage.objects for update to authenticated
  using (bucket_id = 'avatars' and (storage.foldername(name))[1] = (select auth.uid())::text);
create policy avatars_own_delete on storage.objects for delete to authenticated
  using (bucket_id = 'avatars' and (storage.foldername(name))[1] = (select auth.uid())::text);

-- =====================================================================
-- REALTIME
-- =====================================================================
alter publication supabase_realtime add table
  public.notifications, public.project_updates, public.projects, public.enquiries, public.project_tasks;

-- =====================================================================
-- FUNCTION PRIVILEGES: only the RLS helpers are executable by clients
-- (policies and column defaults run as the calling role).
-- =====================================================================
revoke all on all functions in schema private from public, anon, authenticated;
grant execute on function
  private.my_business_id(), private.my_role(), private.is_owner(), private.is_staff(), private.is_team(),
  private.owns_business(uuid), private.in_team_of(uuid), private.has_permission(text),
  private.my_customer_id(), private.my_worker_id(), private.is_assigned(uuid),
  private.can_work_on_project(uuid), private.is_project_customer(uuid), private.can_view_project(uuid),
  private.can_view_enquiry(uuid), private.try_uuid(text),
  private.team_member_serves_customer(uuid), private.customer_in_business(uuid, uuid)
to authenticated;
