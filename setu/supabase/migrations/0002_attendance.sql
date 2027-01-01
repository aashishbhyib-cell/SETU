create table attendance (
    student_id uuid not null,
      batch_id uuid not null,
        day date not null,
          status text not null check (status in ('present','absent')),
            marked_by uuid,
              primary key (student_id, batch_id, day),
                foreign key (student_id, batch_id) references student_enrolments (student_id, batch_id)
                );
                create index on attendance (batch_id, day);

                create function batch_centre(b uuid) returns uuid language sql stable security definer set search_path = '' as
                $$ select centre_id from public.batches where id = b $$;
                create function set_marker() returns trigger language plpgsql set search_path = '' as
                $$ begin new.marked_by := auth.uid(); return new; end $$;
                create trigger marker before insert or update on attendance for each row execute function set_marker();
                create trigger audit_attendance after insert or update on attendance for each row execute function audit_link();

                alter table attendance enable row level security;
                create policy read on attendance for select
                  using (is_my_child(student_id) or teaches_batch(batch_id) or is_admin_of(batch_centre(batch_id)));
                  create policy add on attendance for insert
                    with check (teaches_batch(batch_id) or is_admin_of(batch_centre(batch_id)));
                    create policy fix on attendance for update
                      using (teaches_batch(batch_id) or is_admin_of(batch_centre(batch_id)))
                        with check (teaches_batch(batch_id) or is_admin_of(batch_centre(batch_id)));
                        
)