create table homework (
    id uuid primary key default gen_random_uuid(),
      batch_id uuid not null references batches,
        title text not null check (length(trim(title)) > 0),
          due_date date not null
          );
          create table homework_done (
            homework_id uuid references homework on delete cascade,
              student_id uuid references students,
                primary key (homework_id, student_id)
                );
                create table timetable (
                  id uuid primary key default gen_random_uuid(),
                    batch_id uuid not null references batches,
                      weekday int not null check (weekday between 1 and 7),
                        start_time time not null,
                          subject text not null check (length(trim(subject)) > 0)
                          );
                          create index on homework (batch_id);
                          create index on timetable (batch_id);
                          create function homework_batch(h uuid) returns uuid language sql stable security definer set search_path = '' as
                          $$ select batch_id from public.homework where id = h $$;

                          alter table homework enable row level security;
                          alter table homework_done enable row level security;
                          alter table timetable enable row level security;
                          create policy read on homework for select using (can_run_batch(batch_id) or child_in_batch(batch_id));
                          create policy add on homework for insert with check (can_run_batch(batch_id));
                          create policy read on timetable for select using (can_run_batch(batch_id) or child_in_batch(batch_id));
                          create policy add on timetable for insert with check (can_run_batch(batch_id));
                          create policy remove on timetable for delete using (can_run_batch(batch_id));
                          create policy read on homework_done for select
                            using (is_my_child(student_id) or can_run_batch(homework_batch(homework_id)));
                            create policy add on homework_done for insert with check (
                              can_run_batch(homework_batch(homework_id)) and exists (select 1 from student_enrolments e
                                  where e.student_id = homework_done.student_id and e.batch_id = homework_batch(homework_id)));
                                  create policy remove on homework_done for delete using (can_run_batch(homework_batch(homework_id)));
                                  
)