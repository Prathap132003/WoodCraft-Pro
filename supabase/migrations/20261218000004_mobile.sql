-- =====================================================================
-- Mobile field workflows
-- =====================================================================

-- Staff on site may record the project's GPS location (projects are
-- otherwise owner-editable only). Coordinates are range-checked.
create or replace function public.set_project_site_location(p_project_id uuid, p_lat double precision, p_lng double precision)
returns void language plpgsql security definer set search_path = '' as $$
begin
  if not private.can_work_on_project(p_project_id) then
    raise exception 'Project not found' using errcode = 'P0002';
  end if;
  if p_lat is null or p_lng is null or p_lat not between -90 and 90 or p_lng not between -180 and 180 then
    raise exception 'Invalid coordinates' using errcode = '22023';
  end if;
  update public.projects set site_lat = p_lat, site_lng = p_lng where id = p_project_id;
  insert into public.project_updates (business_id, project_id, author_id, update_type, message, is_customer_visible)
  select business_id, id, auth.uid(), 'NOTE', 'Site location recorded', false from public.projects where id = p_project_id;
end;
$$;
revoke all on function public.set_project_site_location(uuid, double precision, double precision) from public, anon;
grant execute on function public.set_project_site_location(uuid, double precision, double precision) to authenticated;
