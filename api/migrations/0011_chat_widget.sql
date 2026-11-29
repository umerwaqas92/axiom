-- +goose Up
alter table axiom_conversation_messages
    add column if not exists message_id uuid not null default gen_random_uuid(),
    add column if not exists sources jsonb not null default '[]'::jsonb,
    add column if not exists feedback text not null default '';
create unique index if not exists axiom_conversation_messages_message_id_idx
    on axiom_conversation_messages(message_id);

alter table axiom_conversations
    add column if not exists visitor_name text not null default '',
    add column if not exists visitor_email text not null default '';

create table if not exists axiom_agent_widgets (
    agent_id uuid primary key references axiom_agents(id) on delete cascade,
    title text not null default '',
    welcome_message text not null default '',
    accent_color text not null default '#2F5BFF',
    suggestions jsonb not null default '[]'::jsonb,
    lead_capture boolean not null default false,
    updated_at timestamptz not null default now()
);

-- +goose Down
drop table if exists axiom_agent_widgets;
alter table axiom_conversations drop column if exists visitor_name, drop column if exists visitor_email;
drop index if exists axiom_conversation_messages_message_id_idx;
alter table axiom_conversation_messages drop column if exists feedback, drop column if exists sources, drop column if exists message_id;
