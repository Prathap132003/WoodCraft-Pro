import type { CustomerValues, CustomerEnquiryValues, EnquiryValues, ConvertEnquiryValues } from '@woodcraft/shared-validation';
import type { EnquiryStatus, ProjectType } from '@woodcraft/shared-types';
import type { WoodcraftClient } from './client';
import { check, unwrap, unwrapOne } from './errors';
import { range, searchTerm, type ListParams } from './helpers';

export function customersService(db: WoodcraftClient) {
  return {
    async list(params: ListParams = {}) {
      const r = range(params);
      let q = db
        .from('customers')
        .select('*', { count: 'exact' })
        .is('deleted_at', null)
        .order('created_at', { ascending: false })
        .range(r.from, r.to);
      const s = searchTerm(params.search);
      if (s) q = q.or(`full_name.ilike.%${s}%,phone.ilike.%${s}%,customer_code.ilike.%${s}%,city.ilike.%${s}%`);
      const { data, error, count } = await q;
      check(error);
      return { rows: data ?? [], count: count ?? 0, page: r.page, pageSize: r.pageSize };
    },

    /** Lightweight list for pickers. */
    async options() {
      return (
        unwrap(
          await db
            .from('customers')
            .select('id, full_name, phone, customer_code')
            .is('deleted_at', null)
            .order('full_name')
            .limit(1000),
        ) ?? []
      );
    },

    async get(id: string) {
      return unwrapOne(await db.from('customers').select('*').eq('id', id).maybeSingle());
    },

    async create(values: CustomerValues) {
      return unwrap(await db.from('customers').insert(values).select('*').single());
    },

    async update(id: string, values: Partial<CustomerValues>) {
      return unwrap(await db.from('customers').update(values).eq('id', id).select('*').single());
    },

    async archive(id: string) {
      unwrap(await db.from('customers').update({ deleted_at: new Date().toISOString() }).eq('id', id));
    },

    /** Everything linked to a customer, for the profile page. RLS scopes each list. */
    async history(id: string) {
      const [projects, quotations, invoices, payments, enquiries] = await Promise.all([
        db.from('projects').select('id, project_number, title, status, progress_percent, created_at').eq('customer_id', id).is('deleted_at', null).order('created_at', { ascending: false }),
        db.from('quotations').select('id, quotation_number, version, status, grand_total, quotation_date, expiry_date').eq('customer_id', id).is('deleted_at', null).order('created_at', { ascending: false }),
        db.from('invoices').select('id, invoice_number, status, grand_total, paid_amount, outstanding_amount, due_date').eq('customer_id', id).order('created_at', { ascending: false }),
        db.from('payments').select('id, receipt_number, amount, payment_date, method').eq('customer_id', id).order('payment_date', { ascending: false }),
        db.from('enquiries').select('id, enquiry_number, project_type, status, created_at').eq('customer_id', id).is('deleted_at', null).order('created_at', { ascending: false }),
      ]);
      return {
        projects: unwrap(projects) ?? [],
        quotations: unwrap(quotations) ?? [],
        invoices: unwrap(invoices) ?? [],
        payments: unwrap(payments) ?? [],
        enquiries: unwrap(enquiries) ?? [],
      };
    },

    /** The signed-in customer's own record. */
    async mine() {
      const { data: u } = await db.auth.getUser();
      if (!u.user) return null;
      return unwrap(await db.from('customers').select('*').eq('profile_id', u.user.id).is('deleted_at', null).maybeSingle());
    },
  };
}

const ENQUIRY_SELECT =
  '*, customer:customers(id, full_name, phone, customer_code), assignee:profiles!enquiries_assigned_to_fkey(id, full_name)' as const;

export function enquiriesService(db: WoodcraftClient) {
  return {
    async list(params: ListParams = {}) {
      const r = range(params);
      let q = db
        .from('enquiries')
        .select(ENQUIRY_SELECT, { count: 'exact' })
        .is('deleted_at', null)
        .order('created_at', { ascending: false })
        .range(r.from, r.to);
      if (params.status) q = q.eq('status', params.status as EnquiryStatus);
      const s = searchTerm(params.search);
      if (s) q = q.or(`enquiry_number.ilike.%${s}%,description.ilike.%${s}%,site_address.ilike.%${s}%`);
      const { data, error, count } = await q;
      check(error);
      return { rows: data ?? [], count: count ?? 0, page: r.page, pageSize: r.pageSize };
    },

    async recent(limit = 5) {
      return (
        unwrap(
          await db.from('enquiries').select(ENQUIRY_SELECT).is('deleted_at', null).order('created_at', { ascending: false }).limit(limit),
        ) ?? []
      );
    },

    async get(id: string) {
      return unwrapOne(
        await db
          .from('enquiries')
          .select(`${ENQUIRY_SELECT}, files:enquiry_files(*), design:designs(id, title)`)
          .eq('id', id)
          .maybeSingle(),
      );
    },

    /** Owner/staff capture on behalf of a customer. */
    async create(values: EnquiryValues) {
      return unwrap(
        await db
          .from('enquiries')
          .insert({ ...values, project_type: values.project_type as ProjectType })
          .select('*')
          .single(),
      );
    },

    /** Customer submits for themselves (customer_id resolved from their login). */
    async submitAsCustomer(customerId: string, values: CustomerEnquiryValues) {
      return unwrap(
        await db
          .from('enquiries')
          .insert({ ...values, customer_id: customerId, project_type: values.project_type as ProjectType, source: 'APP' })
          .select('*')
          .single(),
      );
    },

    async update(id: string, patch: { status?: EnquiryStatus; assigned_to?: string | null }) {
      return unwrap(await db.from('enquiries').update(patch).eq('id', id).select('*').single());
    },

    async convertToProject(id: string, values: ConvertEnquiryValues) {
      return unwrap(
        await db.rpc('convert_enquiry_to_project', {
          p_enquiry_id: id,
          p_title: values.title,
          p_start_date: values.start_date ?? undefined,
          p_expected_completion_date: values.expected_completion_date ?? undefined,
          p_budget: values.budget ?? undefined,
        }),
      );
    },

    async addFile(row: { enquiry_id: string; storage_path: string; file_name: string; mime_type: string | null; size_bytes: number | null }) {
      return unwrap(await db.from('enquiry_files').insert(row).select('*').single());
    },
  };
}
