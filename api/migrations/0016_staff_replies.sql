-- +goose Up
alter table axiom_conversation_messages
    drop constraint if exists axiom_conversation_messages_role_check;
alter table axiom_conversation_messages
    add constraint axiom_conversation_messages_role_check
    check (role in ('user', 'assistant', 'staff'));
alter table axiom_conversation_messages
    add column if not exists author_name text not null default '';

-- +goose Down
alter table axiom_conversation_messages drop column if exists author_name;
alter table axiom_conversation_messages
    drop constraint if exists axiom_conversation_messages_role_check;
alter table axiom_conversation_messages
    add constraint axiom_conversation_messages_role_check
    check (role in ('user', 'assistant'));
