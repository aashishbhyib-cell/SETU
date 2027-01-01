create table fee_records (
    id uuid primary key default gen_random_uuid(),
      student_id uuid not null,
        centre_id uuid not null,
          title text not null check (length(trim(title)) > 0),
            amount numeric(10,2) not null check (amount > 0),
              due_date date not null,
                foreign key (student_id, centre_id) references students (id, centre_id)
                );
                create table payments (
                  id uuid primary key default gen_random_uuid(),
                    receipt_no bigint generated always as identity unique,
                      fee_id uuid not null references fee_records,
                        amount numeric(10,2) not null check (amount > 0),
                          method text not null check (method in ('cash','upi','bank')),
                            paid_on date not null default (now() at time zone 'Asia/Kolkata')::date,
                              recorded_by uuid
                              );
                              create index on fee_records (student_id);
                              create index on payments (fee_id);

                              -- lock the fee row so two payments cannot together exceed it
                              create function check_payment() returns trigger language plpgsql security definer set search_path = '' as $$
                              declare total numeric; paid numeric;
                              begin
                                select amount into total from public.fee_records where id = new.fee_id for update;
                                  select coalesce(sum(amount), 0) into paid from public.payments where fee_id = new.fee_id;
                                    if paid + new.amount > total then raise exception 'Payment baaki fees se zyada hai'; end if;
                                      new.recorded_by := auth.uid();
                                        return new;
                                        end $$;
                                        create trigger check_payment before insert on payments for each row execute function check_payment();
                                        create trigger audit_fees after insert or update or delete on fee_records for each row execute function audit_link();
                                        create trigger audit_payments after insert on payments for each row execute function audit_link();

                                        create function fee_student(f uuid) returns uuid language sql stable security definer set search_path = '' as
                                        $$ select student_id from public.fee_records where id = f $$;

                                        alter table fee_records enable row level security;
                                        alter table payments enable row level security;
                                        create policy read on fee_records for select using (is_admin_of(centre_id) or is_my_child(student_id));
                                        create policy add on fee_records for insert with check (is_admin_of(centre_id));
                                        create policy read on payments for select
                                          using (is_admin_of(student_centre(fee_student(fee_id))) or is_my_child(fee_student(fee_id)));
                                          create policy add on payments for insert with check (is_admin_of(student_centre(fee_student(fee_id))));
                                          
)