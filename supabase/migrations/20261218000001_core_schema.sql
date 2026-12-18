-- =====================================================================
-- WoodCraft Pro – core schema
-- All tables, enums, constraints and indexes. Security (grants, RLS)
-- lives in 20261218000002_security.sql; business workflows (RPCs) in
-- 20261218000003_workflows.sql.
-- Money: numeric(14,2) INR. Lengths: millimetres (base unit).
-- =====================================================================

create extension if not exists citext with schema extensions;

create schema if not exists private;
comment on schema private is 'Internal helpers. Not exposed through PostgREST.';

-- ---------------------------------------------------------------------
-- Enums
-- ---------------------------------------------------------------------
create type public.user_role as enum ('OWNER', 'STAFF', 'CUSTOMER');
create type public.app_language as enum ('en', 'ta');
create type public.length_unit as enum ('ft', 'in', 'mm', 'cm', 'm');

create type public.project_type as enum (
  'WOODEN_DOORS', 'WOODEN_WINDOWS', 'WARDROBES', 'CUPBOARDS', 'KITCHEN_INTERIORS',
  'TV_SHOWCASES', 'BEDROOM_INTERIORS', 'PLYWOOD_FURNITURE', 'CUSTOM_FURNITURE',
  'FULL_HOME_INTERIORS', 'OTHER'
);

create type public.enquiry_status as enum (
  'NEW', 'CONTACTED', 'SITE_VISIT_SCHEDULED', 'QUOTATION_PENDING', 'CONVERTED', 'REJECTED'
);

create type public.project_status as enum (
  'ENQUIRY', 'PLANNING', 'MEASUREMENT', 'QUOTATION', 'APPROVED', 'MATERIAL_PROCUREMENT',
  'IN_PROGRESS', 'INSTALLATION', 'COMPLETED', 'CANCELLED'
);

create type public.measurement_category as enum (
  'DOOR', 'WINDOW', 'CUPBOARD', 'WARDROBE', 'KITCHEN_CABINET', 'TV_SHOWCASE', 'SHELF',
  'TABLE', 'CUSTOM_FURNITURE'
);

create type public.material_category as enum (
  'PLYWOOD', 'MDF', 'PARTICLE_BOARD', 'SOLID_WOOD', 'LAMINATE', 'VENEER', 'HARDWARE',
  'HINGES', 'HANDLES', 'SCREWS', 'ADHESIVES', 'PAINTS', 'POLISH', 'GLASS', 'ACCESSORIES'
);

create type public.quotation_status as enum ('DRAFT', 'SENT', 'APPROVED', 'REJECTED', 'EXPIRED');
create type public.invoice_status as enum ('ISSUED', 'PARTIALLY_PAID', 'PAID', 'CANCELLED');
create type public.payment_method as enum ('CASH', 'UPI', 'BANK_TRANSFER', 'CARD', 'OTHER');
create type public.payment_adjustment_type as enum ('REFUND', 'CORRECTION', 'REVERSAL');

create type public.expense_category as enum (
  'MATERIAL_PURCHASE', 'LABOUR', 'TRANSPORT', 'TOOLS', 'ELECTRICITY', 'WORKSHOP',
  'RENT', 'MAINTENANCE', 'OTHER'
);

create type public.stock_txn_type as enum ('OPENING', 'PURCHASE', 'CONSUMPTION', 'RETURN', 'ADJUSTMENT');
create type public.task_status as enum ('TODO', 'IN_PROGRESS', 'BLOCKED', 'DONE');
create type public.task_priority as enum ('LOW', 'MEDIUM', 'HIGH');
create type public.milestone_status as enum ('PENDING', 'IN_PROGRESS', 'DONE');
create type public.appointment_type as enum ('SITE_VISIT', 'CUSTOMER_MEETING', 'INSTALLATION', 'OTHER');
create type public.appointment_status as enum ('SCHEDULED', 'CONFIRMED', 'COMPLETED', 'CANCELLED');
create type public.attendance_status as enum ('PRESENT', 'ABSENT', 'HALF_DAY', 'LEAVE');
create type public.material_request_status as enum ('PENDING', 'APPROVED', 'REJECTED', 'FULFILLED');
create type public.worker_trade as enum ('CARPENTER', 'HELPER', 'POLISHER', 'INSTALLER', 'SUPERVISOR', 'DESIGNER', 'OTHER');
create type public.file_kind as enum ('PHOTO', 'DOCUMENT', 'VOICE_NOTE', 'DRAWING');
create type public.file_stage as enum ('REFERENCE', 'PROGRESS', 'COMPLETION');
create type public.project_update_type as enum ('NOTE', 'STATUS_CHANGE', 'PROGRESS', 'PHOTO', 'VOICE_NOTE', 'MILESTONE', 'TASK');
create type public.push_platform as enum ('ios', 'android', 'web');

-- ---------------------------------------------------------------------
-- Generic trigger: updated_at
-- ---------------------------------------------------------------------
create or replace function private.set_updated_at()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  new.updated_at := now();
  return new;
end;
$$;

-- ---------------------------------------------------------------------
-- BUSINESS
-- ---------------------------------------------------------------------
create table public.businesses (
  id            uuid primary key default gen_random_uuid(),
  name          text not null check (length(trim(name)) between 2 and 120),
  legal_name    text,
  tagline       text,
  phone         text,
  whatsapp      text,
  email         text,
  address_line  text,
  city          text,
  state         text,
  postal_code   text,
  gstin         text,
  logo_path     text,
  created_at    timestamptz not null default now(),
  updated_at    timestamptz not null default now()
);

create table public.business_settings (
  business_id              uuid primary key references public.businesses(id) on delete cascade,
  currency                 text not null default 'INR' check (currency = 'INR'),
  tax_label                text not null default 'GST',
  default_tax_rate         numeric(5,2) not null default 18 check (default_tax_rate between 0 and 100),
  quotation_validity_days  int not null default 30 check (quotation_validity_days between 1 and 365),
  invoice_due_days         int not null default 15 check (invoice_due_days between 0 and 365),
  quotation_terms          text,
  invoice_terms            text,
  bank_details             text,
  upi_id                   text,
  default_length_unit      public.length_unit not null default 'ft',
  attendance_enabled       boolean not null default true,
  updated_at               timestamptz not null default now()
);

-- Per-business, per-type, per-year counters for human-readable numbers.
create table public.document_sequences (
  business_id uuid not null references public.businesses(id) on delete cascade,
  doc_type    text not null,
  period      text not null,
  last_value  int  not null default 0,
  primary key (business_id, doc_type, period)
);

-- ---------------------------------------------------------------------
-- USERS
-- ---------------------------------------------------------------------
create table public.profiles (
  id           uuid primary key references auth.users(id) on delete cascade,
  business_id  uuid not null references public.businesses(id),
  role         public.user_role not null default 'CUSTOMER',
  full_name    text not null default '' check (length(full_name) <= 120),
  phone        text check (phone is null or phone ~ '^\+?[0-9 ]{7,20}$'),
  email        extensions.citext,
  avatar_path  text,
  language     public.app_language not null default 'en',
  is_active    boolean not null default true,
  created_at   timestamptz not null default now(),
  updated_at   timestamptz not null default now()
);
create index profiles_business_role_idx on public.profiles (business_id, role);

create table public.staff_permissions (
  id           uuid primary key default gen_random_uuid(),
  business_id  uuid not null references public.businesses(id) on delete cascade,
  profile_id   uuid not null references public.profiles(id) on delete cascade,
  permission   text not null check (permission in (
                 'MANAGE_ENQUIRIES', 'MANAGE_INVENTORY', 'MANAGE_APPOINTMENTS',
                 'VIEW_CUSTOMERS', 'RECORD_ATTENDANCE')),
  granted_by   uuid references public.profiles(id),
  created_at   timestamptz not null default now(),
  unique (profile_id, permission)
);

-- ---------------------------------------------------------------------
-- CUSTOMERS
-- ---------------------------------------------------------------------
create table public.customers (
  id             uuid primary key default gen_random_uuid(),
  business_id    uuid not null references public.businesses(id),
  profile_id     uuid unique references public.profiles(id) on delete set null,
  customer_code  text not null,
  full_name      text not null check (length(trim(full_name)) between 2 and 120),
  phone          text check (phone is null or phone ~ '^\+?[0-9 ]{7,20}$'),
  alt_phone      text check (alt_phone is null or alt_phone ~ '^\+?[0-9 ]{7,20}$'),
  email          extensions.citext,
  address_line   text,
  city           text,
  state          text,
  postal_code    text check (postal_code is null or postal_code ~ '^[0-9]{6}$'),
  site_location  text,
  site_lat       double precision check (site_lat is null or site_lat between -90 and 90),
  site_lng       double precision check (site_lng is null or site_lng between -180 and 180),
  notes          text,
  created_by     uuid references public.profiles(id),
  created_at     timestamptz not null default now(),
  updated_at     timestamptz not null default now(),
  deleted_at     timestamptz,
  unique (business_id, customer_code)
);
create index customers_business_idx on public.customers (business_id) where deleted_at is null;
create index customers_name_idx on public.customers (business_id, lower(full_name));
create index customers_phone_idx on public.customers (business_id, phone);

create table public.customer_addresses (
  id            uuid primary key default gen_random_uuid(),
  business_id   uuid not null references public.businesses(id),
  customer_id   uuid not null references public.customers(id) on delete cascade,
  label         text not null default 'Site',
  address_line  text not null,
  city          text,
  state         text,
  postal_code   text,
  lat           double precision,
  lng           double precision,
  is_primary    boolean not null default false,
  created_at    timestamptz not null default now(),
  updated_at    timestamptz not null default now()
);
create index customer_addresses_customer_idx on public.customer_addresses (customer_id);

-- ---------------------------------------------------------------------
-- DESIGNS (defined before enquiries so an enquiry can reference a design)
-- ---------------------------------------------------------------------
create table public.design_categories (
  id           uuid primary key default gen_random_uuid(),
  business_id  uuid not null references public.businesses(id) on delete cascade,
  slug         text not null check (slug ~ '^[a-z0-9-]+$'),
  name_en      text not null,
  name_ta      text not null,
  sort_order   int not null default 0,
  created_at   timestamptz not null default now(),
  unique (business_id, slug)
);

create table public.designs (
  id                  uuid primary key default gen_random_uuid(),
  business_id         uuid not null references public.businesses(id),
  category_id         uuid not null references public.design_categories(id),
  title               text not null,
  title_ta            text,
  description         text,
  description_ta      text,
  dimensions          text,
  material_info       text,
  price_estimate_min  numeric(14,2) check (price_estimate_min is null or price_estimate_min >= 0),
  price_estimate_max  numeric(14,2) check (price_estimate_max is null or price_estimate_max >= price_estimate_min),
  image_paths         text[] not null default '{}',
  is_demo             boolean not null default false,
  is_published        boolean not null default true,
  created_by          uuid references public.profiles(id),
  created_at          timestamptz not null default now(),
  updated_at          timestamptz not null default now(),
  deleted_at          timestamptz
);
create index designs_category_idx on public.designs (category_id) where deleted_at is null;

create table public.design_customizations (
  id           uuid primary key default gen_random_uuid(),
  business_id  uuid not null references public.businesses(id),
  design_id    uuid not null references public.designs(id) on delete cascade,
  option_type  text not null check (option_type in ('MATERIAL', 'FINISH', 'COLOUR', 'HARDWARE', 'SIZE')),
  name         text not null,
  value        text,
  price_delta  numeric(14,2) not null default 0,
  sort_order   int not null default 0
);
create index design_customizations_design_idx on public.design_customizations (design_id);

create table public.favourites (
  profile_id  uuid not null references public.profiles(id) on delete cascade,
  design_id   uuid not null references public.designs(id) on delete cascade,
  created_at  timestamptz not null default now(),
  primary key (profile_id, design_id)
);

-- ---------------------------------------------------------------------
-- ENQUIRIES
-- ---------------------------------------------------------------------
create table public.enquiries (
  id                    uuid primary key default gen_random_uuid(),
  business_id           uuid not null references public.businesses(id),
  enquiry_number        text not null,
  customer_id           uuid not null references public.customers(id),
  project_type          public.project_type not null,
  description           text not null check (length(trim(description)) >= 5),
  budget                numeric(14,2) check (budget is null or budget >= 0),
  site_address          text,
  preferred_date        date,
  status                public.enquiry_status not null default 'NEW',
  source                text not null default 'APP' check (source in ('APP', 'WEB', 'WALK_IN', 'PHONE', 'WHATSAPP', 'REFERRAL')),
  design_id             uuid references public.designs(id),
  assigned_to           uuid references public.profiles(id),
  converted_project_id  uuid,
  created_by            uuid references public.profiles(id),
  created_at            timestamptz not null default now(),
  updated_at            timestamptz not null default now(),
  deleted_at            timestamptz,
  unique (business_id, enquiry_number)
);
create index enquiries_status_idx on public.enquiries (business_id, status) where deleted_at is null;
create index enquiries_customer_idx on public.enquiries (customer_id);
create index enquiries_assigned_idx on public.enquiries (assigned_to);

create table public.enquiry_files (
  id            uuid primary key default gen_random_uuid(),
  business_id   uuid not null references public.businesses(id),
  enquiry_id    uuid not null references public.enquiries(id) on delete cascade,
  storage_path  text not null unique,
  file_name     text not null,
  mime_type     text,
  size_bytes    bigint check (size_bytes is null or size_bytes between 0 and 26214400),
  uploaded_by   uuid references public.profiles(id),
  created_at    timestamptz not null default now()
);
create index enquiry_files_enquiry_idx on public.enquiry_files (enquiry_id);

-- ---------------------------------------------------------------------
-- PROJECTS
-- ---------------------------------------------------------------------
create table public.projects (
  id                        uuid primary key default gen_random_uuid(),
  business_id               uuid not null references public.businesses(id),
  project_number            text not null,
  customer_id               uuid not null references public.customers(id),
  enquiry_id                uuid references public.enquiries(id),
  title                     text not null check (length(trim(title)) between 2 and 160),
  project_type              public.project_type not null,
  description               text,
  site_address              text,
  site_lat                  double precision,
  site_lng                  double precision,
  start_date                date,
  expected_completion_date  date,
  actual_completion_date    date,
  budget                    numeric(14,2) check (budget is null or budget >= 0),
  status                    public.project_status not null default 'PLANNING',
  progress_percent          int not null default 0 check (progress_percent between 0 and 100),
  cover_photo_path          text,
  created_by                uuid references public.profiles(id),
  created_at                timestamptz not null default now(),
  updated_at                timestamptz not null default now(),
  deleted_at                timestamptz,
  unique (business_id, project_number),
  check (expected_completion_date is null or start_date is null or expected_completion_date >= start_date)
);
create index projects_status_idx on public.projects (business_id, status) where deleted_at is null;
create index projects_customer_idx on public.projects (customer_id);

alter table public.enquiries
  add constraint enquiries_converted_project_fk
  foreign key (converted_project_id) references public.projects(id);

-- Append-only, attributed and timestamped activity log for a project.
create table public.project_updates (
  id                   uuid primary key default gen_random_uuid(),
  business_id          uuid not null references public.businesses(id),
  project_id           uuid not null references public.projects(id) on delete cascade,
  author_id            uuid not null references public.profiles(id),
  update_type          public.project_update_type not null default 'NOTE',
  message              text not null check (length(trim(message)) between 1 and 4000),
  old_status           public.project_status,
  new_status           public.project_status,
  progress_percent     int check (progress_percent is null or progress_percent between 0 and 100),
  is_customer_visible  boolean not null default true,
  client_op_id         uuid unique,
  created_at           timestamptz not null default now()
);
create index project_updates_project_idx on public.project_updates (project_id, created_at desc);

create table public.project_files (
  id                   uuid primary key default gen_random_uuid(),
  business_id          uuid not null references public.businesses(id),
  project_id           uuid not null references public.projects(id) on delete cascade,
  storage_path         text not null unique,
  file_name            text not null,
  mime_type            text,
  size_bytes           bigint check (size_bytes is null or size_bytes between 0 and 52428800),
  kind                 public.file_kind not null default 'PHOTO',
  stage                public.file_stage not null default 'PROGRESS',
  caption              text,
  is_customer_visible  boolean not null default true,
  uploaded_by          uuid references public.profiles(id),
  client_op_id         uuid unique,
  created_at           timestamptz not null default now(),
  deleted_at           timestamptz
);
create index project_files_project_idx on public.project_files (project_id) where deleted_at is null;

create table public.project_milestones (
  id            uuid primary key default gen_random_uuid(),
  business_id   uuid not null references public.businesses(id),
  project_id    uuid not null references public.projects(id) on delete cascade,
  title         text not null,
  description   text,
  due_date      date,
  status        public.milestone_status not null default 'PENDING',
  completed_at  timestamptz,
  sort_order    int not null default 0,
  created_by    uuid references public.profiles(id),
  created_at    timestamptz not null default now(),
  updated_at    timestamptz not null default now()
);
create index project_milestones_project_idx on public.project_milestones (project_id, sort_order);

create table public.project_tasks (
  id            uuid primary key default gen_random_uuid(),
  business_id   uuid not null references public.businesses(id),
  project_id    uuid not null references public.projects(id) on delete cascade,
  milestone_id  uuid references public.project_milestones(id) on delete set null,
  title         text not null,
  description   text,
  assigned_to   uuid references public.profiles(id),
  due_date      date,
  status        public.task_status not null default 'TODO',
  priority      public.task_priority not null default 'MEDIUM',
  completed_at  timestamptz,
  created_by    uuid references public.profiles(id),
  created_at    timestamptz not null default now(),
  updated_at    timestamptz not null default now()
);
create index project_tasks_project_idx on public.project_tasks (project_id);
create index project_tasks_assignee_idx on public.project_tasks (assigned_to, status);

-- ---------------------------------------------------------------------
-- MEASUREMENTS (all lengths stored in millimetres; input_unit is kept so
-- the UI can present values in the unit they were captured in)
-- ---------------------------------------------------------------------
create table public.measurements (
  id            uuid primary key default gen_random_uuid(),
  business_id   uuid not null references public.businesses(id),
  project_id    uuid not null references public.projects(id) on delete cascade,
  title         text not null default 'Site measurement',
  taken_on      date not null default current_date,
  notes         text,
  created_by    uuid references public.profiles(id),
  client_op_id  uuid unique,
  created_at    timestamptz not null default now(),
  updated_at    timestamptz not null default now()
);
create index measurements_project_idx on public.measurements (project_id);

create table public.measurement_items (
  id              uuid primary key default gen_random_uuid(),
  business_id     uuid not null references public.businesses(id),
  measurement_id  uuid not null references public.measurements(id) on delete cascade,
  room            text,
  item_name       text not null,
  category        public.measurement_category not null,
  width_mm        numeric(12,3) not null check (width_mm > 0 and width_mm < 100000),
  height_mm       numeric(12,3) not null check (height_mm > 0 and height_mm < 100000),
  depth_mm        numeric(12,3) check (depth_mm is null or (depth_mm > 0 and depth_mm < 100000)),
  thickness_mm    numeric(12,3) check (thickness_mm is null or (thickness_mm > 0 and thickness_mm < 1000)),
  input_unit      public.length_unit not null default 'ft',
  quantity        int not null default 1 check (quantity between 1 and 10000),
  area_sqm        numeric(14,6) generated always as (round(width_mm * height_mm * quantity / 1000000.0, 6)) stored,
  notes           text,
  photo_paths     text[] not null default '{}',
  created_by      uuid references public.profiles(id),
  client_op_id    uuid unique,
  created_at      timestamptz not null default now(),
  updated_at      timestamptz not null default now()
);
create index measurement_items_measurement_idx on public.measurement_items (measurement_id);

-- ---------------------------------------------------------------------
-- SUPPLIERS / INVENTORY
-- ---------------------------------------------------------------------
create table public.suppliers (
  id              uuid primary key default gen_random_uuid(),
  business_id     uuid not null references public.businesses(id),
  name            text not null,
  contact_person  text,
  phone           text,
  email           extensions.citext,
  address         text,
  gstin           text,
  notes           text,
  created_at      timestamptz not null default now(),
  updated_at      timestamptz not null default now(),
  deleted_at      timestamptz
);
create index suppliers_business_idx on public.suppliers (business_id) where deleted_at is null;

create table public.materials (
  id              uuid primary key default gen_random_uuid(),
  business_id     uuid not null references public.businesses(id),
  material_code   text not null,
  name            text not null,
  category        public.material_category not null,
  brand           text,
  thickness       text,
  size            text,
  unit            text not null default 'sheet',
  purchase_price  numeric(14,2) not null default 0 check (purchase_price >= 0),
  selling_price   numeric(14,2) not null default 0 check (selling_price >= 0),
  minimum_stock   numeric(14,3) not null default 0 check (minimum_stock >= 0),
  supplier_id     uuid references public.suppliers(id),
  notes           text,
  is_active       boolean not null default true,
  created_at      timestamptz not null default now(),
  updated_at      timestamptz not null default now(),
  deleted_at      timestamptz,
  unique (business_id, material_code)
);
create index materials_category_idx on public.materials (business_id, category) where deleted_at is null;

-- Current stock per material. Only changed by private stock functions.
create table public.inventory (
  material_id    uuid primary key references public.materials(id) on delete cascade,
  business_id    uuid not null references public.businesses(id),
  current_stock  numeric(14,3) not null default 0 check (current_stock >= 0),
  updated_at     timestamptz not null default now()
);

create table public.purchases (
  id                 uuid primary key default gen_random_uuid(),
  business_id        uuid not null references public.businesses(id),
  purchase_number    text not null,
  supplier_id        uuid references public.suppliers(id),
  purchase_date      date not null default current_date,
  invoice_reference  text,
  total_amount       numeric(14,2) not null check (total_amount >= 0),
  notes              text,
  created_by         uuid references public.profiles(id),
  created_at         timestamptz not null default now(),
  unique (business_id, purchase_number)
);

create table public.purchase_items (
  id           uuid primary key default gen_random_uuid(),
  business_id  uuid not null references public.businesses(id),
  purchase_id  uuid not null references public.purchases(id) on delete cascade,
  material_id  uuid not null references public.materials(id),
  quantity     numeric(14,3) not null check (quantity > 0),
  unit_cost    numeric(14,2) not null check (unit_cost >= 0),
  amount       numeric(14,2) not null check (amount >= 0)
);
create index purchase_items_purchase_idx on public.purchase_items (purchase_id);

-- Immutable stock ledger.
create table public.stock_transactions (
  id               uuid primary key default gen_random_uuid(),
  business_id      uuid not null references public.businesses(id),
  material_id      uuid not null references public.materials(id),
  txn_type         public.stock_txn_type not null,
  quantity_change  numeric(14,3) not null check (quantity_change <> 0),
  balance_after    numeric(14,3) not null check (balance_after >= 0),
  unit_cost        numeric(14,2),
  project_id       uuid references public.projects(id),
  purchase_id      uuid references public.purchases(id),
  reason           text not null check (length(trim(reason)) >= 3),
  created_by       uuid references public.profiles(id),
  created_at       timestamptz not null default now()
);
create index stock_transactions_material_idx on public.stock_transactions (material_id, created_at desc);
create index stock_transactions_project_idx on public.stock_transactions (project_id);

-- ---------------------------------------------------------------------
-- STAFF / WORKSHOP
-- ---------------------------------------------------------------------
create table public.workers (
  id           uuid primary key default gen_random_uuid(),
  business_id  uuid not null references public.businesses(id),
  profile_id   uuid unique references public.profiles(id) on delete set null,
  full_name    text not null,
  phone        text,
  trade        public.worker_trade not null default 'CARPENTER',
  daily_wage   numeric(14,2) check (daily_wage is null or daily_wage >= 0),
  joined_on    date,
  is_active    boolean not null default true,
  notes        text,
  created_at   timestamptz not null default now(),
  updated_at   timestamptz not null default now(),
  deleted_at   timestamptz
);

create table public.worker_assignments (
  id               uuid primary key default gen_random_uuid(),
  business_id      uuid not null references public.businesses(id),
  worker_id        uuid not null references public.workers(id) on delete cascade,
  project_id       uuid not null references public.projects(id) on delete cascade,
  role_on_project  text,
  assigned_by      uuid references public.profiles(id),
  assigned_at      timestamptz not null default now(),
  unassigned_at    timestamptz
);
create unique index worker_assignments_active_uidx
  on public.worker_assignments (worker_id, project_id) where unassigned_at is null;
create index worker_assignments_project_idx on public.worker_assignments (project_id);

create table public.attendance (
  id           uuid primary key default gen_random_uuid(),
  business_id  uuid not null references public.businesses(id),
  worker_id    uuid not null references public.workers(id) on delete cascade,
  work_date    date not null,
  status       public.attendance_status not null,
  check_in     time,
  check_out    time,
  project_id   uuid references public.projects(id),
  notes        text,
  recorded_by  uuid references public.profiles(id),
  created_at   timestamptz not null default now(),
  updated_at   timestamptz not null default now(),
  unique (worker_id, work_date)
);

create table public.material_requests (
  id             uuid primary key default gen_random_uuid(),
  business_id    uuid not null references public.businesses(id),
  project_id     uuid not null references public.projects(id) on delete cascade,
  material_id    uuid references public.materials(id),
  item_name      text not null,
  quantity       numeric(14,3) not null check (quantity > 0),
  unit           text not null default 'nos',
  notes          text,
  status         public.material_request_status not null default 'PENDING',
  requested_by   uuid not null references public.profiles(id),
  responded_by   uuid references public.profiles(id),
  responded_at   timestamptz,
  response_note  text,
  client_op_id   uuid unique,
  created_at     timestamptz not null default now(),
  updated_at     timestamptz not null default now()
);
create index material_requests_project_idx on public.material_requests (project_id, status);

-- ---------------------------------------------------------------------
-- QUOTATIONS (amounts are written only by public.save_quotation)
-- ---------------------------------------------------------------------
create table public.quotations (
  id                  uuid primary key default gen_random_uuid(),
  business_id         uuid not null references public.businesses(id),
  quotation_number    text not null,
  customer_id         uuid not null references public.customers(id),
  project_id          uuid references public.projects(id),
  version             int not null default 1 check (version >= 1),
  status              public.quotation_status not null default 'DRAFT',
  quotation_date      date not null default current_date,
  expiry_date         date not null,
  labour_charges      numeric(14,2) not null default 0 check (labour_charges >= 0),
  transport_charges   numeric(14,2) not null default 0 check (transport_charges >= 0),
  additional_charges  numeric(14,2) not null default 0 check (additional_charges >= 0),
  discount_amount     numeric(14,2) not null default 0 check (discount_amount >= 0),
  tax_rate            numeric(5,2) not null default 0 check (tax_rate between 0 and 100),
  items_subtotal      numeric(14,2) not null default 0,
  subtotal            numeric(14,2) not null default 0,
  taxable_amount      numeric(14,2) not null default 0 check (taxable_amount >= 0),
  tax_amount          numeric(14,2) not null default 0,
  grand_total         numeric(14,2) not null default 0 check (grand_total >= 0),
  terms               text,
  notes               text,
  sent_at             timestamptz,
  responded_at        timestamptz,
  responded_by        uuid references public.profiles(id),
  response_note       text,
  created_by          uuid references public.profiles(id),
  created_at          timestamptz not null default now(),
  updated_at          timestamptz not null default now(),
  deleted_at          timestamptz,
  unique (business_id, quotation_number),
  check (expiry_date >= quotation_date)
);
create index quotations_status_idx on public.quotations (business_id, status) where deleted_at is null;
create index quotations_customer_idx on public.quotations (customer_id);

create table public.quotation_items (
  id            uuid primary key default gen_random_uuid(),
  business_id   uuid not null references public.businesses(id),
  quotation_id  uuid not null references public.quotations(id) on delete cascade,
  sort_order    int not null default 0,
  item_name     text not null,
  description   text,
  quantity      numeric(14,3) not null check (quantity > 0),
  unit          text not null default 'nos',
  rate          numeric(14,2) not null check (rate >= 0),
  amount        numeric(14,2) not null check (amount >= 0),
  material_id   uuid references public.materials(id)
);
create index quotation_items_quotation_idx on public.quotation_items (quotation_id, sort_order);

-- Every state change of a quotation, with a full snapshot. Approval rows
-- record who approved which version at what time.
create table public.quotation_revisions (
  id            uuid primary key default gen_random_uuid(),
  business_id   uuid not null references public.businesses(id),
  quotation_id  uuid not null references public.quotations(id) on delete cascade,
  version       int not null,
  action        text not null check (action in ('SAVED', 'SENT', 'APPROVED', 'REJECTED', 'REVISED', 'EXPIRED')),
  customer_id   uuid references public.customers(id),
  actor_id      uuid references public.profiles(id),
  snapshot      jsonb not null,
  note          text,
  created_at    timestamptz not null default now()
);
create index quotation_revisions_quotation_idx on public.quotation_revisions (quotation_id, created_at);

-- ---------------------------------------------------------------------
-- INVOICES / PAYMENTS
-- ---------------------------------------------------------------------
create table public.invoices (
  id                  uuid primary key default gen_random_uuid(),
  business_id         uuid not null references public.businesses(id),
  invoice_number      text not null,
  customer_id         uuid not null references public.customers(id),
  project_id          uuid references public.projects(id),
  quotation_id        uuid references public.quotations(id),
  invoice_date        date not null default current_date,
  due_date            date not null,
  items_subtotal      numeric(14,2) not null default 0,
  labour_charges      numeric(14,2) not null default 0 check (labour_charges >= 0),
  transport_charges   numeric(14,2) not null default 0 check (transport_charges >= 0),
  additional_charges  numeric(14,2) not null default 0 check (additional_charges >= 0),
  subtotal            numeric(14,2) not null default 0,
  discount_amount     numeric(14,2) not null default 0 check (discount_amount >= 0),
  taxable_amount      numeric(14,2) not null default 0,
  tax_rate            numeric(5,2) not null default 0 check (tax_rate between 0 and 100),
  tax_amount          numeric(14,2) not null default 0,
  grand_total         numeric(14,2) not null check (grand_total >= 0),
  paid_amount         numeric(14,2) not null default 0 check (paid_amount >= 0),
  outstanding_amount  numeric(14,2) generated always as (grand_total - paid_amount) stored,
  status              public.invoice_status not null default 'ISSUED',
  terms               text,
  notes               text,
  created_by          uuid references public.profiles(id),
  created_at          timestamptz not null default now(),
  updated_at          timestamptz not null default now(),
  unique (business_id, invoice_number),
  check (paid_amount <= grand_total),
  check (due_date >= invoice_date)
);
create index invoices_customer_idx on public.invoices (customer_id);
create index invoices_status_idx on public.invoices (business_id, status);

create table public.invoice_items (
  id           uuid primary key default gen_random_uuid(),
  business_id  uuid not null references public.businesses(id),
  invoice_id   uuid not null references public.invoices(id) on delete cascade,
  sort_order   int not null default 0,
  item_name    text not null,
  description  text,
  quantity     numeric(14,3) not null check (quantity > 0),
  unit         text not null default 'nos',
  rate         numeric(14,2) not null check (rate >= 0),
  amount       numeric(14,2) not null check (amount >= 0)
);
create index invoice_items_invoice_idx on public.invoice_items (invoice_id, sort_order);

-- Immutable. Corrections go through payment_adjustments.
create table public.payments (
  id                     uuid primary key default gen_random_uuid(),
  business_id            uuid not null references public.businesses(id),
  receipt_number         text not null,
  invoice_id             uuid not null references public.invoices(id),
  customer_id            uuid not null references public.customers(id),
  amount                 numeric(14,2) not null check (amount > 0),
  payment_date           date not null default current_date,
  method                 public.payment_method not null,
  transaction_reference  text,
  notes                  text,
  recorded_by            uuid references public.profiles(id),
  created_at             timestamptz not null default now(),
  unique (business_id, receipt_number)
);
create index payments_invoice_idx on public.payments (invoice_id);
create index payments_date_idx on public.payments (business_id, payment_date);

create table public.payment_adjustments (
  id               uuid primary key default gen_random_uuid(),
  business_id      uuid not null references public.businesses(id),
  payment_id       uuid not null references public.payments(id),
  adjustment_type  public.payment_adjustment_type not null,
  amount           numeric(14,2) not null check (amount > 0),
  reason           text not null check (length(trim(reason)) >= 3),
  recorded_by      uuid references public.profiles(id),
  created_at       timestamptz not null default now()
);
create index payment_adjustments_payment_idx on public.payment_adjustments (payment_id);

-- ---------------------------------------------------------------------
-- FINANCE
-- ---------------------------------------------------------------------
create table public.expenses (
  id              uuid primary key default gen_random_uuid(),
  business_id     uuid not null references public.businesses(id),
  expense_number  text not null,
  category        public.expense_category not null,
  amount          numeric(14,2) not null check (amount > 0),
  expense_date    date not null default current_date,
  description     text not null,
  supplier_id     uuid references public.suppliers(id),
  project_id      uuid references public.projects(id),
  purchase_id     uuid references public.purchases(id),
  payment_method  public.payment_method not null default 'CASH',
  receipt_path    text,
  created_by      uuid references public.profiles(id),
  created_at      timestamptz not null default now(),
  updated_at      timestamptz not null default now(),
  deleted_at      timestamptz,
  unique (business_id, expense_number)
);
create index expenses_date_idx on public.expenses (business_id, expense_date) where deleted_at is null;

-- ---------------------------------------------------------------------
-- SCHEDULING
-- ---------------------------------------------------------------------
create table public.appointments (
  id                uuid primary key default gen_random_uuid(),
  business_id       uuid not null references public.businesses(id),
  customer_id       uuid references public.customers(id),
  project_id        uuid references public.projects(id),
  enquiry_id        uuid references public.enquiries(id),
  appointment_type  public.appointment_type not null default 'SITE_VISIT',
  title             text not null,
  notes             text,
  starts_at         timestamptz not null,
  ends_at           timestamptz,
  address           text,
  lat               double precision,
  lng               double precision,
  assigned_to       uuid references public.profiles(id),
  status            public.appointment_status not null default 'SCHEDULED',
  reminder_minutes  int not null default 60 check (reminder_minutes between 0 and 10080),
  reminder_sent_at  timestamptz,
  created_by        uuid references public.profiles(id),
  created_at        timestamptz not null default now(),
  updated_at        timestamptz not null default now(),
  check (ends_at is null or ends_at > starts_at)
);
create index appointments_starts_idx on public.appointments (business_id, starts_at);
create index appointments_assigned_idx on public.appointments (assigned_to, starts_at);

-- ---------------------------------------------------------------------
-- NOTIFICATIONS
-- ---------------------------------------------------------------------
create table public.notifications (
  id            uuid primary key default gen_random_uuid(),
  business_id   uuid not null references public.businesses(id),
  recipient_id  uuid not null references public.profiles(id) on delete cascade,
  type          text not null,
  title         text not null,
  body          text,
  data          jsonb not null default '{}',
  read_at       timestamptz,
  pushed_at     timestamptz,
  created_at    timestamptz not null default now()
);
create index notifications_recipient_idx on public.notifications (recipient_id, created_at desc);

create table public.device_push_tokens (
  id            uuid primary key default gen_random_uuid(),
  profile_id    uuid not null references public.profiles(id) on delete cascade,
  token         text not null unique,
  platform      public.push_platform not null,
  device_name   text,
  last_seen_at  timestamptz not null default now(),
  revoked_at    timestamptz,
  created_at    timestamptz not null default now()
);
create index device_push_tokens_profile_idx on public.device_push_tokens (profile_id) where revoked_at is null;

-- ---------------------------------------------------------------------
-- SYSTEM
-- ---------------------------------------------------------------------
create table public.audit_logs (
  id           bigint generated always as identity primary key,
  business_id  uuid,
  actor_id     uuid,
  table_name   text not null,
  record_id    text,
  action       text not null,
  old_data     jsonb,
  new_data     jsonb,
  created_at   timestamptz not null default now()
);
create index audit_logs_table_idx on public.audit_logs (table_name, record_id);
create index audit_logs_created_idx on public.audit_logs (business_id, created_at desc);

-- ---------------------------------------------------------------------
-- updated_at triggers
-- ---------------------------------------------------------------------
do $$
declare t text;
begin
  foreach t in array array[
    'businesses', 'business_settings', 'profiles', 'customers', 'customer_addresses', 'designs',
    'enquiries', 'projects', 'project_milestones', 'project_tasks', 'measurements',
    'measurement_items', 'suppliers', 'materials', 'workers', 'attendance', 'material_requests',
    'quotations', 'invoices', 'expenses', 'appointments'
  ] loop
    execute format(
      'create trigger set_updated_at before update on public.%I
         for each row execute function private.set_updated_at()', t);
  end loop;
end $$;
