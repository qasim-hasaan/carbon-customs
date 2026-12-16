-- Carbon Customs schema, version 1.
-- Rules: never edit a migration that has run in production; add a new numbered file instead.
-- Statements are separated by a semicolon at the end of a line (the runner splits on that).
-- Emails are stored lowercased by the application; dates and times are the workshop's local time.

-- Staff accounts, sessions and one-time password links ------------------------------------

create table staff (
  id uuid primary key default gen_random_uuid(),
  email text not null unique check (email = lower(email) and length(email) <= 254),
  name text not null check (length(name) between 1 and 100),
  role text not null check (role in ('super_admin', 'admin', 'sales', 'workshop')),
  password_hash text,
  active boolean not null default true,
  failed_logins int not null default 0,
  locked_until timestamptz,
  last_login_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table sessions (
  token_hash text primary key,
  staff_id uuid not null references staff (id) on delete cascade,
  expires_at timestamptz not null,
  created_at timestamptz not null default now()
);
create index sessions_staff_idx on sessions (staff_id);
create index sessions_expiry_idx on sessions (expires_at);

create table password_tokens (
  token_hash text primary key,
  staff_id uuid not null references staff (id) on delete cascade,
  purpose text not null check (purpose in ('invite', 'reset')),
  expires_at timestamptz not null,
  used_at timestamptz,
  created_at timestamptz not null default now()
);
create index password_tokens_staff_idx on password_tokens (staff_id);

-- Customers (CRM). One record per email address -------------------------------------------

create table customers (
  id uuid primary key default gen_random_uuid(),
  email text not null unique check (email = lower(email) and length(email) <= 254),
  name text not null check (length(name) between 1 and 100),
  phone text check (length(phone) <= 30),
  lead_status text not null default 'new' check (lead_status in ('new', 'contacted', 'qualified', 'quotation_sent', 'negotiation', 'converted', 'closed')),
  source text not null check (source in ('contact_form', 'vehicle_inquiry', 'booking', 'custom_build')),
  assigned_to uuid references staff (id) on delete set null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  last_contact_at timestamptz not null default now()
);
create index customers_status_idx on customers (lead_status, last_contact_at desc);
create index customers_assigned_idx on customers (assigned_to);

create table customer_notes (
  id uuid primary key default gen_random_uuid(),
  customer_id uuid not null references customers (id) on delete cascade,
  staff_id uuid references staff (id) on delete set null,
  body text not null check (length(body) between 1 and 4000),
  created_at timestamptz not null default now()
);
create index customer_notes_customer_idx on customer_notes (customer_id, created_at desc);

-- Vehicle inventory -------------------------------------------------------------------------

create table vehicles (
  id text primary key check (id ~ '^[a-z0-9]+(-[a-z0-9]+)*$' and length(id) <= 120),
  make text not null check (length(make) between 1 and 60),
  model text not null check (length(model) between 1 and 60),
  trim text check (length(trim) <= 80),
  year int not null check (year between 1900 and 2100),
  category text not null check (category in ('car', 'motorcycle')),
  segment text not null check (segment in ('sports', 'suv', 'sedan', 'motorcycle')),
  condition text not null default 'used' check (condition in ('new', 'used')),
  mileage_km int not null check (mileage_km >= 0),
  price int not null check (price >= 0),
  negotiable boolean not null default false,
  availability text not null check (availability in ('available', 'reserved', 'sold', 'incoming')),
  featured boolean not null default false,
  engine text not null,
  power_hp int not null check (power_hp >= 0),
  torque_nm int not null check (torque_nm >= 0),
  transmission text not null,
  drivetrain text not null,
  fuel text not null check (fuel in ('Gasoline', 'Diesel', 'Hybrid', 'Electric')),
  body_style text not null,
  exterior_color text not null,
  interior_color text,
  acceleration real check (acceleration > 0),
  description text not null,
  features text[] not null default '{}',
  archived_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index vehicles_listing_idx on vehicles (segment, availability) where archived_at is null;
create index vehicles_make_idx on vehicles (make) where archived_at is null;
create index vehicles_price_idx on vehicles (price) where archived_at is null;
create index vehicles_featured_idx on vehicles (created_at desc) where archived_at is null and featured;

-- Photos uploaded through the admin (files live in Blob storage, only the path is stored here).
create table vehicle_photos (
  id uuid primary key default gen_random_uuid(),
  vehicle_id text not null references vehicles (id) on delete cascade,
  pathname text not null unique,
  alt text not null default '',
  position int not null default 0,
  width int check (width between 1 and 10000),
  height int check (height between 1 and 10000),
  created_at timestamptz not null default now()
);
create index vehicle_photos_vehicle_idx on vehicle_photos (vehicle_id, position);

-- Workshop services -------------------------------------------------------------------------

create table services (
  id text primary key check (id ~ '^[a-z0-9]+(-[a-z0-9]+)*$'),
  name text not null,
  category text not null check (category in ('service', 'performance', 'styling')),
  summary text not null,
  benefits text[] not null default '{}',
  includes text[] not null default '{}',
  applies_to text[] not null default '{car,motorcycle}',
  active boolean not null default true,
  position int not null default 0,
  updated_at timestamptz not null default now()
);

-- Customer submissions ----------------------------------------------------------------------

create table inquiries (
  id uuid primary key default gen_random_uuid(),
  reference text not null unique,
  customer_id uuid not null references customers (id) on delete restrict,
  topic text not null,
  subject text not null default '',
  message text not null check (length(message) <= 5000),
  vehicle_id text references vehicles (id) on delete set null,
  preferred_date date,
  status text not null default 'new' check (status in ('new', 'in_progress', 'closed')),
  assigned_to uuid references staff (id) on delete set null,
  idempotency_key uuid unique,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index inquiries_status_idx on inquiries (status, created_at desc);
create index inquiries_customer_idx on inquiries (customer_id);

create table appointments (
  id uuid primary key default gen_random_uuid(),
  reference text not null unique,
  customer_id uuid not null references customers (id) on delete restrict,
  service_ids text[] not null check (cardinality(service_ids) between 1 and 6),
  vehicle_make text not null check (length(vehicle_make) between 1 and 60),
  vehicle_model text not null check (length(vehicle_model) between 1 and 60),
  vehicle_year int check (vehicle_year between 1900 and 2100),
  slot_date date not null,
  slot_time time not null,
  bay int not null check (bay >= 1),
  status text not null default 'pending' check (status in ('pending', 'confirmed', 'in_progress', 'completed', 'cancelled', 'declined')),
  notes text not null default '' check (length(notes) <= 2000),
  assigned_to uuid references staff (id) on delete set null,
  idempotency_key uuid unique,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
-- Capacity: at most one active booking per bay and slot. Enforced by the database, so two
-- visitors booking the last bay at the same moment cannot both succeed.
create unique index appointments_bay_slot_key on appointments (slot_date, slot_time, bay) where status in ('pending', 'confirmed', 'in_progress');
create index appointments_date_idx on appointments (slot_date, slot_time);
create index appointments_customer_idx on appointments (customer_id);

create table customization_requests (
  id uuid primary key default gen_random_uuid(),
  reference text not null unique,
  customer_id uuid not null references customers (id) on delete restrict,
  categories text[] not null check (cardinality(categories) between 1 and 10),
  vehicle_make text not null check (length(vehicle_make) between 1 and 60),
  vehicle_model text not null check (length(vehicle_model) between 1 and 60),
  vehicle_year int check (vehicle_year between 1900 and 2100),
  budget text not null check (budget in ('under_5k', '5k_15k', '15k_30k', '30k_60k', 'over_60k', 'not_sure')),
  description text not null check (length(description) <= 5000),
  target_date date,
  consultation boolean not null default false,
  status text not null default 'new' check (status in ('new', 'reviewing', 'quoted', 'approved', 'in_progress', 'completed', 'cancelled')),
  assigned_to uuid references staff (id) on delete set null,
  idempotency_key uuid unique,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index customization_status_idx on customization_requests (status, created_at desc);
create index customization_customer_idx on customization_requests (customer_id);

-- Reference photos customers attach; private files, served to staff only.
create table customization_images (
  id uuid primary key default gen_random_uuid(),
  request_id uuid not null references customization_requests (id) on delete cascade,
  pathname text not null unique,
  content_type text not null,
  size_bytes int not null check (size_bytes > 0),
  created_at timestamptz not null default now()
);
create index customization_images_request_idx on customization_images (request_id);

-- Quotes are written by staff; nothing is priced automatically.
create table quotes (
  id uuid primary key default gen_random_uuid(),
  reference text not null unique,
  customer_id uuid not null references customers (id) on delete restrict,
  customization_id uuid references customization_requests (id) on delete set null,
  items jsonb not null,
  total int not null check (total >= 0),
  valid_until date,
  status text not null default 'draft' check (status in ('draft', 'sent', 'accepted', 'declined', 'withdrawn')),
  notes text not null default '' check (length(notes) <= 2000),
  created_by uuid references staff (id) on delete set null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  sent_at timestamptz
);
create index quotes_customer_idx on quotes (customer_id);
create index quotes_customization_idx on quotes (customization_id);

-- Operations --------------------------------------------------------------------------------

-- Email outbox: every notification is stored first, so a failed send can be retried.
create table notifications (
  id uuid primary key default gen_random_uuid(),
  kind text not null,
  audience text not null check (audience in ('customer', 'staff')),
  recipient text not null,
  subject text not null,
  body_text text not null,
  body_html text not null,
  status text not null default 'pending' check (status in ('pending', 'sent', 'failed', 'skipped')),
  attempts int not null default 0,
  last_error text,
  customer_id uuid references customers (id) on delete cascade,
  created_at timestamptz not null default now(),
  sent_at timestamptz
);
create index notifications_status_idx on notifications (status, created_at);
create index notifications_customer_idx on notifications (customer_id);

-- Editable site content (FAQ, banner, opening hours), validated by the API per key.
create table site_content (
  key text primary key,
  value jsonb not null,
  updated_by uuid references staff (id) on delete set null,
  updated_at timestamptz not null default now()
);

create table audit_log (
  id uuid primary key default gen_random_uuid(),
  staff_id uuid references staff (id) on delete set null,
  action text not null,
  entity_type text not null,
  entity_id text,
  details jsonb not null default '{}',
  created_at timestamptz not null default now()
);
create index audit_log_created_idx on audit_log (created_at desc);
create index audit_log_entity_idx on audit_log (entity_type, entity_id);

create table rate_limits (
  key text not null,
  window_start timestamptz not null,
  hits int not null default 1,
  primary key (key, window_start)
);
