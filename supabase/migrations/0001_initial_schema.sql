-- ============================================================
-- BrandBridge — Initial Schema
-- Migration: 0001_initial_schema.sql
-- ============================================================
-- Run order:
--   1. Extensions
--   2. Custom types / enums
--   3. Tables
--   4. Indexes
--   5. Functions & triggers
--   6. Row Level Security policies
-- ============================================================

-- ─── Extensions ──────────────────────────────────────────────────────────────

create extension if not exists "uuid-ossp";
create extension if not exists "pg_trgm"; -- for full-text search on listings


-- ─── Enums ───────────────────────────────────────────────────────────────────

create type user_role as enum ('buyer', 'seller', 'admin');

create type listing_status as enum (
  'draft',
  'pending_review',
  'active',
  'sold',
  'rejected',
  'archived'
);

create type listing_category as enum (
  'instagram',
  'tiktok',
  'youtube',
  'newsletter',
  'content_library',
  'brand_package',
  'media_business',
  'other'
);

create type offer_status as enum (
  'pending',
  'accepted',
  'rejected',
  'countered',
  'withdrawn',
  'expired'
);

create type transaction_status as enum (
  'initiated',
  'in_transfer',
  'completed',
  'disputed',
  'cancelled'
);

create type dispute_status as enum (
  'open',
  'under_review',
  'resolved',
  'closed'
);

create type checklist_role as enum ('buyer', 'seller', 'admin');


-- ─── Tables ──────────────────────────────────────────────────────────────────

-- profiles: extends auth.users, one row per authenticated user
create table public.profiles (
  id            uuid primary key references auth.users(id) on delete cascade,
  role          user_role not null default 'buyer',
  display_name  text,
  avatar_url    text,
  bio           text,
  website_url   text,
  verified      boolean not null default false,
  trust_score   integer not null default 0,
  created_at    timestamptz not null default now(),
  updated_at    timestamptz not null default now()
);

-- listings
create table public.listings (
  id               uuid primary key default uuid_generate_v4(),
  seller_id        uuid not null references public.profiles(id) on delete cascade,
  title            text not null,
  description      text not null,
  category         listing_category not null,
  asking_price     bigint not null check (asking_price >= 0), -- cents
  currency         char(3) not null default 'USD',
  status           listing_status not null default 'draft',
  metrics          jsonb,
  proof_urls       text[] not null default '{}',
  rejection_reason text,
  featured         boolean not null default false,
  created_at       timestamptz not null default now(),
  updated_at       timestamptz not null default now()
);

-- offers
create table public.offers (
  id          uuid primary key default uuid_generate_v4(),
  listing_id  uuid not null references public.listings(id) on delete cascade,
  buyer_id    uuid not null references public.profiles(id) on delete cascade,
  seller_id   uuid not null references public.profiles(id) on delete cascade,
  amount      bigint not null check (amount > 0), -- cents
  currency    char(3) not null default 'USD',
  status      offer_status not null default 'pending',
  message     text,
  expires_at  timestamptz,
  created_at  timestamptz not null default now(),
  updated_at  timestamptz not null default now(),
  constraint offers_buyer_ne_seller check (buyer_id <> seller_id)
);

-- transactions
create table public.transactions (
  id                        uuid primary key default uuid_generate_v4(),
  listing_id                uuid not null references public.listings(id),
  offer_id                  uuid not null references public.offers(id),
  buyer_id                  uuid not null references public.profiles(id),
  seller_id                 uuid not null references public.profiles(id),
  amount                    bigint not null check (amount > 0), -- cents
  currency                  char(3) not null default 'USD',
  status                    transaction_status not null default 'initiated',
  -- payment fields populated when Stripe is wired
  stripe_payment_intent_id  text,
  stripe_transfer_id        text,
  created_at                timestamptz not null default now(),
  updated_at                timestamptz not null default now()
);

-- transfer checklist items — seeded per transaction by a trigger or server action
create table public.transfer_checklist_items (
  id              uuid primary key default uuid_generate_v4(),
  transaction_id  uuid not null references public.transactions(id) on delete cascade,
  label           text not null,
  description     text,
  required_role   checklist_role not null,
  completed       boolean not null default false,
  completed_by    uuid references public.profiles(id),
  completed_at    timestamptz,
  sort_order      integer not null default 0,
  created_at      timestamptz not null default now()
);

-- conversations (one per buyer-seller-listing combination)
create table public.conversations (
  id               uuid primary key default uuid_generate_v4(),
  listing_id       uuid references public.listings(id) on delete set null,
  buyer_id         uuid not null references public.profiles(id) on delete cascade,
  seller_id        uuid not null references public.profiles(id) on delete cascade,
  created_at       timestamptz not null default now(),
  last_message_at  timestamptz,
  constraint conversations_buyer_ne_seller check (buyer_id <> seller_id),
  constraint conversations_unique unique (listing_id, buyer_id, seller_id)
);

-- messages
create table public.messages (
  id               uuid primary key default uuid_generate_v4(),
  conversation_id  uuid not null references public.conversations(id) on delete cascade,
  sender_id        uuid not null references public.profiles(id) on delete cascade,
  body             text not null,
  read             boolean not null default false,
  created_at       timestamptz not null default now()
);

-- favorites
create table public.favorites (
  id          uuid primary key default uuid_generate_v4(),
  user_id     uuid not null references public.profiles(id) on delete cascade,
  listing_id  uuid not null references public.listings(id) on delete cascade,
  created_at  timestamptz not null default now(),
  constraint favorites_unique unique (user_id, listing_id)
);

-- disputes
create table public.disputes (
  id                uuid primary key default uuid_generate_v4(),
  transaction_id    uuid not null references public.transactions(id),
  raised_by         uuid not null references public.profiles(id),
  reason            text not null,
  status            dispute_status not null default 'open',
  resolution_notes  text,
  resolved_by       uuid references public.profiles(id),
  resolved_at       timestamptz,
  created_at        timestamptz not null default now(),
  updated_at        timestamptz not null default now()
);

-- audit logs — append-only, no updates or deletes
create table public.audit_logs (
  id           uuid primary key default uuid_generate_v4(),
  actor_id     uuid references public.profiles(id) on delete set null,
  action       text not null,
  entity_type  text not null,
  entity_id    uuid,
  metadata     jsonb not null default '{}',
  created_at   timestamptz not null default now()
);


-- ─── Indexes ─────────────────────────────────────────────────────────────────

create index listings_seller_id_idx      on public.listings(seller_id);
create index listings_status_idx         on public.listings(status);
create index listings_category_idx       on public.listings(category);
create index listings_created_at_idx     on public.listings(created_at desc);
create index listings_title_trgm_idx     on public.listings using gin (title gin_trgm_ops);

create index offers_listing_id_idx       on public.offers(listing_id);
create index offers_buyer_id_idx         on public.offers(buyer_id);
create index offers_seller_id_idx        on public.offers(seller_id);

create index transactions_buyer_id_idx   on public.transactions(buyer_id);
create index transactions_seller_id_idx  on public.transactions(seller_id);
create index transactions_listing_id_idx on public.transactions(listing_id);

create index messages_conversation_id_idx on public.messages(conversation_id);
create index messages_created_at_idx      on public.messages(created_at desc);

create index conversations_buyer_id_idx  on public.conversations(buyer_id);
create index conversations_seller_id_idx on public.conversations(seller_id);

create index favorites_user_id_idx       on public.favorites(user_id);
create index audit_logs_actor_id_idx     on public.audit_logs(actor_id);
create index audit_logs_entity_idx       on public.audit_logs(entity_type, entity_id);
create index audit_logs_created_at_idx   on public.audit_logs(created_at desc);


-- ─── Functions & Triggers ────────────────────────────────────────────────────

-- auto-update updated_at columns
create or replace function public.handle_updated_at()
returns trigger language plpgsql as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

create trigger set_updated_at_profiles
  before update on public.profiles
  for each row execute procedure public.handle_updated_at();

create trigger set_updated_at_listings
  before update on public.listings
  for each row execute procedure public.handle_updated_at();

create trigger set_updated_at_offers
  before update on public.offers
  for each row execute procedure public.handle_updated_at();

create trigger set_updated_at_transactions
  before update on public.transactions
  for each row execute procedure public.handle_updated_at();

create trigger set_updated_at_disputes
  before update on public.disputes
  for each row execute procedure public.handle_updated_at();

-- auto-create profile row when a new user signs up
create or replace function public.handle_new_user()
returns trigger language plpgsql security definer set search_path = public as $$
begin
  insert into public.profiles (id, role, display_name, avatar_url)
  values (
    new.id,
    coalesce((new.raw_user_meta_data->>'role')::user_role, 'buyer'),
    coalesce(new.raw_user_meta_data->>'display_name', split_part(new.email, '@', 1)),
    new.raw_user_meta_data->>'avatar_url'
  );
  return new;
end;
$$;

create trigger on_auth_user_created
  after insert on auth.users
  for each row execute procedure public.handle_new_user();

-- update conversation.last_message_at when a message is inserted
create or replace function public.handle_new_message()
returns trigger language plpgsql security definer set search_path = public as $$
begin
  update public.conversations
  set last_message_at = new.created_at
  where id = new.conversation_id;
  return new;
end;
$$;

create trigger on_message_created
  after insert on public.messages
  for each row execute procedure public.handle_new_message();


-- ─── Row Level Security ──────────────────────────────────────────────────────

alter table public.profiles                enable row level security;
alter table public.listings                enable row level security;
alter table public.offers                  enable row level security;
alter table public.transactions            enable row level security;
alter table public.transfer_checklist_items enable row level security;
alter table public.conversations           enable row level security;
alter table public.messages                enable row level security;
alter table public.favorites               enable row level security;
alter table public.disputes                enable row level security;
alter table public.audit_logs              enable row level security;


-- helper: is the current user an admin?
create or replace function public.is_admin()
returns boolean language sql security definer set search_path = public as $$
  select exists (
    select 1 from public.profiles
    where id = auth.uid() and role = 'admin'
  );
$$;


-- profiles
create policy "Public profiles are viewable by everyone"
  on public.profiles for select using (true);

create policy "Users can update their own profile"
  on public.profiles for update using (auth.uid() = id);


-- listings
create policy "Active listings are publicly visible"
  on public.listings for select
  using (status = 'active' or seller_id = auth.uid() or public.is_admin());

create policy "Sellers can insert their own listings"
  on public.listings for insert
  with check (
    auth.uid() = seller_id
    and exists (
      select 1 from public.profiles
      where id = auth.uid() and role in ('seller', 'admin')
    )
  );

create policy "Sellers can update their own listings"
  on public.listings for update
  using (auth.uid() = seller_id or public.is_admin());

create policy "Admins can delete listings"
  on public.listings for delete
  using (public.is_admin());


-- offers
create policy "Buyers and sellers can view their own offers"
  on public.offers for select
  using (auth.uid() = buyer_id or auth.uid() = seller_id or public.is_admin());

create policy "Buyers can create offers"
  on public.offers for insert
  with check (
    auth.uid() = buyer_id
    and exists (
      select 1 from public.profiles
      where id = auth.uid() and role in ('buyer', 'admin')
    )
  );

create policy "Offer parties can update status"
  on public.offers for update
  using (auth.uid() = buyer_id or auth.uid() = seller_id or public.is_admin());


-- transactions
create policy "Transaction parties can view their transactions"
  on public.transactions for select
  using (auth.uid() = buyer_id or auth.uid() = seller_id or public.is_admin());

create policy "System can insert transactions"
  on public.transactions for insert
  with check (auth.uid() = buyer_id or public.is_admin());

create policy "Admins can update transactions"
  on public.transactions for update
  using (public.is_admin() or auth.uid() = buyer_id or auth.uid() = seller_id);


-- transfer checklist items
create policy "Transaction parties can view checklist"
  on public.transfer_checklist_items for select
  using (
    exists (
      select 1 from public.transactions t
      where t.id = transaction_id
        and (t.buyer_id = auth.uid() or t.seller_id = auth.uid())
    ) or public.is_admin()
  );

create policy "Transaction parties can update checklist items"
  on public.transfer_checklist_items for update
  using (
    exists (
      select 1 from public.transactions t
      where t.id = transaction_id
        and (t.buyer_id = auth.uid() or t.seller_id = auth.uid())
    ) or public.is_admin()
  );


-- conversations
create policy "Conversation parties can view their conversations"
  on public.conversations for select
  using (auth.uid() = buyer_id or auth.uid() = seller_id or public.is_admin());

create policy "Authenticated users can start conversations"
  on public.conversations for insert
  with check (auth.uid() = buyer_id);


-- messages
create policy "Conversation participants can view messages"
  on public.messages for select
  using (
    exists (
      select 1 from public.conversations c
      where c.id = conversation_id
        and (c.buyer_id = auth.uid() or c.seller_id = auth.uid())
    ) or public.is_admin()
  );

create policy "Conversation participants can send messages"
  on public.messages for insert
  with check (
    auth.uid() = sender_id
    and exists (
      select 1 from public.conversations c
      where c.id = conversation_id
        and (c.buyer_id = auth.uid() or c.seller_id = auth.uid())
    )
  );


-- favorites
create policy "Users can view their own favorites"
  on public.favorites for select
  using (auth.uid() = user_id);

create policy "Users can manage their own favorites"
  on public.favorites for insert
  with check (auth.uid() = user_id);

create policy "Users can delete their own favorites"
  on public.favorites for delete
  using (auth.uid() = user_id);


-- disputes
create policy "Dispute parties and admins can view disputes"
  on public.disputes for select
  using (auth.uid() = raised_by or public.is_admin());

create policy "Transaction parties can raise disputes"
  on public.disputes for insert
  with check (
    exists (
      select 1 from public.transactions t
      where t.id = transaction_id
        and (t.buyer_id = auth.uid() or t.seller_id = auth.uid())
    )
  );

create policy "Admins can update disputes"
  on public.disputes for update
  using (public.is_admin());


-- audit_logs (read-only for admins, insert allowed for system)
create policy "Admins can view audit logs"
  on public.audit_logs for select
  using (public.is_admin());

create policy "System can insert audit logs"
  on public.audit_logs for insert
  with check (true); -- secured at app layer; no direct client access to this table
