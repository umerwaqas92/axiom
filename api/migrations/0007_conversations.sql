-- +goose Up
create table if not exists axiom_conversations (
    id uuid primary key default gen_random_uuid(),
    agent_id uuid not null references axiom_agents(id) on delete cascade,
    channel text not null check (channel in ('playground','web')),
    status text not null default 'open' check (status in ('open','resolved','escalated')),
    title text not null default 'New conversation',
    created_at timestamptz not null default now(),
    updated_at timestamptz not null default now()
);
create index if not exists axiom_conversations_agent_updated_idx
    on axiom_conversations(agent_id, updated_at desc);

create table if not exists axiom_conversation_messages (
    id bigserial primary key,
    conversation_id uuid not null references axiom_conversations(id) on delete cascade,
    role text not null check (role in ('user','assistant')),
    content text not null,
    created_at timestamptz not null default now()
);
create index if not exists axiom_conversation_messages_order_idx
    on axiom_conversation_messages(conversation_id, id);

-- +goose Down
drop table if exists axiom_conversation_messages;
drop table if exists axiom_conversations;
