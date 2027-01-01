create table messages (
    id uuid primary key default gen_random_uuid(),
      student_id uuid not null references students,
        sender_id uuid not null,
          from_staff boolean not null,
            body text not null check (length(trim(body)) between 1 and 1000),
              created_at timestamptz not null default now()
              );
              create table notifications (
                id uuid primary key default gen_random_uuid(),
                  user_id uuid not null references users on delete cascade,
                    kind text not null,
                      data jsonb not null default '{}',
                        read boolean not null default false,
                          created_at timestamptz not null default now()
                          );
                          create index on messages (student_id, created_at);
                          create index on notifications (user_id, created_at);

                          create function can_talk(s uuid) returns boolean language sql stable security definer set search_path = '' as
                          $$ select public.is_my_child(s) or public.teaches_student(s) or public.is_admin_of(public.student_centre(s)) $$;

                          create function stamp_message() returns trigger language plpgsql security definer set search_path = '' as
                          $$ begin new.sender_id := auth.uid(); new.from_staff := not public.is_my_child(new.student_id); new.created_at := now(); return new; end $$;
                          create trigger stamp before insert on messages for each row execute function stamp_message();

                          create function notify_parents(s uuid, k text, d jsonb) returns void language sql security definer set search_path = '' as $$
                            insert into public.notifications (user_id, kind, data)
                              select p.user_id, k, d || jsonb_build_object('name', st.full_name)
                                from public.parent_students ps join public.parents p on p.id = ps.parent_id
                                  join public.students st on st.id = ps.student_id
                                    where ps.student_id = s and ps.verified_at is not null $$;
                                    revoke execute on function notify_parents from public, anon, authenticated;

                                    create function notify_event() returns trigger language plpgsql security definer set search_path = '' as $$
                                    begin
                                      if tg_table_name = 'attendance' then
                                          if new.status = 'absent' and (tg_op = 'INSERT' or old.status <> 'absent') then
                                                perform public.notify_parents(new.student_id, 'absent', jsonb_build_object('day', new.day)); end if;
                                                  elsif tg_table_name = 'payments' then
                                                      perform public.notify_parents(public.fee_student(new.fee_id), 'paid', jsonb_build_object('amount', new.amount));
                                                        elsif tg_table_name = 'test_results' then
                                                            perform public.notify_parents(new.student_id, 'result', '{}');
                                                              elsif tg_table_name = 'messages' then
                                                                  if new.from_staff then perform public.notify_parents(new.student_id, 'message', '{}'); end if;
                                                                    elsif tg_table_name = 'homework' then
                                                                        perform public.notify_parents(e.student_id, 'homework', jsonb_build_object('title', new.title))
                                                                            from public.student_enrolments e where e.batch_id = new.batch_id;
                                                                              end if;
                                                                                return new;
                                                                                end $$;
                                                                                create trigger n after insert or update on attendance for each row execute function notify_event();
                                                                                create trigger n after insert on payments for each row execute function notify_event();
                                                                                create trigger n after insert on test_results for each row execute function notify_event();
                                                                                create trigger n after insert on messages for each row execute function notify_event();
                                                                                create trigger n after insert on homework for each row execute function notify_event();

                                                                                alter table messages enable row level security;
                                                                                alter table notifications enable row level security;
                                                                                create policy read on messages for select using (can_talk(student_id));
                                                                                create policy send on messages for insert with check (can_talk(student_id));
                                                                                revoke insert, update, delete on notifications from anon, authenticated;
                                                                                grant update (read) on notifications to authenticated;
                                                                                create policy read on notifications for select using (user_id = auth.uid());
                                                                                create policy mark on notifications for update using (user_id = auth.uid()) with check (user_id = auth.uid());
                                                                                
)