import type { DashboardStats, MonthlyFinancial, PaymentMethod, QuotationStatus, InvoiceStatus } from '@woodcraft/shared-types';
import type { PaymentValues, QuotationValues, InvoiceValues } from '@woodcraft/shared-validation';
import type { WoodcraftClient } from './client';
import { check, unwrap, unwrapOne } from './errors';
import { range, searchTerm, type ListParams } from './helpers';

function itemsPayload(items: QuotationValues['items']) {
  // Amounts are intentionally omitted: the server computes them.
  return items.map((i) => ({
    item_name: i.item_name,
    description: i.description,
    quantity: i.quantity,
    unit: i.unit,
    rate: i.rate,
    material_id: i.material_id,
  }));
}

export function dashboardService(db: WoodcraftClient) {
  return {
    async ownerStats(): Promise<DashboardStats> {
      return unwrap(await db.rpc('owner_dashboard_stats')) as unknown as DashboardStats;
    },
    async monthlyFinancials(months = 6): Promise<MonthlyFinancial[]> {
      return (unwrap(await db.rpc('monthly_financials', { p_months: months })) ?? []) as MonthlyFinancial[];
    },
  };
}

const QUOTATION_LIST_SELECT = '*, customer:customers(id, full_name, phone), project:projects(id, title, project_number)' as const;

export function quotationsService(db: WoodcraftClient) {
  return {
    async list(params: ListParams & { customerId?: string } = {}) {
      const r = range(params);
      let q = db
        .from('quotations')
        .select(QUOTATION_LIST_SELECT, { count: 'exact' })
        .is('deleted_at', null)
        .order('created_at', { ascending: false })
        .range(r.from, r.to);
      if (params.status) q = q.eq('status', params.status as QuotationStatus);
      if (params.customerId) q = q.eq('customer_id', params.customerId);
      const s = searchTerm(params.search);
      if (s) q = q.ilike('quotation_number', `%${s}%`);
      const { data, error, count } = await q;
      check(error);
      return { rows: data ?? [], count: count ?? 0, page: r.page, pageSize: r.pageSize };
    },

    async get(id: string) {
      return unwrapOne(
        await db
          .from('quotations')
          .select(
            '*, customer:customers(id, full_name, phone, email, address_line, city, state, postal_code), project:projects(id, title, project_number, site_address), items:quotation_items(*)',
          )
          .eq('id', id)
          .order('sort_order', { referencedTable: 'quotation_items' })
          .maybeSingle(),
      );
    },

    async revisions(id: string) {
      return (
        unwrap(
          await db
            .from('quotation_revisions')
            .select('id, version, action, note, created_at, actor:profiles(full_name)')
            .eq('quotation_id', id)
            .order('created_at', { ascending: false }),
        ) ?? []
      );
    },

    /** Creates (id = null) or updates a draft. Totals are computed by the database. */
    async save(id: string | null, v: QuotationValues) {
      return unwrap(
        await db.rpc('save_quotation', {
          p_quotation_id: id as string,
          p_customer_id: v.customer_id,
          p_project_id: v.project_id as string,
          p_quotation_date: v.quotation_date,
          p_expiry_date: v.expiry_date,
          p_labour_charges: v.labour_charges,
          p_transport_charges: v.transport_charges,
          p_additional_charges: v.additional_charges,
          p_discount_amount: v.discount_amount,
          p_tax_rate: v.tax_rate,
          p_terms: v.terms as string,
          p_notes: v.notes as string,
          p_items: itemsPayload(v.items),
        }),
      );
    },

    async send(id: string) {
      unwrap(await db.rpc('send_quotation', { p_quotation_id: id }));
    },

    /** version must be the version the customer reviewed. */
    async respond(id: string, approve: boolean, version: number, note?: string | null) {
      unwrap(await db.rpc('respond_to_quotation', { p_quotation_id: id, p_approve: approve, p_version: version, p_note: note ?? undefined }));
    },

    async revise(id: string, note?: string) {
      return unwrap(await db.rpc('revise_quotation', { p_quotation_id: id, p_note: note }));
    },

    async deleteDraft(id: string) {
      unwrap(await db.rpc('delete_draft_quotation', { p_quotation_id: id }));
    },

    async createInvoice(id: string) {
      return unwrap(await db.rpc('create_invoice_from_quotation', { p_quotation_id: id }));
    },
  };
}

export function invoicesService(db: WoodcraftClient) {
  return {
    async list(params: ListParams & { customerId?: string } = {}) {
      const r = range(params);
      let q = db
        .from('invoices')
        .select('*, customer:customers(id, full_name, phone), project:projects(id, title)', { count: 'exact' })
        .order('created_at', { ascending: false })
        .range(r.from, r.to);
      if (params.status) q = q.eq('status', params.status as InvoiceStatus);
      if (params.customerId) q = q.eq('customer_id', params.customerId);
      const s = searchTerm(params.search);
      if (s) q = q.ilike('invoice_number', `%${s}%`);
      const { data, error, count } = await q;
      check(error);
      return { rows: data ?? [], count: count ?? 0, page: r.page, pageSize: r.pageSize };
    },

    async get(id: string) {
      return unwrapOne(
        await db
          .from('invoices')
          .select(
            '*, customer:customers(id, full_name, phone, email, address_line, city, state, postal_code), project:projects(id, title, project_number), items:invoice_items(*), payments(*, adjustments:payment_adjustments(*))',
          )
          .eq('id', id)
          .order('sort_order', { referencedTable: 'invoice_items' })
          .maybeSingle(),
      );
    },

    async create(v: InvoiceValues) {
      return unwrap(
        await db.rpc('create_invoice', {
          p_customer_id: v.customer_id,
          p_project_id: v.project_id as string,
          p_invoice_date: v.invoice_date,
          p_due_date: v.due_date,
          p_labour_charges: v.labour_charges,
          p_transport_charges: v.transport_charges,
          p_additional_charges: v.additional_charges,
          p_discount_amount: v.discount_amount,
          p_tax_rate: v.tax_rate,
          p_terms: v.terms as string,
          p_notes: v.notes as string,
          p_items: itemsPayload(v.items),
        }),
      );
    },

    async cancel(id: string, reason: string) {
      unwrap(await db.rpc('cancel_invoice', { p_invoice_id: id, p_reason: reason }));
    },

    async recordPayment(invoiceId: string, v: PaymentValues) {
      return unwrap(
        await db.rpc('record_payment', {
          p_invoice_id: invoiceId,
          p_amount: v.amount,
          p_payment_date: v.payment_date,
          p_method: v.method as PaymentMethod,
          p_transaction_reference: v.transaction_reference ?? undefined,
          p_notes: v.notes ?? undefined,
        }),
      );
    },

    async recordAdjustment(paymentId: string, type: 'REFUND' | 'CORRECTION' | 'REVERSAL', amount: number, reason: string) {
      return unwrap(
        await db.rpc('record_payment_adjustment', { p_payment_id: paymentId, p_adjustment_type: type, p_amount: amount, p_reason: reason }),
      );
    },

    async payments(limit = 50) {
      return (
        unwrap(
          await db
            .from('payments')
            .select('*, invoice:invoices(id, invoice_number), customer:customers(id, full_name)')
            .order('created_at', { ascending: false })
            .limit(limit),
        ) ?? []
      );
    },
  };
}
