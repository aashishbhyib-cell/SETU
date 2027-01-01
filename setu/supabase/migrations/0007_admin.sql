create function user_by_phone(p text) returns uuid language sql stable security definer set search_path = '' as
$$ select id from auth.users where phone = '91' || p $$;
revoke execute on function user_by_phone from public, anon, authenticated;

create function add_teacher(p text) returns void language plpgsql security definer set search_path = '' as $$
declare c uuid := public.my_centre(); u uuid := public.user_by_phone(p);
begin
  if public.is_admin_of(c) is not true then raise exception 'Permission nahi hai'; end if;
  if u is null then raise exception 'Is number se koi account nahi hai'; end if;
  if not exists (select 1 from public.users where id = u and role = 'parent')
     or exists (select 1 from public.parent_students s join public.parents x on x.id = s.parent_id where x.user_id = u)
  then raise exception 'Ye account teacher nahi ban sakta'; end if;
  update public.users set role = 'teacher', centre_id = c where id = u;
  insert into public.teachers (user_id, centre_id) values (u, c);
end $$;

create function list_teachers() returns table (id uuid, phone text) language sql stable security definer set search_path = '' as
$$ select t.id, a.phone::text from public.teachers t join auth.users a on a.id = t.user_id where public.is_admin_of(t.centre_id) $$;

create function link_parent(s uuid, p text) returns void language plpgsql security definer set search_path = '' as $$
declare x uuid;
begin
  if public.is_admin_of(public.student_centre(s)) is not true then raise exception 'Permission nahi hai'; end if;
  select id into x from public.parents where user_id = public.user_by_phone(p);
  if x is null then raise exception 'Is number se koi account nahi hai'; end if;
  insert into public.parent_students values (x, s, now()) on conflict do nothing;
end $$;

create function create_centre(n text, p text) returns void language plpgsql security definer set search_path = '' as $$
declare u uuid := public.user_by_phone(p); c uuid;
begin
  if public.my_role() is distinct from 'super_admin' then raise exception 'Permission nahi hai'; end if;
  if not exists (select 1 from public.users where id = u and role = 'parent')
  then raise exception 'Admin ke liye naya account chahiye'; end if;
  insert into public.tuition_centres (name, status) values (n, 'approved') returning id into c;
  update public.users set role = 'centre_admin', centre_id = c where id = u;
end $$;

create table plans (name text primary key, price int not null check (price >= 0));
insert into plans values ('Starter', 199), ('Growth', 499), ('Professional', 999);
alter table plans enable row level security;
create policy read on plans for select to authenticated using (true);
create policy edit on plans for update using (my_role() = 'super_admin');
