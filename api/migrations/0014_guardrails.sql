-- +goose Up
create table if not exists axiom_agent_guardrails (
    agent_id uuid primary key references axiom_agents(id) on delete cascade,
    rate_limit int not null default 0,
    rate_window int not null default 60,
    rate_message text not null default '',
    spam_enabled boolean not null default false,
    spam_rules text not null default '',
    blocked_words text not null default '',
    updated_at timestamptz not null default now()
);

-- +goose Down
drop table if exists axiom_agent_guardrails;
