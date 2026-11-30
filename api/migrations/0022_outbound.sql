-- +goose Up
create table if not exists axiom_outbound_campaigns (
    id uuid primary key default gen_random_uuid(),
    agent_id uuid not null references axiom_agents(id) on delete cascade,
    name text not null,
    channel text not null default 'email' check (channel in ('email','sms')),
    subject text not null default '',
    body text not null default '',
    audience text not null default 'with_email' check (audience in ('all','with_email')),
    status text not null default 'draft' check (status in ('draft','scheduled','sending','sent','paused')),
    scheduled_at timestamptz,
    created_at timestamptz not null default now(),
    updated_at timestamptz not null default now()
);
create index if not exists axiom_outbound_campaigns_agent_idx
    on axiom_outbound_campaigns(agent_id, created_at desc);
create index if not exists axiom_outbound_campaigns_due_idx
    on axiom_outbound_campaigns(scheduled_at) where status = 'scheduled';

create table if not exists axiom_outbound_deliveries (
    id bigserial primary key,
    campaign_id uuid not null references axiom_outbound_campaigns(id) on delete cascade,
    agent_id uuid not null references axiom_agents(id) on delete cascade,
    contact_id uuid references axiom_contacts(id) on delete set null,
    name text not null default '',
    email text not null default '',
    status text not null default 'pending' check (status in ('pending','sent','failed','skipped')),
    error text not null default '',
    sent_at timestamptz,
    created_at timestamptz not null default now(),
    unique (campaign_id, contact_id)
);
create index if not exists axiom_outbound_deliveries_campaign_idx
    on axiom_outbound_deliveries(campaign_id, created_at desc);

-- +goose Down
drop table if exists axiom_outbound_deliveries;
drop table if exists axiom_outbound_campaigns;
