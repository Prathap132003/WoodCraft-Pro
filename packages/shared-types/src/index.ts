import type { Database } from './database.generated';

export type { Database, Json } from './database.generated';

type PublicSchema = Database['public'];

/** Row type of a public table, e.g. `Tables<'customers'>`. */
export type Tables<T extends keyof PublicSchema['Tables']> = PublicSchema['Tables'][T]['Row'];
export type TablesInsert<T extends keyof PublicSchema['Tables']> = PublicSchema['Tables'][T]['Insert'];
export type TablesUpdate<T extends keyof PublicSchema['Tables']> = PublicSchema['Tables'][T]['Update'];
export type Enums<T extends keyof PublicSchema['Enums']> = PublicSchema['Enums'][T];
export type RpcArgs<T extends keyof PublicSchema['Functions']> = PublicSchema['Functions'][T]['Args'];

export type UserRole = Enums<'user_role'>;
export type AppLanguage = Enums<'app_language'>;
export type LengthUnit = Enums<'length_unit'>;
export type ProjectType = Enums<'project_type'>;
export type ProjectStatus = Enums<'project_status'>;
export type EnquiryStatus = Enums<'enquiry_status'>;
export type QuotationStatus = Enums<'quotation_status'>;
export type InvoiceStatus = Enums<'invoice_status'>;
export type PaymentMethod = Enums<'payment_method'>;
export type MeasurementCategory = Enums<'measurement_category'>;
export type MaterialCategory = Enums<'material_category'>;
export type ExpenseCategory = Enums<'expense_category'>;
export type StockTxnType = Enums<'stock_txn_type'>;
export type TaskStatus = Enums<'task_status'>;
export type AppointmentStatus = Enums<'appointment_status'>;
export type AppointmentType = Enums<'appointment_type'>;

export type Profile = Tables<'profiles'>;
export type Customer = Tables<'customers'>;
export type Enquiry = Tables<'enquiries'>;
export type Project = Tables<'projects'>;
export type ProjectUpdate = Tables<'project_updates'>;
export type ProjectMilestone = Tables<'project_milestones'>;
export type ProjectTask = Tables<'project_tasks'>;
export type ProjectFile = Tables<'project_files'>;
export type Measurement = Tables<'measurements'>;
export type MeasurementItem = Tables<'measurement_items'>;
export type Quotation = Tables<'quotations'>;
export type QuotationItem = Tables<'quotation_items'>;
export type Invoice = Tables<'invoices'>;
export type Payment = Tables<'payments'>;
export type Material = Tables<'materials'>;
export type Expense = Tables<'expenses'>;
export type Appointment = Tables<'appointments'>;
export type AppNotification = Tables<'notifications'>;
export type Design = Tables<'designs'>;
export type DesignCategory = Tables<'design_categories'>;
export type Business = Tables<'businesses'>;
export type BusinessSettings = Tables<'business_settings'>;

/** Shape returned by `owner_dashboard_stats()`. */
export interface DashboardStats {
  total_customers: number;
  total_enquiries: number;
  total_projects: number;
  active_projects: number;
  completed_projects: number;
  pending_enquiries: number;
  pending_quotations: number;
  quotation_value: number;
  payments_received: number;
  outstanding_payments: number;
  monthly_revenue: number;
  monthly_expenses: number;
  low_stock_items: number;
  upcoming_appointments: number;
  project_status: Partial<Record<ProjectStatus, number>>;
}

export interface MonthlyFinancial {
  month: string;
  revenue: number;
  expenses: number;
}
