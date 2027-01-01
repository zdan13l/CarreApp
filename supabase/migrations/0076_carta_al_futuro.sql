-- CarreApp · migración 0076: la carta a tu yo del futuro. Quien tiene pasaporte escribe una carta que queda sellada hasta que empiece la
-- siguiente inducción. Nadie la puede leer antes desde la app: ni quien la escribió, ni el coordi (la tabla no tiene ninguna política).
-- Se usa solo por my_future_letters() y write_future_letter(). Ejecutar completo en Supabase > SQL Editor.

create table public.future_letters (
  passport_id uuid not null references public.passports (id) on delete cascade,
  opens_in    text not null check (opens_in ~ '^[0-9]{4}$'), -- the code of the induction that opens it
  message     text not null check (length(trim(message)) between 1 and 3000),
  written_at  timestamptz not null default now(),
  opened_at   timestamptz, -- once its induction starts it stays open, whatever happens to the carrera later
  primary key (passport_id, opens_in)
);
alter table public.future_letters enable row level security;
revoke all on public.future_letters from public, anon, authenticated;

-- a letter written today opens in the induction after the last one that has started (before any has, after the first one)
create or replace function public.next_letter_code() returns text
language plpgsql stable security definer set search_path = public as $$
declare base text; yy int; half int;
begin
  select max(code) into base from public.events where code ~ '^[0-9]{4}$' and not is_test and phase in ('started', 'finished', 'archived');
  if base is null then
    select min(code) into base from public.events where code ~ '^[0-9]{4}$' and not is_test;
  end if;
  base := coalesce(base, '2710');
  yy := substr(base, 1, 2)::int;
  half := substr(base, 3, 2)::int;
  if half < 30 then return lpad(yy::text, 2, '0') || '30'; end if;
  return lpad(((yy + 1) % 100)::text, 2, '0') || '10';
end;
$$;
revoke all on function public.next_letter_code() from public, anon, authenticated;

-- the letters of whoever asks: the words of one only once it is open
create or replace function public.my_future_letters() returns jsonb
language plpgsql volatile security definer set search_path = public as $$
begin
  if not public.passport_active(auth.uid()) then return null; end if;
  update public.future_letters f set opened_at = now()
   where f.passport_id = auth.uid() and f.opened_at is null
     and exists (select 1 from public.events e where e.code ~ '^[0-9]{4}$' and not e.is_test and e.phase in ('started', 'finished', 'archived') and e.code >= f.opens_in);
  return jsonb_build_object(
    'next', public.next_letter_code(),
    'letters', coalesce((
      select jsonb_agg(jsonb_build_object('opens_in', f.opens_in, 'written_at', f.written_at, 'opened', f.opened_at is not null,
        'message', case when f.opened_at is not null then f.message end) order by f.opens_in)
      from public.future_letters f where f.passport_id = auth.uid()), '[]'::jsonb));
end;
$$;
revoke all on function public.my_future_letters() from public, anon;
grant execute on function public.my_future_letters() to authenticated;

-- writes (or writes over) the letter that is still sealed
create or replace function public.write_future_letter(p_message text) returns text
language plpgsql security definer set search_path = public as $$
declare code text;
begin
  if not public.passport_active(auth.uid()) then raise exception 'Solo quien tiene pasaporte puede escribir esta carta.'; end if;
  code := public.next_letter_code();
  insert into public.future_letters as f (passport_id, opens_in, message) values (auth.uid(), code, trim(p_message))
  on conflict (passport_id, opens_in) do update set message = excluded.message, written_at = now() where f.opened_at is null;
  return code;
end;
$$;
revoke all on function public.write_future_letter(text) from public, anon;
grant execute on function public.write_future_letter(text) to authenticated;
