-- +goose Up
create extension if not exists pgcrypto;

-- All objects are prefixed because this database is shared with another
-- application. Never create an unprefixed table here.

create table if not exists axiom_users (
    id                uuid primary key default gen_random_uuid(),
    email             text not null,
    password_hash     text not null,
    name              text not null default '',
    totp_secret       text,
    totp_enabled      boolean not null default false,
    email_verified_at timestamptz,
    created_at        timestamptz not null default now()
);
create unique index if not exists axiom_users_email_uidx on axiom_users (lower(email));

create table if not exists axiom_workspaces (
    id         uuid primary key default gen_random_uuid(),
    name       text not null,
    slug       text not null unique,
    plan       text not null default 'free',
    created_at timestamptz not null default now()
);

create table if not exists axiom_members (
    workspace_id uuid not null references axiom_workspaces(id) on delete cascade,
    user_id      uuid not null references axiom_users(id) on delete cascade,
    role         text not null check (role in ('owner', 'member', 'support', 'viewer')),
    created_at   timestamptz not null default now(),
    primary key (workspace_id, user_id)
);

create table if not exists axiom_sessions (
    id           uuid primary key default gen_random_uuid(),
    user_id      uuid not null references axiom_users(id) on delete cascade,
    token_hash   bytea not null unique,
    ip           text,
    user_agent   text,
    created_at   timestamptz not null default now(),
    last_seen_at timestamptz not null default now(),
    expires_at   timestamptz not null,
    revoked_at   timestamptz
);
create index if not exists axiom_sessions_user_idx on axiom_sessions (user_id);

create table if not exists axiom_invites (
    id           uuid primary key default gen_random_uuid(),
    workspace_id uuid not null references axiom_workspaces(id) on delete cascade,
    email        text not null,
    role         text not null check (role in ('owner', 'member', 'support', 'viewer')),
    token_hash   bytea not null unique,
    invited_by   uuid references axiom_users(id) on delete set null,
    expires_at   timestamptz not null,
    accepted_at  timestamptz,
    created_at   timestamptz not null default now()
);

create table if not exists axiom_api_keys (
    id           uuid primary key default gen_random_uuid(),
    workspace_id uuid not null references axiom_workspaces(id) on delete cascade,
    name         text not null,
    prefix       text not null,
    token_hash   bytea not null unique,
    scopes       text[] not null default '{}',
    last_used_at timestamptz,
    revoked_at   timestamptz,
    created_at   timestamptz not null default now()
);

create table if not exists axiom_agents (
    id           uuid primary key default gen_random_uuid(),
    workspace_id uuid not null references axiom_workspaces(id) on delete cascade,
    name         text not null,
    role         text not null default 'Customer support',
    status       text not null default 'draft' check (status in ('live', 'draft')),
    created_at   timestamptz not null default now()
);
create index if not exists axiom_agents_workspace_idx on axiom_agents (workspace_id);

create table if not exists axiom_credit_ledger (
    id              bigserial primary key,
    workspace_id    uuid not null references axiom_workspaces(id) on delete cascade,
    agent_id        uuid references axiom_agents(id) on delete set null,
    conversation_id uuid,
    kind            text not null,
    amount          integer not null,
    model           text,
    tokens          integer,
    cost_usd        numeric(12, 6),
    created_at      timestamptz not null default now()
);
create index if not exists axiom_credit_ledger_ws_idx on axiom_credit_ledger (workspace_id, created_at desc);

create table if not exists axiom_audit_logs (
    id           bigserial primary key,
    workspace_id uuid references axiom_workspaces(id) on delete cascade,
    actor_id     uuid references axiom_users(id) on delete set null,
    action       text not null,
    target       text,
    meta         jsonb not null default '{}',
    created_at   timestamptz not null default now()
);
create index if not exists axiom_audit_logs_ws_idx on axiom_audit_logs (workspace_id, created_at desc);

-- +goose Down
drop table if exists axiom_audit_logs;
drop table if exists axiom_credit_ledger;
drop table if exists axiom_agents;
drop table if exists axiom_api_keys;
drop table if exists axiom_invites;
drop table if exists axiom_sessions;
drop table if exists axiom_members;
drop table if exists axiom_workspaces;
drop table if exists axiom_users;
