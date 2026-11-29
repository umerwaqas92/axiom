-- +goose Up
alter table axiom_agent_widgets
    add column if not exists avatar text not null default '',
    add column if not exists theme text not null default 'light',
    add column if not exists bubble_position text not null default 'right',
    add column if not exists auto_open int not null default 0,
    add column if not exists allowed_domains text not null default '';

-- +goose Down
alter table axiom_agent_widgets
    drop column if exists allowed_domains,
    drop column if exists auto_open,
    drop column if exists bubble_position,
    drop column if exists theme,
    drop column if exists avatar;
