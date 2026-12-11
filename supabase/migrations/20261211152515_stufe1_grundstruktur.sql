-- Absender-Postfaecher (Kaltakquise-Domains)
create table public.mailboxes (
  id uuid primary key default gen_random_uuid(),
  email text not null unique,
  from_name text not null,
  daily_limit int not null default 30,
  active boolean not null default true,
  created_at timestamptz not null default now()
);

-- Leads (per CSV hochgeladen)
create table public.leads (
  id uuid primary key default gen_random_uuid(),
  email text not null unique,
  first_name text,
  last_name text,
  company text,
  extra jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default now()
);

-- Sperrliste
create table public.suppressions (
  email text primary key,
  reason text not null default 'manual',
  created_at timestamptz not null default now()
);

-- Kampagnen
create table public.campaigns (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  status text not null default 'draft' check (status in ('draft','active','paused','finished')),
  send_from_hour int not null default 8,
  send_to_hour int not null default 17,
  weekdays_only boolean not null default true,
  timezone text not null default 'Europe/Berlin',
  created_at timestamptz not null default now()
);

-- Schritte der Sequenz (Mail 1, 2, 3 ...)
create table public.campaign_steps (
  id uuid primary key default gen_random_uuid(),
  campaign_id uuid not null references public.campaigns(id) on delete cascade,
  step_number int not null,
  delay_days int not null default 0,
  subject text not null,
  body text not null,
  unique (campaign_id, step_number)
);

-- Welcher Lead steckt in welcher Kampagne und wo steht er
create table public.campaign_leads (
  id uuid primary key default gen_random_uuid(),
  campaign_id uuid not null references public.campaigns(id) on delete cascade,
  lead_id uuid not null references public.leads(id) on delete cascade,
  mailbox_id uuid references public.mailboxes(id),
  next_step int not null default 1,
  next_send_at timestamptz,
  status text not null default 'active' check (status in ('active','replied','bounced','unsubscribed','finished')),
  created_at timestamptz not null default now(),
  unique (campaign_id, lead_id)
);

-- Protokoll jeder verschickten Mail
create table public.sent_emails (
  id uuid primary key default gen_random_uuid(),
  campaign_lead_id uuid not null references public.campaign_leads(id) on delete cascade,
  mailbox_id uuid not null references public.mailboxes(id),
  step_number int not null,
  message_id text,
  status text not null default 'sent' check (status in ('sent','failed','bounced')),
  error text,
  sent_at timestamptz not null default now()
);

create index on public.campaign_leads (status, next_send_at);
create index on public.sent_emails (mailbox_id, sent_at);

-- Sicherheit: von aussen kein Zugriff, nur unser Server darf lesen/schreiben
alter table public.mailboxes enable row level security;
alter table public.leads enable row level security;
alter table public.suppressions enable row level security;
alter table public.campaigns enable row level security;
alter table public.campaign_steps enable row level security;
alter table public.campaign_leads enable row level security;
alter table public.sent_emails enable row level security;
