-- =====================================================================
-- WoodCraft Pro – trusted workflows (RPC)
-- Every function here is SECURITY DEFINER with an empty search_path,
-- performs its own authorization, validates input, and computes all
-- money on the server. Clients cannot write financial tables directly.
-- =====================================================================

-- ---------------------------------------------------------------------
-- Shared internals
-- ---------------------------------------------------------------------
create or replace function private.require_owner()
returns uuid language plpgsql stable security definer set search_path = '' as $$
declare v_business uuid;
begin
  select p.business_id into v_business from public.profiles p
  where p.id = auth.uid() and p.is_active and p.role = 'OWNER';
  if v_business is null then
    raise exception 'Only the business owner can perform this action' using errcode = '42501';
  end if;
  return v_business;
end;
$$;

create or replace function private.notify(
  p_recipient uuid, p_type text, p_title text, p_body text, p_data jsonb default '{}'::jsonb)
returns void language plpgsql security definer set search_path = '' as $$
begin
  if p_recipient is null then return; end if;
  insert into public.notifications (business_id, recipient_id, type, title, body, data)
  select p.business_id, p.id, p_type, p_title, p_body, coalesce(p_data, '{}'::jsonb)
  from public.profiles p where p.id = p_recipient and p.is_active;
end;
$$;

-- Notifies the business owners. The acting owner is skipped unless p_include_actor
-- (alerts such as low stock should reach them even when they caused it).
create or replace function private.notify_owners(
  p_business uuid, p_type text, p_title text, p_body text, p_data jsonb default '{}'::jsonb,
  p_include_actor boolean default false)
returns void language plpgsql security definer set search_path = '' as $$
begin
  insert into public.notifications (business_id, recipient_id, type, title, body, data)
  select p.business_id, p.id, p_type, p_title, p_body, coalesce(p_data, '{}'::jsonb)
  from public.profiles p
  where p.business_id = p_business and p.role = 'OWNER' and p.is_active
    and (p_include_actor or p.id is distinct from auth.uid());
end;
$$;

create or replace function private.customer_profile(p_customer uuid)
returns uuid language sql stable security definer set search_path = '' as $$
  select c.profile_id from public.customers c where c.id = p_customer
$$;

-- Validates line items and returns them normalised with server-computed amounts.
-- Input: [{item_name, description?, quantity, unit?, rate, material_id?}, ...]
create or replace function private.normalise_items(p_items jsonb)
returns jsonb language plpgsql immutable set search_path = '' as $$
declare
  v_item jsonb;
  v_out jsonb := '[]'::jsonb;
  v_qty numeric;
  v_rate numeric;
  v_name text;
  v_idx int := 0;
begin
  if p_items is null or jsonb_typeof(p_items) <> 'array' or jsonb_array_length(p_items) = 0 then
    raise exception 'At least one line item is required' using errcode = '22023';
  end if;
  if jsonb_array_length(p_items) > 200 then
    raise exception 'Too many line items (max 200)' using errcode = '22023';
  end if;

  for v_item in select * from jsonb_array_elements(p_items) loop
    v_name := trim(coalesce(v_item ->> 'item_name', ''));
    if v_name = '' or length(v_name) > 200 then
      raise exception 'Item % has an invalid name', v_idx + 1 using errcode = '22023';
    end if;
    begin
      v_qty := round((v_item ->> 'quantity')::numeric, 3);
      v_rate := round((v_item ->> 'rate')::numeric, 2);
    exception when others then
      raise exception 'Item % has an invalid quantity or rate', v_idx + 1 using errcode = '22023';
    end;
    if v_qty is null or v_qty <= 0 or v_qty > 1000000 then
      raise exception 'Item % quantity must be greater than zero', v_idx + 1 using errcode = '22023';
    end if;
    if v_rate is null or v_rate < 0 or v_rate > 100000000 then
      raise exception 'Item % rate must be zero or more', v_idx + 1 using errcode = '22023';
    end if;

    v_out := v_out || jsonb_build_object(
      'sort_order', v_idx,
      'item_name', v_name,
      'description', nullif(trim(coalesce(v_item ->> 'description', '')), ''),
      'quantity', v_qty,
      'unit', coalesce(nullif(trim(coalesce(v_item ->> 'unit', '')), ''), 'nos'),
      'rate', v_rate,
      'amount', round(v_qty * v_rate, 2),
      'material_id', private.try_uuid(v_item ->> 'material_id')
    );
    v_idx := v_idx + 1;
  end loop;
  return v_out;
end;
$$;

-- Canonical totals formula (mirrored in packages/business-rules/src/totals.ts):
--   items_subtotal = Σ round(qty × rate, 2)
--   subtotal       = items_subtotal + labour + transport + additional
--   taxable        = subtotal − discount          (discount ≤ subtotal)
--   tax            = round(taxable × rate / 100, 2)
--   grand_total    = taxable + tax
create or replace function private.compute_totals(
  p_items jsonb, p_labour numeric, p_transport numeric, p_additional numeric,
  p_discount numeric, p_tax_rate numeric)
returns table (items_subtotal numeric, subtotal numeric, taxable_amount numeric, tax_amount numeric, grand_total numeric)
language plpgsql immutable set search_path = '' as $$
declare
  v_items numeric;
  v_sub numeric;
  v_taxable numeric;
  v_tax numeric;
begin
  if coalesce(p_labour, 0) < 0 or coalesce(p_transport, 0) < 0 or coalesce(p_additional, 0) < 0 or coalesce(p_discount, 0) < 0 then
    raise exception 'Charges and discount cannot be negative' using errcode = '22023';
  end if;
  if coalesce(p_tax_rate, 0) < 0 or coalesce(p_tax_rate, 0) > 100 then
    raise exception 'Tax rate must be between 0 and 100' using errcode = '22023';
  end if;

  select coalesce(sum((i ->> 'amount')::numeric), 0) into v_items from jsonb_array_elements(p_items) i;
  v_sub := v_items + round(coalesce(p_labour, 0), 2) + round(coalesce(p_transport, 0), 2) + round(coalesce(p_additional, 0), 2);
  if round(coalesce(p_discount, 0), 2) > v_sub then
    raise exception 'Discount cannot exceed the subtotal' using errcode = '22023';
  end if;
  v_taxable := v_sub - round(coalesce(p_discount, 0), 2);
  v_tax := round(v_taxable * round(coalesce(p_tax_rate, 0), 2) / 100, 2);

  return query select v_items, v_sub, v_taxable, v_tax, v_taxable + v_tax;
end;
$$;

create or replace function private.quotation_snapshot(p_id uuid)
returns jsonb language sql stable security definer set search_path = '' as $$
  select to_jsonb(q) || jsonb_build_object('items', coalesce((
    select jsonb_agg(to_jsonb(qi) - 'business_id' - 'quotation_id' order by qi.sort_order)
    from public.quotation_items qi where qi.quotation_id = q.id), '[]'::jsonb))
  from public.quotations q where q.id = p_id
$$;

-- ---------------------------------------------------------------------
-- USERS
-- ---------------------------------------------------------------------
create or replace function public.set_user_role(p_profile_id uuid, p_role public.user_role)
returns void language plpgsql security definer set search_path = '' as $$
declare
  v_business uuid := private.require_owner();
  v_target public.profiles;
begin
  select * into v_target from public.profiles where id = p_profile_id for update;
  if v_target.id is null or v_target.business_id <> v_business then
    raise exception 'User not found' using errcode = 'P0002';
  end if;
  if v_target.id = auth.uid() then
    raise exception 'You cannot change your own role' using errcode = '42501';
  end if;

  update public.profiles set role = p_role where id = p_profile_id;

  if p_role = 'STAFF' then
    insert into public.workers (business_id, profile_id, full_name, phone)
    values (v_business, v_target.id, v_target.full_name, v_target.phone)
    on conflict (profile_id) do update set is_active = true, deleted_at = null;
  else
    update public.workers set is_active = false where profile_id = p_profile_id;
    delete from public.staff_permissions where profile_id = p_profile_id;
  end if;
end;
$$;

create or replace function public.set_user_active(p_profile_id uuid, p_active boolean)
returns void language plpgsql security definer set search_path = '' as $$
declare v_business uuid := private.require_owner();
begin
  if p_profile_id = auth.uid() then
    raise exception 'You cannot deactivate yourself' using errcode = '42501';
  end if;
  update public.profiles set is_active = p_active where id = p_profile_id and business_id = v_business;
  if not found then raise exception 'User not found' using errcode = 'P0002'; end if;
end;
$$;

-- Links an owner-created customer record to a customer's login account.
create or replace function public.link_customer_profile(p_customer_id uuid, p_profile_id uuid)
returns void language plpgsql security definer set search_path = '' as $$
declare
  v_business uuid := private.require_owner();
  v_self_record uuid;
begin
  if not exists (select 1 from public.profiles where id = p_profile_id and business_id = v_business and role = 'CUSTOMER') then
    raise exception 'Customer account not found' using errcode = 'P0002';
  end if;
  if not exists (select 1 from public.customers where id = p_customer_id and business_id = v_business and deleted_at is null) then
    raise exception 'Customer not found' using errcode = 'P0002';
  end if;
  -- The sign-up trigger created an empty self-record; retire it if it has no history.
  select id into v_self_record from public.customers where profile_id = p_profile_id and id <> p_customer_id;
  if v_self_record is not null then
    if exists (select 1 from public.enquiries where customer_id = v_self_record)
       or exists (select 1 from public.projects where customer_id = v_self_record) then
      raise exception 'That account already has its own enquiries or projects' using errcode = '23505';
    end if;
    update public.customers set profile_id = null, deleted_at = now() where id = v_self_record;
  end if;
  update public.customers set profile_id = p_profile_id where id = p_customer_id;
end;
$$;

create or replace function public.register_push_token(p_token text, p_platform public.push_platform, p_device_name text default null)
returns void language plpgsql security definer set search_path = '' as $$
begin
  if auth.uid() is null then raise exception 'Not signed in' using errcode = '42501'; end if;
  if p_token is null or length(p_token) < 10 or length(p_token) > 512 then
    raise exception 'Invalid push token' using errcode = '22023';
  end if;
  insert into public.device_push_tokens (profile_id, token, platform, device_name)
  values (auth.uid(), p_token, p_platform, left(p_device_name, 120))
  on conflict (token) do update
    set profile_id = auth.uid(), platform = excluded.platform, device_name = excluded.device_name,
        last_seen_at = now(), revoked_at = null;
end;
$$;

create or replace function public.mark_all_notifications_read()
returns void language sql security definer set search_path = '' as $$
  update public.notifications set read_at = now() where recipient_id = auth.uid() and read_at is null
$$;

-- ---------------------------------------------------------------------
-- ENQUIRIES / PROJECTS
-- ---------------------------------------------------------------------
create or replace function public.convert_enquiry_to_project(
  p_enquiry_id uuid,
  p_title text,
  p_start_date date default null,
  p_expected_completion_date date default null,
  p_budget numeric default null)
returns uuid language plpgsql security definer set search_path = '' as $$
declare
  v_business uuid := private.require_owner();
  v_enquiry public.enquiries;
  v_project uuid;
begin
  select * into v_enquiry from public.enquiries where id = p_enquiry_id for update;
  if v_enquiry.id is null or v_enquiry.business_id <> v_business or v_enquiry.deleted_at is not null then
    raise exception 'Enquiry not found' using errcode = 'P0002';
  end if;
  if v_enquiry.status in ('CONVERTED', 'REJECTED') then
    raise exception 'Enquiry is already %', lower(v_enquiry.status::text) using errcode = '22023';
  end if;
  if length(trim(coalesce(p_title, ''))) < 2 then
    raise exception 'Project title is required' using errcode = '22023';
  end if;

  insert into public.projects (business_id, customer_id, enquiry_id, title, project_type, description,
                               site_address, start_date, expected_completion_date, budget, status, created_by)
  values (v_business, v_enquiry.customer_id, v_enquiry.id, trim(p_title), v_enquiry.project_type, v_enquiry.description,
          v_enquiry.site_address, p_start_date, p_expected_completion_date, coalesce(p_budget, v_enquiry.budget),
          'PLANNING', auth.uid())
  returning id into v_project;

  update public.enquiries set status = 'CONVERTED', converted_project_id = v_project where id = v_enquiry.id;

  -- The insert trigger on project_updates notifies the customer.
  insert into public.project_updates (business_id, project_id, author_id, update_type, message, new_status)
  values (v_business, v_project, auth.uid(), 'STATUS_CHANGE',
          'Project created from enquiry ' || v_enquiry.enquiry_number, 'PLANNING');
  return v_project;
end;
$$;

create or replace function public.update_project_status(
  p_project_id uuid,
  p_status public.project_status default null,
  p_progress int default null,
  p_message text default null,
  p_customer_visible boolean default true,
  p_client_op_id uuid default null)
returns uuid language plpgsql security definer set search_path = '' as $$
declare
  v_project public.projects;
  v_update uuid;
  v_is_owner boolean;
  v_status public.project_status;
  v_progress int;
  v_type public.project_update_type;
begin
  if p_client_op_id is not null then
    select id into v_update from public.project_updates where client_op_id = p_client_op_id;
    if v_update is not null then return v_update; end if;   -- idempotent replay from offline queue
  end if;

  select * into v_project from public.projects where id = p_project_id for update;
  if v_project.id is null or not private.can_work_on_project(p_project_id) then
    raise exception 'Project not found' using errcode = 'P0002';
  end if;
  v_is_owner := private.owns_business(v_project.business_id);

  if p_status is not null and not v_is_owner and p_status in ('APPROVED', 'CANCELLED') then
    raise exception 'Only the owner can set this status' using errcode = '42501';
  end if;
  if p_progress is not null and (p_progress < 0 or p_progress > 100) then
    raise exception 'Progress must be between 0 and 100' using errcode = '22023';
  end if;
  if p_status is null and p_progress is null then
    raise exception 'Nothing to update' using errcode = '22023';
  end if;

  v_status := coalesce(p_status, v_project.status);
  v_progress := case when v_status = 'COMPLETED' then 100 else coalesce(p_progress, v_project.progress_percent) end;
  v_type := case when p_status is not null and p_status <> v_project.status then 'STATUS_CHANGE' else 'PROGRESS' end;

  update public.projects
     set status = v_status,
         progress_percent = v_progress,
         actual_completion_date = case when v_status = 'COMPLETED' then coalesce(actual_completion_date, current_date)
                                       else actual_completion_date end
   where id = p_project_id;

  insert into public.project_updates (business_id, project_id, author_id, update_type, message,
                                      old_status, new_status, progress_percent, is_customer_visible, client_op_id)
  values (v_project.business_id, p_project_id, auth.uid(), v_type,
          coalesce(nullif(trim(p_message), ''), 'Status: ' || v_status::text || ' · ' || v_progress || '%'),
          v_project.status, v_status, v_progress, coalesce(p_customer_visible, true), p_client_op_id)
  returning id into v_update;

  if v_status = 'COMPLETED' and v_project.status <> 'COMPLETED' then
    perform private.notify_owners(v_project.business_id, 'PROJECT_COMPLETED', 'Project completed',
      v_project.project_number || ' · ' || v_project.title, jsonb_build_object('project_id', p_project_id));
  end if;
  return v_update;
end;
$$;

-- ---------------------------------------------------------------------
-- QUOTATIONS
-- ---------------------------------------------------------------------
create or replace function public.save_quotation(
  p_quotation_id uuid,
  p_customer_id uuid,
  p_project_id uuid,
  p_quotation_date date,
  p_expiry_date date,
  p_labour_charges numeric,
  p_transport_charges numeric,
  p_additional_charges numeric,
  p_discount_amount numeric,
  p_tax_rate numeric,
  p_terms text,
  p_notes text,
  p_items jsonb)
returns uuid language plpgsql security definer set search_path = '' as $$
declare
  v_business uuid := private.require_owner();
  v_items jsonb := private.normalise_items(p_items);
  v_t record;
  v_id uuid := p_quotation_id;
  v_existing public.quotations;
  v_date date := coalesce(p_quotation_date, current_date);
  v_expiry date;
  v_tax_rate numeric;
begin
  if not exists (select 1 from public.customers where id = p_customer_id and business_id = v_business and deleted_at is null) then
    raise exception 'Customer not found' using errcode = 'P0002';
  end if;
  if p_project_id is not null and not exists (
       select 1 from public.projects where id = p_project_id and business_id = v_business and customer_id = p_customer_id and deleted_at is null) then
    raise exception 'Project does not belong to this customer' using errcode = '22023';
  end if;

  select coalesce(p_expiry_date, v_date + s.quotation_validity_days), coalesce(p_tax_rate, s.default_tax_rate)
    into v_expiry, v_tax_rate
  from public.business_settings s where s.business_id = v_business;
  v_expiry := coalesce(v_expiry, v_date + 30);
  v_tax_rate := coalesce(v_tax_rate, 0);
  if v_expiry < v_date then
    raise exception 'Expiry date must be on or after the quotation date' using errcode = '22023';
  end if;

  select * into v_t from private.compute_totals(v_items, p_labour_charges, p_transport_charges,
                                                p_additional_charges, p_discount_amount, v_tax_rate);

  if v_id is null then
    insert into public.quotations (business_id, customer_id, project_id, quotation_date, expiry_date,
      labour_charges, transport_charges, additional_charges, discount_amount, tax_rate,
      items_subtotal, subtotal, taxable_amount, tax_amount, grand_total, terms, notes, created_by)
    values (v_business, p_customer_id, p_project_id, v_date, v_expiry,
      round(coalesce(p_labour_charges, 0), 2), round(coalesce(p_transport_charges, 0), 2),
      round(coalesce(p_additional_charges, 0), 2), round(coalesce(p_discount_amount, 0), 2), round(v_tax_rate, 2),
      v_t.items_subtotal, v_t.subtotal, v_t.taxable_amount, v_t.tax_amount, v_t.grand_total,
      p_terms, p_notes, auth.uid())
    returning id into v_id;
  else
    select * into v_existing from public.quotations where id = v_id for update;
    if v_existing.id is null or v_existing.business_id <> v_business or v_existing.deleted_at is not null then
      raise exception 'Quotation not found' using errcode = 'P0002';
    end if;
    if v_existing.status <> 'DRAFT' then
      raise exception 'Only draft quotations can be edited. Create a revision first.' using errcode = '22023';
    end if;
    update public.quotations set
      customer_id = p_customer_id, project_id = p_project_id, quotation_date = v_date, expiry_date = v_expiry,
      labour_charges = round(coalesce(p_labour_charges, 0), 2), transport_charges = round(coalesce(p_transport_charges, 0), 2),
      additional_charges = round(coalesce(p_additional_charges, 0), 2), discount_amount = round(coalesce(p_discount_amount, 0), 2),
      tax_rate = round(v_tax_rate, 2), items_subtotal = v_t.items_subtotal, subtotal = v_t.subtotal,
      taxable_amount = v_t.taxable_amount, tax_amount = v_t.tax_amount, grand_total = v_t.grand_total,
      terms = p_terms, notes = p_notes
    where id = v_id;
    delete from public.quotation_items where quotation_id = v_id;
  end if;

  insert into public.quotation_items (business_id, quotation_id, sort_order, item_name, description, quantity, unit, rate, amount, material_id)
  select v_business, v_id, (i ->> 'sort_order')::int, i ->> 'item_name', i ->> 'description',
         (i ->> 'quantity')::numeric, i ->> 'unit', (i ->> 'rate')::numeric, (i ->> 'amount')::numeric,
         (select m.id from public.materials m where m.id = private.try_uuid(i ->> 'material_id') and m.business_id = v_business)
  from jsonb_array_elements(v_items) i;

  insert into public.quotation_revisions (business_id, quotation_id, version, action, customer_id, actor_id, snapshot)
  select v_business, v_id, q.version, 'SAVED', q.customer_id, auth.uid(), private.quotation_snapshot(v_id)
  from public.quotations q where q.id = v_id;

  return v_id;
end;
$$;

create or replace function public.send_quotation(p_quotation_id uuid)
returns void language plpgsql security definer set search_path = '' as $$
declare
  v_business uuid := private.require_owner();
  v_q public.quotations;
begin
  select * into v_q from public.quotations where id = p_quotation_id for update;
  if v_q.id is null or v_q.business_id <> v_business or v_q.deleted_at is not null then
    raise exception 'Quotation not found' using errcode = 'P0002';
  end if;
  if v_q.status <> 'DRAFT' then
    raise exception 'Only draft quotations can be sent' using errcode = '22023';
  end if;
  if v_q.expiry_date < current_date then
    raise exception 'Update the expiry date before sending' using errcode = '22023';
  end if;

  update public.quotations set status = 'SENT', sent_at = now() where id = p_quotation_id;
  insert into public.quotation_revisions (business_id, quotation_id, version, action, customer_id, actor_id, snapshot)
  values (v_business, p_quotation_id, v_q.version, 'SENT', v_q.customer_id, auth.uid(), private.quotation_snapshot(p_quotation_id));

  if v_q.project_id is not null then
    update public.projects set status = 'QUOTATION'
    where id = v_q.project_id and status in ('ENQUIRY', 'PLANNING', 'MEASUREMENT');
  end if;

  perform private.notify(private.customer_profile(v_q.customer_id), 'QUOTATION_READY',
    'Quotation ready for review', v_q.quotation_number,
    jsonb_build_object('quotation_id', p_quotation_id, 'version', v_q.version));
end;
$$;

-- Customer (for their own quotation) or owner (recording a verbal/offline decision).
-- p_version must match the version the customer reviewed.
create or replace function public.respond_to_quotation(
  p_quotation_id uuid, p_approve boolean, p_version int, p_note text default null)
returns void language plpgsql security definer set search_path = '' as $$
declare
  v_q public.quotations;
  v_is_customer boolean;
  v_is_owner boolean;
  v_action text := case when p_approve then 'APPROVED' else 'REJECTED' end;
begin
  select * into v_q from public.quotations where id = p_quotation_id for update;
  if v_q.id is null or v_q.deleted_at is not null then
    raise exception 'Quotation not found' using errcode = 'P0002';
  end if;
  v_is_customer := v_q.customer_id = private.my_customer_id();
  v_is_owner := private.owns_business(v_q.business_id);
  if not (v_is_customer or v_is_owner) then
    raise exception 'Quotation not found' using errcode = 'P0002';
  end if;
  if v_q.status <> 'SENT' then
    raise exception 'This quotation is not awaiting a response' using errcode = '22023';
  end if;
  if p_version is distinct from v_q.version then
    raise exception 'This quotation has been revised. Please review the latest version.' using errcode = '40001';
  end if;
  if v_q.expiry_date < current_date then
    raise exception 'This quotation has expired' using errcode = '22023';
  end if;

  update public.quotations
     set status = v_action::public.quotation_status, responded_at = now(), responded_by = auth.uid(),
         response_note = left(p_note, 2000)
   where id = p_quotation_id;

  insert into public.quotation_revisions (business_id, quotation_id, version, action, customer_id, actor_id, snapshot, note)
  values (v_q.business_id, p_quotation_id, v_q.version, v_action, v_q.customer_id, auth.uid(),
          private.quotation_snapshot(p_quotation_id), left(p_note, 2000));

  if p_approve and v_q.project_id is not null then
    update public.projects set status = 'APPROVED'
    where id = v_q.project_id and status in ('ENQUIRY', 'PLANNING', 'MEASUREMENT', 'QUOTATION');
  end if;

  if v_is_customer then
    perform private.notify_owners(v_q.business_id, 'QUOTATION_' || v_action, 'Quotation ' || lower(v_action),
      v_q.quotation_number || ' v' || v_q.version, jsonb_build_object('quotation_id', p_quotation_id));
  else
    perform private.notify(private.customer_profile(v_q.customer_id), 'QUOTATION_' || v_action,
      'Quotation ' || lower(v_action), v_q.quotation_number, jsonb_build_object('quotation_id', p_quotation_id));
  end if;
end;
$$;

-- Re-opens a sent/rejected/expired quotation as a new draft version.
create or replace function public.revise_quotation(p_quotation_id uuid, p_note text default null)
returns int language plpgsql security definer set search_path = '' as $$
declare
  v_business uuid := private.require_owner();
  v_q public.quotations;
begin
  select * into v_q from public.quotations where id = p_quotation_id for update;
  if v_q.id is null or v_q.business_id <> v_business or v_q.deleted_at is not null then
    raise exception 'Quotation not found' using errcode = 'P0002';
  end if;
  if v_q.status not in ('SENT', 'REJECTED', 'EXPIRED') then
    raise exception 'Only sent, rejected or expired quotations can be revised' using errcode = '22023';
  end if;

  insert into public.quotation_revisions (business_id, quotation_id, version, action, customer_id, actor_id, snapshot, note)
  values (v_business, p_quotation_id, v_q.version, 'REVISED', v_q.customer_id, auth.uid(),
          private.quotation_snapshot(p_quotation_id), p_note);

  update public.quotations
     set status = 'DRAFT', version = version + 1, sent_at = null, responded_at = null,
         responded_by = null, response_note = null
   where id = p_quotation_id;
  return v_q.version + 1;
end;
$$;

create or replace function public.delete_draft_quotation(p_quotation_id uuid)
returns void language plpgsql security definer set search_path = '' as $$
declare v_business uuid := private.require_owner();
begin
  update public.quotations set deleted_at = now()
  where id = p_quotation_id and business_id = v_business and status = 'DRAFT' and version = 1 and deleted_at is null;
  if not found then
    raise exception 'Only never-sent draft quotations can be deleted' using errcode = '22023';
  end if;
end;
$$;

-- Marks overdue SENT quotations as EXPIRED. Safe to call any time (owner).
create or replace function public.expire_overdue_quotations()
returns int language plpgsql security definer set search_path = '' as $$
declare
  v_business uuid := private.require_owner();
  v_count int;
begin
  with expired as (
    update public.quotations set status = 'EXPIRED'
    where business_id = v_business and status = 'SENT' and expiry_date < current_date and deleted_at is null
    returning id, version, customer_id
  )
  insert into public.quotation_revisions (business_id, quotation_id, version, action, customer_id, actor_id, snapshot)
  select v_business, e.id, e.version, 'EXPIRED', e.customer_id, auth.uid(), private.quotation_snapshot(e.id)
  from expired e;
  get diagnostics v_count = row_count;
  return v_count;
end;
$$;

-- ---------------------------------------------------------------------
-- INVOICES & PAYMENTS
-- ---------------------------------------------------------------------
create unique index invoices_one_per_quotation_uidx
  on public.invoices (quotation_id) where quotation_id is not null and status <> 'CANCELLED';

create or replace function private.refresh_invoice_paid(p_invoice_id uuid)
returns void language plpgsql security definer set search_path = '' as $$
declare
  v_paid numeric;
begin
  select coalesce(sum(p.amount), 0)
       - coalesce((select sum(a.amount) from public.payment_adjustments a
                   join public.payments p2 on p2.id = a.payment_id where p2.invoice_id = p_invoice_id), 0)
    into v_paid
  from public.payments p where p.invoice_id = p_invoice_id;

  update public.invoices
     set paid_amount = v_paid,
         status = case
                    when status = 'CANCELLED' then status
                    when v_paid >= grand_total then 'PAID'
                    when v_paid > 0 then 'PARTIALLY_PAID'
                    else 'ISSUED'
                  end
   where id = p_invoice_id;
end;
$$;

create or replace function public.create_invoice(
  p_customer_id uuid,
  p_project_id uuid,
  p_invoice_date date,
  p_due_date date,
  p_labour_charges numeric,
  p_transport_charges numeric,
  p_additional_charges numeric,
  p_discount_amount numeric,
  p_tax_rate numeric,
  p_terms text,
  p_notes text,
  p_items jsonb,
  p_quotation_id uuid default null)
returns uuid language plpgsql security definer set search_path = '' as $$
declare
  v_business uuid := private.require_owner();
  v_items jsonb := private.normalise_items(p_items);
  v_t record;
  v_id uuid;
  v_date date := coalesce(p_invoice_date, current_date);
  v_due date;
  v_tax_rate numeric;
  v_terms text;
begin
  if not exists (select 1 from public.customers where id = p_customer_id and business_id = v_business and deleted_at is null) then
    raise exception 'Customer not found' using errcode = 'P0002';
  end if;
  if p_project_id is not null and not exists (
       select 1 from public.projects where id = p_project_id and business_id = v_business and customer_id = p_customer_id) then
    raise exception 'Project does not belong to this customer' using errcode = '22023';
  end if;
  if p_quotation_id is not null and not exists (
       select 1 from public.quotations where id = p_quotation_id and business_id = v_business
         and customer_id = p_customer_id and status = 'APPROVED') then
    raise exception 'Only an approved quotation for this customer can be invoiced' using errcode = '22023';
  end if;

  select coalesce(p_due_date, v_date + s.invoice_due_days), coalesce(p_tax_rate, s.default_tax_rate), coalesce(p_terms, s.invoice_terms)
    into v_due, v_tax_rate, v_terms
  from public.business_settings s where s.business_id = v_business;
  v_due := coalesce(v_due, v_date);
  v_tax_rate := coalesce(v_tax_rate, 0);
  if v_due < v_date then
    raise exception 'Due date must be on or after the invoice date' using errcode = '22023';
  end if;

  select * into v_t from private.compute_totals(v_items, p_labour_charges, p_transport_charges,
                                                p_additional_charges, p_discount_amount, v_tax_rate);

  insert into public.invoices (business_id, customer_id, project_id, quotation_id, invoice_date, due_date,
    items_subtotal, labour_charges, transport_charges, additional_charges, subtotal, discount_amount,
    taxable_amount, tax_rate, tax_amount, grand_total, terms, notes, created_by)
  values (v_business, p_customer_id, p_project_id, p_quotation_id, v_date, v_due,
    v_t.items_subtotal, round(coalesce(p_labour_charges, 0), 2), round(coalesce(p_transport_charges, 0), 2),
    round(coalesce(p_additional_charges, 0), 2), v_t.subtotal, round(coalesce(p_discount_amount, 0), 2),
    v_t.taxable_amount, round(v_tax_rate, 2), v_t.tax_amount, v_t.grand_total, v_terms, p_notes, auth.uid())
  returning id into v_id;

  insert into public.invoice_items (business_id, invoice_id, sort_order, item_name, description, quantity, unit, rate, amount)
  select v_business, v_id, (i ->> 'sort_order')::int, i ->> 'item_name', i ->> 'description',
         (i ->> 'quantity')::numeric, i ->> 'unit', (i ->> 'rate')::numeric, (i ->> 'amount')::numeric
  from jsonb_array_elements(v_items) i;

  perform private.notify(private.customer_profile(p_customer_id), 'INVOICE_CREATED', 'New invoice',
    (select invoice_number from public.invoices where id = v_id), jsonb_build_object('invoice_id', v_id));
  return v_id;
end;
$$;

create or replace function public.create_invoice_from_quotation(
  p_quotation_id uuid, p_invoice_date date default null, p_due_date date default null)
returns uuid language plpgsql security definer set search_path = '' as $$
declare
  v_business uuid := private.require_owner();
  v_q public.quotations;
  v_items jsonb;
begin
  select * into v_q from public.quotations where id = p_quotation_id and business_id = v_business and deleted_at is null;
  if v_q.id is null then raise exception 'Quotation not found' using errcode = 'P0002'; end if;

  select jsonb_agg(jsonb_build_object('item_name', item_name, 'description', description, 'quantity', quantity,
                                      'unit', unit, 'rate', rate) order by sort_order)
    into v_items
  from public.quotation_items where quotation_id = p_quotation_id;

  return public.create_invoice(v_q.customer_id, v_q.project_id, p_invoice_date, p_due_date,
    v_q.labour_charges, v_q.transport_charges, v_q.additional_charges, v_q.discount_amount, v_q.tax_rate,
    null, 'Against quotation ' || v_q.quotation_number || ' v' || v_q.version, v_items, p_quotation_id);
end;
$$;

create or replace function public.cancel_invoice(p_invoice_id uuid, p_reason text)
returns void language plpgsql security definer set search_path = '' as $$
declare v_business uuid := private.require_owner();
begin
  if length(trim(coalesce(p_reason, ''))) < 3 then
    raise exception 'A reason is required' using errcode = '22023';
  end if;
  update public.invoices
     set status = 'CANCELLED', notes = concat_ws(E'\n', notes, 'Cancelled: ' || trim(p_reason))
   where id = p_invoice_id and business_id = v_business and paid_amount = 0 and status <> 'CANCELLED';
  if not found then
    raise exception 'Only unpaid invoices can be cancelled. Refund payments first.' using errcode = '22023';
  end if;
end;
$$;

create or replace function public.record_payment(
  p_invoice_id uuid,
  p_amount numeric,
  p_payment_date date,
  p_method public.payment_method,
  p_transaction_reference text default null,
  p_notes text default null)
returns uuid language plpgsql security definer set search_path = '' as $$
declare
  v_business uuid := private.require_owner();
  v_inv public.invoices;
  v_amount numeric := round(p_amount, 2);
  v_id uuid;
begin
  select * into v_inv from public.invoices where id = p_invoice_id for update;
  if v_inv.id is null or v_inv.business_id <> v_business then
    raise exception 'Invoice not found' using errcode = 'P0002';
  end if;
  if v_inv.status = 'CANCELLED' then
    raise exception 'Cannot record a payment against a cancelled invoice' using errcode = '22023';
  end if;
  if v_amount is null or v_amount <= 0 then
    raise exception 'Payment amount must be greater than zero' using errcode = '22023';
  end if;
  if v_amount > v_inv.grand_total - v_inv.paid_amount then
    raise exception 'Payment exceeds the outstanding amount (₹%)', v_inv.grand_total - v_inv.paid_amount using errcode = '22023';
  end if;
  if coalesce(p_payment_date, current_date) > current_date then
    raise exception 'Payment date cannot be in the future' using errcode = '22023';
  end if;

  insert into public.payments (business_id, invoice_id, customer_id, amount, payment_date, method,
                               transaction_reference, notes, recorded_by)
  values (v_business, p_invoice_id, v_inv.customer_id, v_amount, coalesce(p_payment_date, current_date), p_method,
          nullif(trim(p_transaction_reference), ''), p_notes, auth.uid())
  returning id into v_id;

  perform private.refresh_invoice_paid(p_invoice_id);

  perform private.notify(private.customer_profile(v_inv.customer_id), 'PAYMENT_RECEIVED',
    'Payment received', '₹' || v_amount || ' · ' || v_inv.invoice_number, jsonb_build_object('payment_id', v_id, 'invoice_id', p_invoice_id));
  perform private.notify_owners(v_business, 'PAYMENT_RECEIVED', 'Payment recorded',
    '₹' || v_amount || ' · ' || v_inv.invoice_number, jsonb_build_object('payment_id', v_id, 'invoice_id', p_invoice_id));
  return v_id;
end;
$$;

create or replace function public.record_payment_adjustment(
  p_payment_id uuid, p_adjustment_type public.payment_adjustment_type, p_amount numeric, p_reason text)
returns uuid language plpgsql security definer set search_path = '' as $$
declare
  v_business uuid := private.require_owner();
  v_payment public.payments;
  v_already numeric;
  v_amount numeric := round(p_amount, 2);
  v_id uuid;
begin
  select * into v_payment from public.payments where id = p_payment_id;
  if v_payment.id is null or v_payment.business_id <> v_business then
    raise exception 'Payment not found' using errcode = 'P0002';
  end if;
  perform 1 from public.invoices where id = v_payment.invoice_id for update;

  select coalesce(sum(amount), 0) into v_already from public.payment_adjustments where payment_id = p_payment_id;
  if v_amount is null or v_amount <= 0 or v_amount > v_payment.amount - v_already then
    raise exception 'Adjustment must be between ₹0.01 and ₹%', v_payment.amount - v_already using errcode = '22023';
  end if;
  if length(trim(coalesce(p_reason, ''))) < 3 then
    raise exception 'A reason is required' using errcode = '22023';
  end if;

  insert into public.payment_adjustments (business_id, payment_id, adjustment_type, amount, reason, recorded_by)
  values (v_business, p_payment_id, p_adjustment_type, v_amount, trim(p_reason), auth.uid())
  returning id into v_id;

  perform private.refresh_invoice_paid(v_payment.invoice_id);
  return v_id;
end;
$$;

-- ---------------------------------------------------------------------
-- INVENTORY
-- ---------------------------------------------------------------------
create or replace function private.create_inventory_row()
returns trigger language plpgsql security definer set search_path = '' as $$
begin
  insert into public.inventory (material_id, business_id, current_stock) values (new.id, new.business_id, 0)
  on conflict do nothing;
  return new;
end;
$$;
create trigger create_inventory after insert on public.materials
  for each row execute function private.create_inventory_row();

-- Applies a signed change to stock inside the caller's transaction.
create or replace function private.apply_stock_change(
  p_material_id uuid, p_type public.stock_txn_type, p_change numeric, p_reason text,
  p_project_id uuid, p_purchase_id uuid, p_unit_cost numeric)
returns uuid language plpgsql security definer set search_path = '' as $$
declare
  v_mat public.materials;
  v_before numeric;
  v_after numeric;
  v_id uuid;
begin
  select * into v_mat from public.materials where id = p_material_id and deleted_at is null;
  if v_mat.id is null then raise exception 'Material not found' using errcode = 'P0002'; end if;

  insert into public.inventory (material_id, business_id) values (v_mat.id, v_mat.business_id) on conflict do nothing;
  select current_stock into v_before from public.inventory where material_id = p_material_id for update;

  v_after := v_before + p_change;
  if v_after < 0 then
    raise exception 'Insufficient stock for % (available %)', v_mat.name, v_before using errcode = '22023';
  end if;

  update public.inventory set current_stock = v_after, updated_at = now() where material_id = p_material_id;

  insert into public.stock_transactions (business_id, material_id, txn_type, quantity_change, balance_after,
                                         unit_cost, project_id, purchase_id, reason, created_by)
  values (v_mat.business_id, p_material_id, p_type, p_change, v_after, p_unit_cost, p_project_id, p_purchase_id,
          trim(p_reason), auth.uid())
  returning id into v_id;

  if v_before >= v_mat.minimum_stock and v_after < v_mat.minimum_stock then
    perform private.notify_owners(v_mat.business_id, 'LOW_STOCK', 'Low stock',
      v_mat.name || ': ' || v_after || ' ' || v_mat.unit, jsonb_build_object('material_id', v_mat.id), true);
  end if;
  return v_id;
end;
$$;

create or replace function public.record_stock_transaction(
  p_material_id uuid,
  p_txn_type public.stock_txn_type,
  p_quantity numeric,
  p_reason text,
  p_project_id uuid default null,
  p_unit_cost numeric default null)
returns uuid language plpgsql security definer set search_path = '' as $$
declare
  v_business uuid;
  v_change numeric;
begin
  select business_id into v_business from public.materials where id = p_material_id;
  if v_business is null or not private.in_team_of(v_business) or not private.has_permission('MANAGE_INVENTORY') then
    raise exception 'Material not found' using errcode = 'P0002';
  end if;
  if length(trim(coalesce(p_reason, ''))) < 3 then
    raise exception 'A reason is required for every stock change' using errcode = '22023';
  end if;
  if p_quantity is null or p_quantity = 0 then
    raise exception 'Quantity must not be zero' using errcode = '22023';
  end if;
  if p_project_id is not null and not exists (select 1 from public.projects where id = p_project_id and business_id = v_business) then
    raise exception 'Project not found' using errcode = 'P0002';
  end if;

  v_change := case p_txn_type
    when 'CONSUMPTION' then -abs(p_quantity)
    when 'ADJUSTMENT' then p_quantity
    else abs(p_quantity)
  end;

  if p_txn_type = 'OPENING' and exists (select 1 from public.stock_transactions where material_id = p_material_id) then
    raise exception 'Opening stock can only be recorded once; use an adjustment' using errcode = '22023';
  end if;

  return private.apply_stock_change(p_material_id, p_txn_type, round(v_change, 3), p_reason, p_project_id, null, p_unit_cost);
end;
$$;

-- Records a supplier purchase: purchase + items + stock transactions (+ optional expense), atomically.
-- p_items: [{material_id, quantity, unit_cost}, ...]
create or replace function public.record_purchase(
  p_supplier_id uuid,
  p_purchase_date date,
  p_invoice_reference text,
  p_notes text,
  p_items jsonb,
  p_record_expense boolean default true,
  p_payment_method public.payment_method default 'CASH')
returns uuid language plpgsql security definer set search_path = '' as $$
declare
  v_business uuid := private.require_owner();
  v_id uuid;
  v_item jsonb;
  v_qty numeric;
  v_cost numeric;
  v_total numeric := 0;
  v_mat uuid;
begin
  if p_items is null or jsonb_typeof(p_items) <> 'array' or jsonb_array_length(p_items) = 0 then
    raise exception 'At least one item is required' using errcode = '22023';
  end if;
  if p_supplier_id is not null and not exists (select 1 from public.suppliers where id = p_supplier_id and business_id = v_business) then
    raise exception 'Supplier not found' using errcode = 'P0002';
  end if;

  insert into public.purchases (business_id, supplier_id, purchase_date, invoice_reference, total_amount, notes, created_by)
  values (v_business, p_supplier_id, coalesce(p_purchase_date, current_date), p_invoice_reference, 0, p_notes, auth.uid())
  returning id into v_id;

  for v_item in select * from jsonb_array_elements(p_items) loop
    v_mat := private.try_uuid(v_item ->> 'material_id');
    if not exists (select 1 from public.materials where id = v_mat and business_id = v_business and deleted_at is null) then
      raise exception 'Material not found' using errcode = 'P0002';
    end if;
    begin
      v_qty := round((v_item ->> 'quantity')::numeric, 3);
      v_cost := round((v_item ->> 'unit_cost')::numeric, 2);
    exception when others then
      raise exception 'Invalid quantity or cost' using errcode = '22023';
    end;
    if v_qty is null or v_qty <= 0 or v_cost is null or v_cost < 0 then
      raise exception 'Quantity must be positive and cost cannot be negative' using errcode = '22023';
    end if;

    insert into public.purchase_items (business_id, purchase_id, material_id, quantity, unit_cost, amount)
    values (v_business, v_id, v_mat, v_qty, v_cost, round(v_qty * v_cost, 2));
    v_total := v_total + round(v_qty * v_cost, 2);

    perform private.apply_stock_change(v_mat, 'PURCHASE', v_qty, 'Purchase ' || (select purchase_number from public.purchases where id = v_id),
                                       null, v_id, v_cost);
    update public.materials set purchase_price = v_cost where id = v_mat;
  end loop;

  update public.purchases set total_amount = v_total where id = v_id;

  if p_record_expense and v_total > 0 then
    insert into public.expenses (business_id, category, amount, expense_date, description, supplier_id, purchase_id, payment_method, created_by)
    values (v_business, 'MATERIAL_PURCHASE', v_total, coalesce(p_purchase_date, current_date),
            'Material purchase ' || (select purchase_number from public.purchases where id = v_id),
            p_supplier_id, v_id, p_payment_method, auth.uid());
  end if;
  return v_id;
end;
$$;

-- ---------------------------------------------------------------------
-- REPORTS
-- ---------------------------------------------------------------------
create or replace function public.owner_dashboard_stats()
returns jsonb language plpgsql stable security definer set search_path = '' as $$
declare
  v_business uuid := private.require_owner();
  v_month_start date := date_trunc('month', (now() at time zone 'Asia/Kolkata'))::date;
  v_result jsonb;
begin
  with
  pay as (
    select p.amount - coalesce((select sum(a.amount) from public.payment_adjustments a where a.payment_id = p.id), 0) as net,
           p.payment_date
    from public.payments p where p.business_id = v_business
  )
  select jsonb_build_object(
    'total_customers', (select count(*) from public.customers where business_id = v_business and deleted_at is null),
    'total_projects', (select count(*) from public.projects where business_id = v_business and deleted_at is null),
    'active_projects', (select count(*) from public.projects where business_id = v_business and deleted_at is null
                          and status not in ('ENQUIRY', 'COMPLETED', 'CANCELLED')),
    'completed_projects', (select count(*) from public.projects where business_id = v_business and deleted_at is null and status = 'COMPLETED'),
    'pending_enquiries', (select count(*) from public.enquiries where business_id = v_business and deleted_at is null
                            and status in ('NEW', 'CONTACTED', 'SITE_VISIT_SCHEDULED', 'QUOTATION_PENDING')),
    'pending_quotations', (select count(*) from public.quotations where business_id = v_business and deleted_at is null and status = 'SENT'),
    'quotation_value', (select coalesce(sum(grand_total), 0) from public.quotations
                          where business_id = v_business and deleted_at is null and status in ('SENT', 'APPROVED')),
    'payments_received', (select coalesce(sum(net), 0) from pay),
    'outstanding_payments', (select coalesce(sum(outstanding_amount), 0) from public.invoices
                               where business_id = v_business and status <> 'CANCELLED'),
    'monthly_revenue', (select coalesce(sum(net), 0) from pay where payment_date >= v_month_start),
    'monthly_expenses', (select coalesce(sum(amount), 0) from public.expenses
                           where business_id = v_business and deleted_at is null and expense_date >= v_month_start),
    'low_stock_items', (select count(*) from public.materials m join public.inventory i on i.material_id = m.id
                          where m.business_id = v_business and m.deleted_at is null and m.is_active
                            and m.minimum_stock > 0 and i.current_stock < m.minimum_stock),
    'upcoming_appointments', (select count(*) from public.appointments where business_id = v_business
                                and status in ('SCHEDULED', 'CONFIRMED') and starts_at between now() and now() + interval '7 days'),
    'project_status', coalesce((select jsonb_object_agg(status, n) from (
                         select status, count(*) n from public.projects
                         where business_id = v_business and deleted_at is null group by status) s), '{}'::jsonb)
  ) into v_result;
  return v_result;
end;
$$;

create or replace function public.monthly_financials(p_months int default 12)
returns table (month date, revenue numeric, expenses numeric)
language plpgsql stable security definer set search_path = '' as $$
declare
  v_business uuid := private.require_owner();
  v_months int := least(greatest(coalesce(p_months, 12), 1), 60);
begin
  return query
  with months as (
    select (date_trunc('month', (now() at time zone 'Asia/Kolkata')) - make_interval(months => g))::date as m
    from generate_series(0, v_months - 1) g
  )
  select months.m,
    coalesce((select sum(p.amount - coalesce((select sum(a.amount) from public.payment_adjustments a where a.payment_id = p.id), 0))
              from public.payments p
              where p.business_id = v_business and date_trunc('month', p.payment_date)::date = months.m), 0)::numeric,
    coalesce((select sum(e.amount) from public.expenses e
              where e.business_id = v_business and e.deleted_at is null
                and date_trunc('month', e.expense_date)::date = months.m), 0)::numeric
  from months order by months.m;
end;
$$;

-- ---------------------------------------------------------------------
-- NOTIFICATION TRIGGERS
-- ---------------------------------------------------------------------
create or replace function private.on_enquiry_created()
returns trigger language plpgsql security definer set search_path = '' as $$
begin
  perform private.notify_owners(new.business_id, 'NEW_ENQUIRY', 'New enquiry',
    new.enquiry_number || ' · ' || replace(initcap(new.project_type::text), '_', ' '),
    jsonb_build_object('enquiry_id', new.id));
  if new.assigned_to is not null then
    perform private.notify(new.assigned_to, 'ENQUIRY_ASSIGNED', 'Enquiry assigned to you', new.enquiry_number,
      jsonb_build_object('enquiry_id', new.id));
  end if;
  return new;
end;
$$;
create trigger notify_created after insert on public.enquiries
  for each row execute function private.on_enquiry_created();

create or replace function private.on_customer_self_registered()
returns trigger language plpgsql security definer set search_path = '' as $$
begin
  if new.profile_id is not null and new.created_by = new.profile_id then
    perform private.notify_owners(new.business_id, 'NEW_CUSTOMER', 'New customer registered', new.full_name,
      jsonb_build_object('customer_id', new.id));
  end if;
  return new;
end;
$$;
create trigger notify_created after insert on public.customers
  for each row execute function private.on_customer_self_registered();

create or replace function private.on_project_update_created()
returns trigger language plpgsql security definer set search_path = '' as $$
declare v_project public.projects;
begin
  if not new.is_customer_visible then return new; end if;
  select * into v_project from public.projects where id = new.project_id;
  if private.customer_profile(v_project.customer_id) is distinct from new.author_id then
    perform private.notify(private.customer_profile(v_project.customer_id), 'PROJECT_UPDATE',
      v_project.title, left(new.message, 200), jsonb_build_object('project_id', new.project_id));
  end if;
  return new;
end;
$$;
create trigger notify_created after insert on public.project_updates
  for each row execute function private.on_project_update_created();

create or replace function private.on_assignment_created()
returns trigger language plpgsql security definer set search_path = '' as $$
declare
  v_profile uuid;
  v_title text;
begin
  select profile_id into v_profile from public.workers where id = new.worker_id;
  select project_number || ' · ' || title into v_title from public.projects where id = new.project_id;
  perform private.notify(v_profile, 'PROJECT_ASSIGNED', 'New project assignment', v_title,
    jsonb_build_object('project_id', new.project_id));
  return new;
end;
$$;
create trigger notify_created after insert on public.worker_assignments
  for each row execute function private.on_assignment_created();

create or replace function private.on_task_assigned()
returns trigger language plpgsql security definer set search_path = '' as $$
begin
  if new.assigned_to is not null and (tg_op = 'INSERT' or new.assigned_to is distinct from old.assigned_to) then
    perform private.notify(new.assigned_to, 'TASK_ASSIGNED', 'New task', new.title,
      jsonb_build_object('task_id', new.id, 'project_id', new.project_id, 'due_date', new.due_date));
  end if;
  return new;
end;
$$;
create trigger notify_assigned after insert or update of assigned_to on public.project_tasks
  for each row execute function private.on_task_assigned();

create or replace function private.on_appointment_saved()
returns trigger language plpgsql security definer set search_path = '' as $$
begin
  if tg_op = 'INSERT' or new.starts_at is distinct from old.starts_at or new.status is distinct from old.status then
    if new.assigned_to is not null then
      perform private.notify(new.assigned_to, 'APPOINTMENT', new.title,
        to_char(new.starts_at at time zone 'Asia/Kolkata', 'DD Mon YYYY HH12:MI AM') || ' · ' || new.status,
        jsonb_build_object('appointment_id', new.id));
    end if;
    if new.customer_id is not null then
      perform private.notify(private.customer_profile(new.customer_id), 'APPOINTMENT', new.title,
        to_char(new.starts_at at time zone 'Asia/Kolkata', 'DD Mon YYYY HH12:MI AM') || ' · ' || new.status,
        jsonb_build_object('appointment_id', new.id));
    end if;
  end if;
  return new;
end;
$$;
create trigger notify_saved after insert or update on public.appointments
  for each row execute function private.on_appointment_saved();

create or replace function private.on_material_request_changed()
returns trigger language plpgsql security definer set search_path = '' as $$
begin
  if tg_op = 'INSERT' then
    perform private.notify_owners(new.business_id, 'MATERIAL_REQUEST', 'Material request',
      new.item_name || ' × ' || new.quantity || ' ' || new.unit, jsonb_build_object('material_request_id', new.id, 'project_id', new.project_id));
  elsif new.status is distinct from old.status then
    perform private.notify(new.requested_by, 'MATERIAL_REQUEST_RESPONSE', 'Material request ' || lower(new.status::text),
      new.item_name, jsonb_build_object('material_request_id', new.id));
  end if;
  return new;
end;
$$;
create trigger notify_changed after insert or update on public.material_requests
  for each row execute function private.on_material_request_changed();

-- ---------------------------------------------------------------------
-- FUNCTION PRIVILEGES
-- ---------------------------------------------------------------------
revoke all on all functions in schema private from public, anon, authenticated;
grant execute on function
  private.my_business_id(), private.my_role(), private.is_owner(), private.is_staff(), private.is_team(),
  private.owns_business(uuid), private.in_team_of(uuid), private.has_permission(text),
  private.my_customer_id(), private.my_worker_id(), private.is_assigned(uuid),
  private.can_work_on_project(uuid), private.is_project_customer(uuid), private.can_view_project(uuid),
  private.can_view_enquiry(uuid), private.try_uuid(text),
  private.team_member_serves_customer(uuid), private.customer_in_business(uuid, uuid)
to authenticated;

do $$
declare f record;
begin
  for f in
    select p.oid::regprocedure as sig from pg_proc p join pg_namespace n on n.oid = p.pronamespace
    where n.nspname = 'public' and p.proname in (
      'set_user_role', 'set_user_active', 'link_customer_profile', 'register_push_token',
      'mark_all_notifications_read', 'convert_enquiry_to_project', 'update_project_status',
      'save_quotation', 'send_quotation', 'respond_to_quotation', 'revise_quotation',
      'delete_draft_quotation', 'expire_overdue_quotations', 'create_invoice',
      'create_invoice_from_quotation', 'cancel_invoice', 'record_payment', 'record_payment_adjustment',
      'record_stock_transaction', 'record_purchase', 'owner_dashboard_stats', 'monthly_financials')
  loop
    execute format('revoke all on function %s from public, anon', f.sig);
    execute format('grant execute on function %s to authenticated', f.sig);
  end loop;
end $$;
