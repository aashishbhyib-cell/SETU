create table tests (
    id uuid primary key default gen_random_uuid(),
      batch_id uuid not null references batches,
        subject text not null check (length(trim(subject)) > 0),
          test_date date not null,
            max_marks numeric(6,2) not null check (max_marks > 0)
            );
            create table test_results (
              test_id uuid references tests on delete cascade,
                student_id uuid references students,
                  marks numeric(6,2) not null check (marks >= 0),
                    primary key (test_id, student_id)
                    );
                    create index on tests (batch_id);

                    create function can_run_batch(b uuid) returns boolean language sql stable security definer set search_path = '' as
                    $$ select public.teaches_batch(b) or public.is_admin_of((select centre_id from public.batches where id = b)) $$;
                    create function test_batch(t uuid) returns uuid language sql stable security definer set search_path = '' as
                    $$ select batch_id from public.tests where id = t $$;

                    create function check_result() returns trigger language plpgsql security definer set search_path = '' as $$
                    begin
                      if not exists (select 1 from public.tests t join public.student_enrolments e on e.batch_id = t.batch_id
                          where t.id = new.test_id and e.student_id = new.student_id and new.marks <= t.max_marks)
                            then raise exception 'Marks zyada hain ya student is batch mein nahi hai'; end if;
                              return new;
                              end $$;
                              create trigger check_result before insert or update on test_results for each row execute function check_result();
                              create trigger audit_results after insert or update on test_results for each row execute function audit_link();

                              alter table tests enable row level security;
                              alter table test_results enable row level security;
                              create policy read on tests for select using (can_run_batch(batch_id) or child_in_batch(batch_id));
                              create policy add on tests for insert with check (can_run_batch(batch_id));
                              create policy read on test_results for select using (is_my_child(student_id) or can_run_batch(test_batch(test_id)));
                              create policy add on test_results for insert with check (can_run_batch(test_batch(test_id)));
                              create policy fix on test_results for update
                                using (can_run_batch(test_batch(test_id))) with check (can_run_batch(test_batch(test_id)));

                                -- parents get totals only, never another child's row
                                create function result_summary(s uuid)
                                returns table (test_id uuid, subject text, test_date date, max_marks numeric, marks numeric,
                                  rank bigint, batch_size bigint, average numeric, highest numeric)
                                  language sql stable security definer set search_path = '' as $$
                                    select q.test_id, q.subject, q.test_date, q.max_marks, q.marks, q.rank, q.batch_size, q.average, q.highest from (
                                        select t.id, t.subject, t.test_date, t.max_marks, r.marks,
                                              rank() over (partition by t.id order by r.marks desc), count(*) over (partition by t.id),
                                                    round(avg(r.marks) over (partition by t.id), 1), max(r.marks) over (partition by t.id), r.student_id
                                                        from public.tests t join public.test_results r on r.test_id = t.id
                                                            where public.is_my_child(s)
                                                                  and t.id in (select x.test_id from public.test_results x where x.student_id = s)
                                                                    ) q(test_id, subject, test_date, max_marks, marks, rank, batch_size, average, highest, sid)
                                                                      where q.sid = s order by q.test_date desc
                                                                      $$;
                                                                      
)