import { z } from 'zod';
import { LENGTH_UNITS } from '@woodcraft/business-rules';
import {
  APPOINTMENT_STATUSES,
  APPOINTMENT_TYPES,
  EDITABLE_ENQUIRY_STATUSES,
  EXPENSE_CATEGORIES,
  MATERIAL_CATEGORIES,
  MEASUREMENT_CATEGORIES,
  PAYMENT_METHODS,
  PROJECT_STATUSES,
  PROJECT_TYPES,
  TASK_STATUSES,
} from '@woodcraft/shared-constants';

/**
 * Error messages are i18n keys (see packages/shared-i18n). UIs translate
 * them with t(message). The database re-validates everything.
 */
const M = {
  required: 'validation.required',
  email: 'validation.email',
  phone: 'validation.phone',
  pincode: 'validation.pincode',
  min: 'validation.tooShort',
  max: 'validation.tooLong',
  positive: 'validation.positive',
  nonNegative: 'validation.nonNegative',
  password: 'validation.password',
  passwordMatch: 'validation.passwordMatch',
  date: 'validation.date',
  dateOrder: 'validation.dateOrder',
  percent: 'validation.percent',
  items: 'validation.itemsRequired',
  discount: 'validation.discountExceeds',
} as const;

const PHONE_RE = /^\+?[0-9 ]{7,20}$/;
const ISO_DATE_RE = /^\d{4}-\d{2}-\d{2}$/;

/** Trimmed optional text; empty string becomes null. */
const optionalText = (max = 500) =>
  z
    .string()
    .trim()
    .max(max, M.max)
    .nullish()
    .transform((v) => (v ? v : null));

const requiredText = (min = 2, max = 200) => z.string().trim().min(1, M.required).min(min, M.min).max(max, M.max);

const optionalPhone = z
  .string()
  .trim()
  .nullish()
  .transform((v) => (v ? v : null))
  .refine((v) => v === null || PHONE_RE.test(v), M.phone);

const optionalEmail = z
  .string()
  .trim()
  .nullish()
  .transform((v) => (v ? v.toLowerCase() : null))
  .refine((v) => v === null || z.string().email().safeParse(v).success, M.email);

const isoDate = z.string().regex(ISO_DATE_RE, M.date);
const optionalDate = z
  .string()
  .nullish()
  .transform((v) => (v ? v : null))
  .refine((v) => v === null || ISO_DATE_RE.test(v), M.date);

/** Accepts numbers or numeric strings from inputs. */
const money = z.coerce.number({ invalid_type_error: M.required }).min(0, M.nonNegative).max(1_000_000_000, M.max);
const optionalMoney = z
  .union([z.literal(''), z.null(), z.undefined(), z.coerce.number().min(0, M.nonNegative).max(1_000_000_000, M.max)])
  .transform((v) => (v === '' || v == null ? null : v));
const uuid = z.string().uuid(M.required);
const optionalUuid = z
  .union([z.literal(''), z.null(), z.undefined(), z.string().uuid()])
  .transform((v) => (v ? v : null));

// ---------------------------------------------------------------------
// Auth & profile
// ---------------------------------------------------------------------
export const passwordSchema = z
  .string()
  .min(8, M.password)
  .max(72, M.max)
  .regex(/[A-Za-z]/, M.password)
  .regex(/[0-9]/, M.password);

export const loginSchema = z.object({
  email: z.string().trim().min(1, M.required).email(M.email),
  password: z.string().min(1, M.required),
});

export const signupSchema = z.object({
  fullName: requiredText(2, 120),
  email: z.string().trim().min(1, M.required).email(M.email),
  phone: optionalPhone,
  password: passwordSchema,
  language: z.enum(['en', 'ta']).default('en'),
});

export const forgotPasswordSchema = z.object({
  email: z.string().trim().min(1, M.required).email(M.email),
});

export const resetPasswordSchema = z
  .object({ password: passwordSchema, confirmPassword: z.string() })
  .refine((v) => v.password === v.confirmPassword, { message: M.passwordMatch, path: ['confirmPassword'] });

export const phoneOtpRequestSchema = z.object({
  phone: z.string().trim().regex(/^\+[1-9][0-9]{7,14}$/, M.phone),
});
export const phoneOtpVerifySchema = phoneOtpRequestSchema.extend({
  token: z.string().trim().regex(/^[0-9]{6}$/, M.required),
});

export const profileSchema = z.object({
  full_name: requiredText(2, 120),
  phone: optionalPhone,
  language: z.enum(['en', 'ta']),
});

// ---------------------------------------------------------------------
// Customers & enquiries
// ---------------------------------------------------------------------
export const customerSchema = z.object({
  full_name: requiredText(2, 120),
  phone: optionalPhone,
  alt_phone: optionalPhone,
  email: optionalEmail,
  address_line: optionalText(300),
  city: optionalText(80),
  state: optionalText(80),
  postal_code: z
    .string()
    .trim()
    .nullish()
    .transform((v) => (v ? v : null))
    .refine((v) => v === null || /^[0-9]{6}$/.test(v), M.pincode),
  site_location: optionalText(300),
  site_lat: z.number().min(-90).max(90).nullish(),
  site_lng: z.number().min(-180).max(180).nullish(),
  notes: optionalText(2000),
});

const enquiryBase = {
  project_type: z.enum(PROJECT_TYPES as [string, ...string[]]),
  description: z.string().trim().min(5, M.min).max(4000, M.max),
  budget: optionalMoney,
  site_address: optionalText(300),
  preferred_date: optionalDate,
  design_id: optionalUuid,
};

/** Enquiry submitted by a customer for themselves. */
export const customerEnquirySchema = z.object(enquiryBase);

/** Enquiry captured by the owner/staff on behalf of a customer. */
export const enquirySchema = z.object({
  ...enquiryBase,
  customer_id: uuid,
  source: z.enum(['APP', 'WEB', 'WALK_IN', 'PHONE', 'WHATSAPP', 'REFERRAL']).default('PHONE'),
  assigned_to: optionalUuid,
});

export const enquiryUpdateSchema = z.object({
  status: z.enum(EDITABLE_ENQUIRY_STATUSES as [string, ...string[]]),
  assigned_to: optionalUuid,
});

export const convertEnquirySchema = z
  .object({
    title: requiredText(2, 160),
    start_date: optionalDate,
    expected_completion_date: optionalDate,
    budget: optionalMoney,
  })
  .refine((v) => !v.start_date || !v.expected_completion_date || v.expected_completion_date >= v.start_date, {
    message: M.dateOrder,
    path: ['expected_completion_date'],
  });

// ---------------------------------------------------------------------
// Projects
// ---------------------------------------------------------------------
export const projectSchema = z
  .object({
    customer_id: uuid,
    title: requiredText(2, 160),
    project_type: z.enum(PROJECT_TYPES as [string, ...string[]]),
    description: optionalText(4000),
    site_address: optionalText(300),
    start_date: optionalDate,
    expected_completion_date: optionalDate,
    budget: optionalMoney,
    status: z.enum(PROJECT_STATUSES as [string, ...string[]]).default('PLANNING'),
  })
  .refine((v) => !v.start_date || !v.expected_completion_date || v.expected_completion_date >= v.start_date, {
    message: M.dateOrder,
    path: ['expected_completion_date'],
  });

export const projectStatusUpdateSchema = z.object({
  status: z.enum(PROJECT_STATUSES as [string, ...string[]]).nullish(),
  progress: z.coerce.number().int().min(0, M.percent).max(100, M.percent).nullish(),
  message: optionalText(4000),
  customer_visible: z.boolean().default(true),
});

export const projectNoteSchema = z.object({
  message: z.string().trim().min(1, M.required).max(4000, M.max),
  is_customer_visible: z.boolean().default(true),
});

export const milestoneSchema = z.object({
  title: requiredText(2, 160),
  description: optionalText(1000),
  due_date: optionalDate,
});

export const taskSchema = z.object({
  title: requiredText(2, 160),
  description: optionalText(2000),
  assigned_to: optionalUuid,
  due_date: optionalDate,
  priority: z.enum(['LOW', 'MEDIUM', 'HIGH']).default('MEDIUM'),
  status: z.enum(TASK_STATUSES as [string, ...string[]]).default('TODO'),
});

// ---------------------------------------------------------------------
// Measurements (entered in any unit; converted to mm before saving)
// ---------------------------------------------------------------------
const dim = z.coerce.number({ invalid_type_error: M.required }).positive(M.positive).max(100000, M.max);
const optionalDim = z
  .union([z.literal(''), z.null(), z.undefined(), z.coerce.number().positive(M.positive).max(100000, M.max)])
  .transform((v) => (v === '' || v == null ? null : v));

export const measurementItemSchema = z.object({
  room: optionalText(80),
  item_name: requiredText(1, 120),
  category: z.enum(MEASUREMENT_CATEGORIES as [string, ...string[]]),
  unit: z.enum(LENGTH_UNITS as [string, ...string[]]),
  width: dim,
  height: dim,
  depth: optionalDim,
  thickness: optionalDim,
  quantity: z.coerce.number().int().min(1, M.positive).max(10000, M.max),
  notes: optionalText(1000),
});

export const measurementSchema = z.object({
  title: requiredText(2, 120),
  taken_on: isoDate,
  notes: optionalText(2000),
});

// ---------------------------------------------------------------------
// Quotations & invoices
// ---------------------------------------------------------------------
export const lineItemSchema = z.object({
  item_name: requiredText(1, 200),
  description: optionalText(1000),
  quantity: z.coerce.number().positive(M.positive).max(1_000_000, M.max),
  unit: z.string().trim().min(1, M.required).max(20, M.max),
  rate: money,
  material_id: optionalUuid,
});

const documentBase = {
  customer_id: uuid,
  project_id: optionalUuid,
  labour_charges: money.default(0),
  transport_charges: money.default(0),
  additional_charges: money.default(0),
  discount_amount: money.default(0),
  tax_rate: z.coerce.number().min(0, M.percent).max(100, M.percent),
  terms: optionalText(4000),
  notes: optionalText(4000),
  items: z.array(lineItemSchema).min(1, M.items).max(200, M.max),
};

export const quotationSchema = z
  .object({ ...documentBase, quotation_date: isoDate, expiry_date: isoDate })
  .refine((v) => v.expiry_date >= v.quotation_date, { message: M.dateOrder, path: ['expiry_date'] });

export const invoiceSchema = z
  .object({ ...documentBase, invoice_date: isoDate, due_date: isoDate })
  .refine((v) => v.due_date >= v.invoice_date, { message: M.dateOrder, path: ['due_date'] });

export const quotationResponseSchema = z.object({
  approve: z.boolean(),
  note: optionalText(2000),
});

export const paymentSchema = z.object({
  amount: z.coerce.number().positive(M.positive).max(1_000_000_000, M.max),
  payment_date: isoDate,
  method: z.enum(PAYMENT_METHODS as [string, ...string[]]),
  transaction_reference: optionalText(120),
  notes: optionalText(1000),
});

export const paymentAdjustmentSchema = z.object({
  adjustment_type: z.enum(['REFUND', 'CORRECTION', 'REVERSAL']),
  amount: z.coerce.number().positive(M.positive),
  reason: z.string().trim().min(3, M.min).max(1000, M.max),
});

// ---------------------------------------------------------------------
// Inventory, suppliers, expenses
// ---------------------------------------------------------------------
export const supplierSchema = z.object({
  name: requiredText(2, 120),
  contact_person: optionalText(120),
  phone: optionalPhone,
  email: optionalEmail,
  address: optionalText(300),
  gstin: optionalText(20),
  notes: optionalText(1000),
});

export const materialSchema = z.object({
  name: requiredText(2, 120),
  category: z.enum(MATERIAL_CATEGORIES as [string, ...string[]]),
  brand: optionalText(80),
  thickness: optionalText(40),
  size: optionalText(40),
  unit: z.string().trim().min(1, M.required).max(20, M.max),
  purchase_price: money,
  selling_price: money,
  minimum_stock: z.coerce.number().min(0, M.nonNegative),
  supplier_id: optionalUuid,
  notes: optionalText(1000),
});

export const stockTransactionSchema = z
  .object({
    txn_type: z.enum(['OPENING', 'PURCHASE', 'CONSUMPTION', 'RETURN', 'ADJUSTMENT']),
    quantity: z.coerce.number().refine((v) => v !== 0, M.positive),
    reason: z.string().trim().min(3, M.min).max(500, M.max),
    project_id: optionalUuid,
    unit_cost: optionalMoney,
  })
  .refine((v) => v.txn_type === 'ADJUSTMENT' || v.quantity > 0, { message: M.positive, path: ['quantity'] });

export const expenseSchema = z.object({
  category: z.enum(EXPENSE_CATEGORIES as [string, ...string[]]),
  amount: z.coerce.number().positive(M.positive).max(1_000_000_000, M.max),
  expense_date: isoDate,
  description: requiredText(2, 500),
  supplier_id: optionalUuid,
  project_id: optionalUuid,
  payment_method: z.enum(PAYMENT_METHODS as [string, ...string[]]),
});

// ---------------------------------------------------------------------
// Staff & scheduling
// ---------------------------------------------------------------------
export const workerSchema = z.object({
  full_name: requiredText(2, 120),
  phone: optionalPhone,
  trade: z.enum(['CARPENTER', 'HELPER', 'POLISHER', 'INSTALLER', 'SUPERVISOR', 'DESIGNER', 'OTHER']),
  daily_wage: optionalMoney,
  joined_on: optionalDate,
  notes: optionalText(1000),
});

export const appointmentSchema = z
  .object({
    title: requiredText(2, 160),
    appointment_type: z.enum(APPOINTMENT_TYPES as [string, ...string[]]),
    status: z.enum(APPOINTMENT_STATUSES as [string, ...string[]]).default('SCHEDULED'),
    starts_at: z.string().min(1, M.required),
    ends_at: z
      .string()
      .nullish()
      .transform((v) => (v ? v : null)),
    customer_id: optionalUuid,
    project_id: optionalUuid,
    assigned_to: optionalUuid,
    address: optionalText(300),
    notes: optionalText(2000),
    reminder_minutes: z.coerce.number().int().min(0).max(10080).default(60),
  })
  .refine((v) => !v.ends_at || new Date(v.ends_at) > new Date(v.starts_at), {
    message: M.dateOrder,
    path: ['ends_at'],
  });

export const materialRequestSchema = z.object({
  project_id: uuid,
  material_id: optionalUuid,
  item_name: requiredText(1, 120),
  quantity: z.coerce.number().positive(M.positive),
  unit: z.string().trim().min(1, M.required).max(20, M.max),
  notes: optionalText(1000),
});

// ---------------------------------------------------------------------
// Design gallery (owner)
// ---------------------------------------------------------------------
export const designSchema = z
  .object({
    category_id: uuid,
    title: requiredText(2, 160),
    title_ta: optionalText(160),
    description: optionalText(2000),
    description_ta: optionalText(2000),
    dimensions: optionalText(120),
    material_info: optionalText(300),
    price_estimate_min: optionalMoney,
    price_estimate_max: optionalMoney,
    is_published: z.boolean().default(true),
    image_paths: z.array(z.string()).max(12, M.max).default([]),
  })
  .refine((v) => v.price_estimate_min == null || v.price_estimate_max == null || v.price_estimate_max >= v.price_estimate_min, {
    message: M.dateOrder,
    path: ['price_estimate_max'],
  });

export type DesignValues = z.output<typeof designSchema>;

export type LoginInput = z.infer<typeof loginSchema>;
export type SignupInput = z.input<typeof signupSchema>;
export type CustomerInput = z.input<typeof customerSchema>;
export type CustomerValues = z.output<typeof customerSchema>;
export type EnquiryValues = z.output<typeof enquirySchema>;
export type CustomerEnquiryValues = z.output<typeof customerEnquirySchema>;
export type ProjectValues = z.output<typeof projectSchema>;
export type ConvertEnquiryValues = z.output<typeof convertEnquirySchema>;
export type MeasurementItemValues = z.output<typeof measurementItemSchema>;
export type QuotationValues = z.output<typeof quotationSchema>;
export type InvoiceValues = z.output<typeof invoiceSchema>;
export type PaymentValues = z.output<typeof paymentSchema>;
export type MaterialValues = z.output<typeof materialSchema>;
export type ExpenseValues = z.output<typeof expenseSchema>;
export type AppointmentValues = z.output<typeof appointmentSchema>;
export type TaskValues = z.output<typeof taskSchema>;
export type MilestoneValues = z.output<typeof milestoneSchema>;
export type MaterialRequestValues = z.output<typeof materialRequestSchema>;

export { z };
