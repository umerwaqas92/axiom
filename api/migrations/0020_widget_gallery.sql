-- +goose Up
create table if not exists axiom_chat_widgets (
    id uuid primary key default gen_random_uuid(),
    agent_id uuid not null references axiom_agents(id) on delete cascade,
    name text not null,
    kind text not null default 'card' check (kind in ('card','form')),
    title text not null default '',
    body text not null default '',
    button_label text not null default '',
    url text not null default '',
    fields jsonb not null default '[]'::jsonb,
    enabled boolean not null default true,
    created_at timestamptz not null default now(),
    updated_at timestamptz not null default now()
);
create index if not exists axiom_chat_widgets_agent_idx
    on axiom_chat_widgets(agent_id, created_at desc);

create table if not exists axiom_chat_widget_submissions (
    id bigserial primary key,
    widget_id uuid not null references axiom_chat_widgets(id) on delete cascade,
    agent_id uuid not null references axiom_agents(id) on delete cascade,
    conversation_id uuid,
    values jsonb not null default '{}'::jsonb,
    created_at timestamptz not null default now()
);
create index if not exists axiom_chat_widget_submissions_widget_idx
    on axiom_chat_widget_submissions(widget_id, created_at desc);

alter table axiom_agent_actions
    add column if not exists widget_id uuid references axiom_chat_widgets(id) on delete set null;
alter table axiom_agent_actions
    drop constraint if exists axiom_agent_actions_kind_check;
alter table axiom_agent_actions
    add constraint axiom_agent_actions_kind_check
    check (kind in ('webhook','collect_lead','widget'));

-- +goose Down
alter table axiom_agent_actions drop constraint if exists axiom_agent_actions_kind_check;
alter table axiom_agent_actions
    add constraint axiom_agent_actions_kind_check
    check (kind in ('webhook','collect_lead'));
alter table axiom_agent_actions drop column if exists widget_id;
drop table if exists axiom_chat_widget_submissions;
drop table if exists axiom_chat_widgets;
