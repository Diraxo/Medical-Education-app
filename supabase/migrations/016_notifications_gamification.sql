-- AppNotification, UserAchievement (src/types/entities.ts). Both strict
-- owner-only for reads. Rows are normally created by a service_role
-- trigger/edge function reacting to activity (achievement earned, course
-- update, streak reminder) rather than written directly by the client — the
-- one exception is a user marking their own notification read.

create table app_notifications (
  id          uuid primary key default gen_random_uuid(),
  user_id     uuid not null references auth.users(id),
  kind        notification_kind not null,
  title       text not null,
  body        text not null,
  is_read     boolean not null default false,
  created_at  timestamptz not null default now(),
  deep_link   text
);

create index app_notifications_user_id_idx on app_notifications(user_id);

create table user_achievements (
  id             uuid primary key default gen_random_uuid(),
  user_id        uuid not null references auth.users(id),
  achievement_id uuid not null references achievements(id),
  earned_at      timestamptz not null default now(),
  unique (user_id, achievement_id)
);

create index user_achievements_user_id_idx on user_achievements(user_id);

alter table app_notifications enable row level security;
alter table user_achievements enable row level security;

create policy app_notifications_select on app_notifications
  for select using (user_id = auth.uid() or is_admin());

create policy app_notifications_update on app_notifications
  for update using (user_id = auth.uid() or is_admin()) with check (user_id = auth.uid() or is_admin());

create policy app_notifications_admin_insert on app_notifications
  for insert with check (is_admin());

create policy user_achievements_select on user_achievements
  for select using (user_id = auth.uid() or is_admin());
