create type app_role as enum ('parent','teacher','centre_admin','super_admin');

create table tuition_centres (
  id uuid primary key default gen_random_uuid(),
    name text not null check (length(trim(name)) > 0),
      status text not null default 'pending' check (status in ('pending','approved','suspended')),
        created_at timestamptz not null default now()
        );
        create table users (
          id uuid primary key references auth.users on delete cascade,
            role app_role not null default 'parent',
              centre_id uuid references tuition_centres,
                full_name text not null default '',
                  language text not null default 'hinglish' check (language in ('hi','en','hinglish')),
                    ui_mode text not null default 'standard' check (ui_mode in ('easy','standard','advanced'))
                    );
                    create table parents (
                      id uuid primary key default gen_random_uuid(),
                        user_id uuid not null unique references users on delete cascade
                        );
                        create table teachers (
                          id uuid primary key default gen_random_uuid(),
                            user_id uuid not null unique references users on delete cascade,
                              centre_id uuid not null references tuition_centres,
                                unique (id, centre_id)
                                );
                                create table students (
                                  id uuid primary key default gen_random_uuid(),
                                    centre_id uuid not null references tuition_centres,
                                      full_name text not null check (length(trim(full_name)) > 0),
                                        class_name text,
                                          unique (id, centre_id)
                                          );
                                          create table parent_students (
                                            parent_id uuid references parents on delete cascade,
                                              student_id uuid references students on delete cascade,
                                                verified_at timestamptz,
                                                  primary key (parent_id, student_id)
                                                  );
                                                  create table batches (
                                                    id uuid primary key default gen_random_uuid(),
                                                      centre_id uuid not null references tuition_centres,
                                                        name text not null,
                                                          teacher_id uuid,
                                                            unique (id, centre_id),
                                                              foreign key (teacher_id, centre_id) references teachers (id, centre_id)
                                                              );
                                                              create table student_enrolments (
                                                                student_id uuid,
                                                                  batch_id uuid,
                                                                    centre_id uuid not null,
                                                                      primary key (student_id, batch_id),
                                                                        foreign key (student_id, centre_id) references students (id, centre_id) on delete cascade,
                                                                          foreign key (batch_id, centre_id) references batches (id, centre_id) on delete cascade
                                                                          );
                                                                          create table audit_logs (
                                                                            id bigint generated always as identity primary key,
                                                                              actor uuid, action text not null, table_name text not null, row_data jsonb,
                                                                                created_at timestamptz not null default now()
                                                                                );
                                                                                create index on students (centre_id);
                                                                                create index on batches (centre_id);
                                                                                create index on batches (teacher_id);
                                                                                create index on student_enrolments (batch_id);
                                                                                create index on parent_students (student_id);

                                                                                -- helpers: security definer avoids recursive RLS
                                                                                create function my_role() returns app_role language sql stable security definer set search_path = '' as
                                                                                $$ select role from public.users where id = auth.uid() $$;
                                                                                -- null unless the centre is approved, so suspension cuts staff access
                                                                                create function my_centre() returns uuid language sql stable security definer set search_path = '' as
                                                                                $$ select c.id from public.users u join public.tuition_centres c on c.id = u.centre_id
                                                                                   where u.id = auth.uid() and c.status = 'approved' $$;
                                                                                   create function is_admin_of(c uuid) returns boolean language sql stable security definer set search_path = '' as
                                                                                   $$ select coalesce(public.my_role() = 'centre_admin' and public.my_centre() = c, false) $$;
                                                                                   create function is_my_child(s uuid) returns boolean language sql stable security definer set search_path = '' as
                                                                                   $$ select exists (select 1 from public.parent_students ps join public.parents p on p.id = ps.parent_id
                                                                                      where ps.student_id = s and p.user_id = auth.uid() and ps.verified_at is not null) $$;
                                                                                      create function teaches_batch(b uuid) returns boolean language sql stable security definer set search_path = '' as
                                                                                      $$ select exists (select 1 from public.batches x join public.teachers t on t.id = x.teacher_id
                                                                                         where x.id = b and t.user_id = auth.uid() and public.my_role() = 'teacher' and public.my_centre() = x.centre_id) $$;
                                                                                         create function teaches_student(s uuid) returns boolean language sql stable security definer set search_path = '' as
                                                                                         $$ select exists (select 1 from public.student_enrolments e where e.student_id = s and public.teaches_batch(e.batch_id)) $$;
                                                                                         create function child_in_batch(b uuid) returns boolean language sql stable security definer set search_path = '' as
                                                                                         $$ select exists (select 1 from public.student_enrolments e where e.batch_id = b and public.is_my_child(e.student_id)) $$;
                                                                                         create function student_centre(s uuid) returns uuid language sql stable security definer set search_path = '' as
                                                                                         $$ select centre_id from public.students where id = s $$;

                                                                                         create function handle_new_user() returns trigger language plpgsql security definer set search_path = '' as $$
                                                                                         begin
                                                                                           insert into public.users (id) values (new.id);
                                                                                             insert into public.parents (user_id) values (new.id);
                                                                                               return new;
                                                                                               end $$;
                                                                                               create trigger on_auth_user_created after insert on auth.users for each row execute function handle_new_user();

                                                                                               create function audit_link() returns trigger language plpgsql security definer set search_path = '' as $$
                                                                                               begin
                                                                                                 insert into public.audit_logs (actor, action, table_name, row_data)
                                                                                                   values (auth.uid(), tg_op, tg_table_name, to_jsonb(coalesce(new, old)));
                                                                                                     return coalesce(new, old);
                                                                                                     end $$;
                                                                                                     create trigger audit_parent_students after insert or update or delete on parent_students
                                                                                                       for each row execute function audit_link();

                                                                                                       alter table tuition_centres enable row level security;
                                                                                                       alter table users enable row level security;
                                                                                                       alter table parents enable row level security;
                                                                                                       alter table teachers enable row level security;
                                                                                                       alter table students enable row level security;
                                                                                                       alter table parent_students enable row level security;
                                                                                                       alter table batches enable row level security;
                                                                                                       alter table student_enrolments enable row level security;
                                                                                                       alter table audit_logs enable row level security;

                                                                                                       -- users may edit their preferences, never their role or centre
                                                                                                       revoke insert, update, delete on users from anon, authenticated;
                                                                                                       grant update (full_name, language, ui_mode) on users to authenticated;

                                                                                                       create policy read on users for select using (id = auth.uid() or is_admin_of(centre_id));
                                                                                                       create policy edit on users for update using (id = auth.uid()) with check (id = auth.uid());
                                                                                                       create policy read on parents for select using (user_id = auth.uid());
                                                                                                       create policy read on teachers for select using (user_id = auth.uid() or is_admin_of(centre_id));
                                                                                                       create policy read on tuition_centres for select using (
                                                                                                         my_role() = 'super_admin'
                                                                                                           or id = (select centre_id from users where users.id = auth.uid()));
                                                                                                           create policy manage on tuition_centres for update using (my_role() = 'super_admin');
                                                                                                           create policy admin on students for all using (is_admin_of(centre_id)) with check (is_admin_of(centre_id));
                                                                                                           create policy read on students for select using (is_my_child(id) or teaches_student(id));
                                                                                                           create policy admin on parent_students for all
                                                                                                             using (is_admin_of(student_centre(student_id))) with check (is_admin_of(student_centre(student_id)));
                                                                                                             create policy read on parent_students for select
                                                                                                               using (parent_id in (select id from parents where user_id = auth.uid()));
                                                                                                               create policy admin on batches for all using (is_admin_of(centre_id)) with check (is_admin_of(centre_id));
                                                                                                               create policy read on batches for select using (teaches_batch(id) or child_in_batch(id));
                                                                                                               create policy admin on student_enrolments for all using (is_admin_of(centre_id)) with check (is_admin_of(centre_id));
                                                                                                               create policy read on student_enrolments for select using (is_my_child(student_id) or teaches_batch(batch_id));
                                                                                                               create policy read on audit_logs for select using (my_role() = 'super_admin');
                                                                                                               