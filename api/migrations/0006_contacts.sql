-- +goose Up
create table if not exists axiom_contacts (
    id uuid primary key default gen_random_uuid(),
    agent_id uuid not null references axiom_agents(id) on delete cascade,
    name text not null,
    email text not null default '',
    external_id text,
    phone text not null default '',
    plan text not null default '',
    created_at timestamptz not null default now(),
    updated_at timestamptz not null default now()
);
create unique index if not exists axiom_contacts_external_uidx
    on axiom_contacts(agent_id, external_id) where external_id is not null;
create index if not exists axiom_contacts_agent_created_idx
    on axiom_contacts(agent_id, created_at desc);

-- +goose Down
drop table if exists axiom_contacts;
