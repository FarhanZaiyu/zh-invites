-- ZH Invites tables (all prefixed inv_), kept apart from ZH SURPRISE tables
create table if not exists public.inv_admins (user_id uuid primary key references auth.users on delete cascade, email text);
create or replace function public.inv_is_admin() returns boolean language sql stable security definer set search_path=public as
$$ select exists(select 1 from inv_admins where user_id = auth.uid()) $$;

create table if not exists public.inv_invites (
  id text primary key default lower(substr(md5(random()::text||clock_timestamp()::text),1,8)),
  owner uuid not null default auth.uid() references auth.users on delete cascade,
  data jsonb not null default '{}'::jsonb,
  plan text not null default 'basic' check (plan in ('basic','premium')),
  status text not null default 'draft' check (status in ('draft','pending','paid')),
  views int not null default 0,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
alter table public.inv_invites enable row level security;
create policy inv_inv_own_sel on public.inv_invites for select using (owner = auth.uid() or inv_is_admin());
create policy inv_inv_own_ins on public.inv_invites for insert with check (owner = auth.uid() and status = 'draft');
create policy inv_inv_own_upd on public.inv_invites for update using (owner = auth.uid() or inv_is_admin());
create policy inv_inv_own_del on public.inv_invites for delete using (owner = auth.uid() or inv_is_admin());

-- owners cannot mark their own invite paid; only admins or the payment function can
create or replace function public.inv_guard() returns trigger language plpgsql security definer set search_path=public as $$
begin
  if new.status is distinct from old.status or new.plan is distinct from old.plan then
    if not inv_is_admin() and current_setting('inv.trusted', true) is distinct from 'on' then
      if not (old.status='draft' and new.status='pending' and new.plan=old.plan) then
        raise exception 'status change not allowed';
      end if;
    end if;
  end if;
  new.updated_at := now();
  return new;
end $$;
drop trigger if exists inv_guard_t on public.inv_invites;
create trigger inv_guard_t before update on public.inv_invites for each row execute function inv_guard();

-- public read of a single invite for guests
create or replace function public.inv_get(p_id text) returns jsonb language sql security definer set search_path=public as
$$ update inv_invites set views = views + 1 where id = p_id
   returning jsonb_build_object('id',id,'data',data,'paid',status='paid','plan',plan) $$;
grant execute on function public.inv_get(text) to anon, authenticated;

create table if not exists public.inv_rsvps (
  id bigint generated always as identity primary key,
  invite_id text not null references public.inv_invites on delete cascade,
  name text not null check (char_length(name) between 1 and 80),
  attending boolean not null,
  guests int not null default 1 check (guests between 0 and 20),
  message text check (char_length(message) <= 300),
  created_at timestamptz not null default now()
);
alter table public.inv_rsvps enable row level security;
create or replace function public.inv_is_paid(p_id text) returns boolean language sql stable security definer set search_path=public as
$$ select exists(select 1 from inv_invites where id = p_id and status = 'paid') $$;
grant execute on function public.inv_is_paid(text) to anon, authenticated;
create policy inv_rsvp_ins on public.inv_rsvps for insert to anon, authenticated with check (inv_is_paid(invite_id));
create policy inv_rsvp_sel on public.inv_rsvps for select using (
  exists(select 1 from inv_invites i where i.id = invite_id and i.owner = auth.uid()) or inv_is_admin());

create table if not exists public.inv_orders (
  id bigint generated always as identity primary key,
  invite_id text not null references public.inv_invites on delete cascade,
  owner uuid not null default auth.uid() references auth.users on delete cascade,
  plan text not null check (plan in ('basic','premium')),
  method text not null check (method in ('bank','paypal')),
  amount numeric not null,
  currency text not null,
  slip_path text,
  paypal_order text,
  contact text,
  status text not null default 'pending' check (status in ('pending','approved','rejected')),
  created_at timestamptz not null default now()
);
alter table public.inv_orders enable row level security;
create policy inv_ord_ins on public.inv_orders for insert with check (owner = auth.uid() and status = 'pending' and method = 'bank');
create policy inv_ord_sel on public.inv_orders for select using (owner = auth.uid() or inv_is_admin());
create policy inv_ord_upd on public.inv_orders for update using (inv_is_admin());

-- admin approves an order -> invite becomes paid
create or replace function public.inv_approve(p_order bigint, p_ok boolean) returns void language plpgsql security definer set search_path=public as $$
declare o inv_orders;
begin
  if not inv_is_admin() then raise exception 'admins only'; end if;
  update inv_orders set status = case when p_ok then 'approved' else 'rejected' end where id = p_order returning * into o;
  perform set_config('inv.trusted','on',true);
  if p_ok then update inv_invites set status='paid', plan=o.plan where id=o.invite_id;
  else update inv_invites set status='draft' where id=o.invite_id and status='pending'; end if;
end $$;
grant execute on function public.inv_approve(bigint, boolean) to authenticated;

-- storage: guest-visible photos, private payment slips
insert into storage.buckets (id, name, public) values ('inv-media','inv-media', true) on conflict (id) do nothing;
insert into storage.buckets (id, name, public) values ('inv-slips','inv-slips', false) on conflict (id) do nothing;
create policy inv_media_ins on storage.objects for insert to authenticated with check (bucket_id='inv-media' and (storage.foldername(name))[1] = auth.uid()::text);
create policy inv_media_del on storage.objects for delete to authenticated using (bucket_id='inv-media' and (storage.foldername(name))[1] = auth.uid()::text);
create policy inv_slip_ins on storage.objects for insert to authenticated with check (bucket_id='inv-slips' and (storage.foldername(name))[1] = auth.uid()::text);
create policy inv_slip_sel on storage.objects for select to authenticated using (bucket_id='inv-slips' and ((storage.foldername(name))[1] = auth.uid()::text or inv_is_admin()));

-- 2026-12-24 security: prices of customer-made bank orders are set by the server (trigger inv_order_guard_t),
-- and inv_get leaves out address, map link and photos until the invite is paid.
create or replace function public.inv_order_guard() returns trigger language plpgsql security definer set search_path to 'public' as $$
begin
  if auth.uid() is null or coalesce(inv_is_admin(), false) then return new; end if;
  if not exists (select 1 from inv_invites i where i.id = new.invite_id and i.owner = auth.uid()) then
    raise exception 'This invitation belongs to another account';
  end if;
  if new.slip_path is not null and split_part(new.slip_path, '/', 1) <> auth.uid()::text then
    raise exception 'Invalid slip';
  end if;
  new.owner := auth.uid(); new.method := 'bank'; new.currency := 'LKR';
  new.amount := case new.plan when 'premium' then 699 else 299 end;
  new.status := 'pending'; new.paypal_order := null; new.created_at := now();
  return new;
end $$;
revoke all on function public.inv_order_guard() from public, anon, authenticated;
drop trigger if exists inv_order_guard_t on public.inv_orders;
create trigger inv_order_guard_t before insert on public.inv_orders for each row execute function public.inv_order_guard();
create or replace function public.inv_get(p_id text) returns jsonb language sql security definer set search_path to 'public' as $$
  update inv_invites set views = views + 1 where id = p_id
  returning jsonb_build_object('id', id,
    'data', case when status = 'paid' then data else data - 'address' - 'map' - 'photos' end,
    'paid', status = 'paid', 'plan', plan) $$;
