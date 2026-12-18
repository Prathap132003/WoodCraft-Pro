import type {
  AppointmentStatus,
  AppointmentType,
  EnquiryStatus,
  ExpenseCategory,
  InvoiceStatus,
  MaterialCategory,
  MeasurementCategory,
  PaymentMethod,
  ProjectStatus,
  ProjectType,
  QuotationStatus,
  TaskStatus,
  UserRole,
} from '@woodcraft/shared-types';

export const APP_NAME = 'Triple Dot WoodCraft';
export const APP_TAGLINE = 'Crafting Wood. Creating Spaces.';
export const CURRENCY = 'INR';
export const DEFAULT_TIMEZONE = 'Asia/Kolkata';

/** Triple Dot WoodCraft palette (cream & walnut, from the brand mockups). */
export const BRAND_COLORS = {
  walnut: '#5B3A22',
  darkWood: '#3B2416',
  cream: '#FBF4EC',
  beige: '#F3E6D6',
  forest: '#3F6B4A',
  gold: '#B8894E',
  caramel: '#B07A4A',
  white: '#FFFFFF',
  danger: '#A23B2C',
  warning: '#94621A',
  success: '#3F6B4A',
} as const;

export const USER_ROLES: UserRole[] = ['OWNER', 'STAFF', 'CUSTOMER'];

export const PROJECT_TYPES: ProjectType[] = [
  'WOODEN_DOORS',
  'WOODEN_WINDOWS',
  'WARDROBES',
  'CUPBOARDS',
  'KITCHEN_INTERIORS',
  'TV_SHOWCASES',
  'BEDROOM_INTERIORS',
  'PLYWOOD_FURNITURE',
  'CUSTOM_FURNITURE',
  'FULL_HOME_INTERIORS',
  'OTHER',
];

export const ENQUIRY_STATUSES: EnquiryStatus[] = [
  'NEW',
  'CONTACTED',
  'SITE_VISIT_SCHEDULED',
  'QUOTATION_PENDING',
  'CONVERTED',
  'REJECTED',
];
/** Statuses an owner/staff member may set by hand (CONVERTED only via conversion). */
export const EDITABLE_ENQUIRY_STATUSES: EnquiryStatus[] = ENQUIRY_STATUSES.filter((s) => s !== 'CONVERTED');

export const PROJECT_STATUSES: ProjectStatus[] = [
  'ENQUIRY',
  'PLANNING',
  'MEASUREMENT',
  'QUOTATION',
  'APPROVED',
  'MATERIAL_PROCUREMENT',
  'IN_PROGRESS',
  'INSTALLATION',
  'COMPLETED',
  'CANCELLED',
];

export const QUOTATION_STATUSES: QuotationStatus[] = ['DRAFT', 'SENT', 'APPROVED', 'REJECTED', 'EXPIRED'];
export const INVOICE_STATUSES: InvoiceStatus[] = ['ISSUED', 'PARTIALLY_PAID', 'PAID', 'CANCELLED'];
export const PAYMENT_METHODS: PaymentMethod[] = ['CASH', 'UPI', 'BANK_TRANSFER', 'CARD', 'OTHER'];

export const MEASUREMENT_CATEGORIES: MeasurementCategory[] = [
  'DOOR',
  'WINDOW',
  'CUPBOARD',
  'WARDROBE',
  'KITCHEN_CABINET',
  'TV_SHOWCASE',
  'SHELF',
  'TABLE',
  'CUSTOM_FURNITURE',
];

export const MATERIAL_CATEGORIES: MaterialCategory[] = [
  'PLYWOOD',
  'MDF',
  'PARTICLE_BOARD',
  'SOLID_WOOD',
  'LAMINATE',
  'VENEER',
  'HARDWARE',
  'HINGES',
  'HANDLES',
  'SCREWS',
  'ADHESIVES',
  'PAINTS',
  'POLISH',
  'GLASS',
  'ACCESSORIES',
];

export const EXPENSE_CATEGORIES: ExpenseCategory[] = [
  'MATERIAL_PURCHASE',
  'LABOUR',
  'TRANSPORT',
  'TOOLS',
  'ELECTRICITY',
  'WORKSHOP',
  'RENT',
  'MAINTENANCE',
  'OTHER',
];

export const TASK_STATUSES: TaskStatus[] = ['TODO', 'IN_PROGRESS', 'BLOCKED', 'DONE'];
export const APPOINTMENT_TYPES: AppointmentType[] = ['SITE_VISIT', 'CUSTOMER_MEETING', 'INSTALLATION', 'OTHER'];
export const APPOINTMENT_STATUSES: AppointmentStatus[] = ['SCHEDULED', 'CONFIRMED', 'COMPLETED', 'CANCELLED'];

/** Visual tone for status badges, shared by web and mobile. */
export type Tone = 'neutral' | 'info' | 'warning' | 'success' | 'danger' | 'accent';

export const STATUS_TONE: Record<string, Tone> = {
  NEW: 'info',
  CONTACTED: 'accent',
  SITE_VISIT_SCHEDULED: 'accent',
  QUOTATION_PENDING: 'warning',
  CONVERTED: 'success',
  REJECTED: 'danger',
  ENQUIRY: 'neutral',
  PLANNING: 'info',
  MEASUREMENT: 'info',
  QUOTATION: 'warning',
  APPROVED: 'success',
  MATERIAL_PROCUREMENT: 'accent',
  IN_PROGRESS: 'accent',
  INSTALLATION: 'accent',
  COMPLETED: 'success',
  CANCELLED: 'danger',
  DRAFT: 'neutral',
  SENT: 'info',
  EXPIRED: 'danger',
  ISSUED: 'info',
  PARTIALLY_PAID: 'warning',
  PAID: 'success',
  TODO: 'neutral',
  BLOCKED: 'danger',
  DONE: 'success',
  SCHEDULED: 'info',
  CONFIRMED: 'success',
  PENDING: 'warning',
  FULFILLED: 'success',
};

export const PAGE_SIZE = 25;
