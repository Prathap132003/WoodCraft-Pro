-- Owner dashboard: also report the total number of enquiries.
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
    'total_enquiries', (select count(*) from public.enquiries where business_id = v_business and deleted_at is null),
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
revoke all on function public.owner_dashboard_stats() from public, anon;
grant execute on function public.owner_dashboard_stats() to authenticated;
