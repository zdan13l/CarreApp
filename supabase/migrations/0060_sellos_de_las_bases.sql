-- CarreApp · migración 0060: los sellos de las bases son un juego de 15 por carrera, y el coordi elige cuál usa cada base.
--  * El juego de sellos de una carrera: si su temática es Mitologías, los 15 que trae la app; si no, los que se suben para ella (custom_seals).
--    Nunca más de 15: con 15 ya no se sube otro (custom_seals_cap). Antes (0034) cada sello subido daba lugar a una base más y no había tope.
--  * bases.seal_key: el sello que imprime cada base (la clave de uno de los 15 de la app o el id de un sello subido), distinto en cada base de la
--    carrera. Antes se repartía solo, por la posición de la base, y no se podía elegir. Una base nueva toma el primer sello libre; un sello que se
--    sube va a la primera base que no tiene; set_base_seal() lo cambia (si otra base lo tenía, intercambian). Sin sello, la base imprime uno
--    genérico con su nombre: ya no hay un tope de bases por sellos (se quita bases_seal_limit).
--  * Un sello que usa una base no se borra (primero se le elige otro a esa base).
--  * Editar uno de los 15 de la app para una carrera (forma, color, imagen) es un event_seals de tipo 'seal' (ref = la clave del sello). Lo que
--    estaba editado por base (tipo 'base') pasa al sello que usa esa base; en una carrera de otra temática, un sello editado con su imagen pasa a
--    ser un sello subido de esa carrera (así la carrera de prueba conserva sus cuatro dibujos).
--  * Lo que ya había no cambia a la vista: cada base queda con el sello que ya mostraba.
-- Ejecutar completo en Supabase > SQL Editor.

-- ============================================================ the 15 of the app and the pool of a carrera
create or replace function public.app_seal_keys() returns text[]
language sql immutable as $$
  select array['horus', 'mjolnir', 'zeus', 'jaguar', 'dragon', 'anubis', 'loki', 'pegaso', 'aguila', 'wukong', 'khepri', 'cuervos', 'poseidon', 'mictlan', 'tigre'];
$$;

-- a carrera of Mitologías (or one whose theme is not known) uses the 15 of the app, like usesMythology() in the client
create or replace function public.event_uses_app_seals(p_event uuid) returns boolean
language sql stable security definer set search_path = public as $$
  select coalesce((select coalesce(th.template_of, '') = 'mitologias' from public.events e join public.themes th on th.term_id = e.term_id where e.id = p_event limit 1), true);
$$;
revoke all on function public.event_uses_app_seals(uuid) from public, anon;
grant execute on function public.event_uses_app_seals(uuid) to authenticated;

-- the seals a carrera can give its bases, in the order a new base takes them
create or replace function public.event_seal_pool(p_event uuid) returns table (seal_key text, ord int)
language sql stable security definer set search_path = public as $$
  select a.k, a.i::int from unnest(case when public.event_uses_app_seals(p_event) then public.app_seal_keys() else array[]::text[] end) with ordinality as a(k, i)
  union all
  select c.id::text, (100 + row_number() over (order by c.created_at, c.id))::int from public.custom_seals c where c.event_id = p_event;
$$;
revoke all on function public.event_seal_pool(uuid) from public, anon;
grant execute on function public.event_seal_pool(uuid) to authenticated;

-- ============================================================ the seal of each base
alter table public.bases add column if not exists seal_key text;
create unique index if not exists bases_seal_unique on public.bases (event_id, seal_key) where seal_key is not null;

-- the bases that already exist keep the seal they showed: the i-th base by id took the i-th seal of the 15 of the app plus the uploaded ones
-- (a carrera of another theme only gets the uploaded ones; its edited seals become uploaded ones just below)
with ranked as (
  select b.id, b.event_id, row_number() over (partition by b.event_id order by b.id::text) as n
    from public.bases b
   where not exists (select 1 from public.bases x where x.event_id = b.event_id and x.seal_key is not null) -- only carreras dealt for the first time
), pool as (
  select e.id as event_id, x.k, row_number() over (partition by e.id order by x.o) as n
    from public.events e
    cross join lateral (
      select a.k, a.i::int as o from unnest(public.app_seal_keys()) with ordinality as a(k, i) where public.event_uses_app_seals(e.id)
      union all
      select c.id::text, (100 + row_number() over (order by c.created_at, c.id))::int from public.custom_seals c where c.event_id = e.id
    ) x
)
update public.bases b set seal_key = p.k
  from ranked r join pool p on p.event_id = r.event_id and p.n = r.n
 where b.id = r.id;

-- what was edited per base: for the 15 of the app it becomes the edit of that seal in the carrera…
alter table public.event_seals drop constraint if exists event_seals_kind_check;
alter table public.event_seals add constraint event_seals_kind_check check (kind in ('theme', 'subtheme', 'committee', 'coordinator', 'base', 'seal'));
create unique index if not exists event_seals_one_per_seal on public.event_seals (event_id, ref) where kind = 'seal';

-- the edit of one of the 15 of the app: only in a carrera that uses them
create or replace function public.event_seals_valid_ref() returns trigger
language plpgsql security definer set search_path = public as $$
declare term uuid; ok boolean := false; what text;
begin
  select term_id into term from public.events where id = new.event_id;
  if new.kind = 'theme' then
    what := 'la temática de esa carrera'; ok := term is not null and exists (select 1 from public.themes t where t.key = new.ref and t.term_id = term);
  elsif new.kind = 'subtheme' then
    what := 'una subtemática de la temática de esa carrera'; ok := term is not null and exists (select 1 from public.theme_cultures c join public.themes t on t.key = c.theme_key where c.key = new.ref and t.term_id = term);
  elsif new.kind = 'base' then
    what := 'una base de esa carrera'; ok := exists (select 1 from public.bases b where b.id::text = new.ref and b.event_id = new.event_id);
  elsif new.kind = 'seal' then
    what := 'uno de los 15 sellos de la app, en una carrera de Mitologías'; ok := new.ref = any (public.app_seal_keys()) and public.event_uses_app_seals(new.event_id);
  elsif new.kind = 'committee' then
    what := 'un comité que participa en esa carrera'; ok := exists (select 1 from public.event_committees c where c.event_id = new.event_id and c.committee_key = new.ref);
  elsif new.kind = 'coordinator' then
    what := 'el coordi de esa carrera'; ok := exists (select 1 from public.events e where e.id = new.event_id and e.coordinator_id::text = new.ref);
  end if;
  if not ok then
    raise exception 'Ese sello no corresponde a esa carrera: solo puede ser de %.', what;
  end if;
  return new;
end;
$$;
revoke all on function public.event_seals_valid_ref() from public, anon, authenticated;

insert into public.event_seals (event_id, kind, ref, shape, color, image_path)
  select distinct on (s.event_id, b.seal_key) s.event_id, 'seal', b.seal_key, s.shape, s.color, s.image_path
    from public.event_seals s join public.bases b on b.id::text = s.ref and b.event_id = s.event_id
   where s.kind = 'base' and b.seal_key = any (public.app_seal_keys())
     and not exists (select 1 from public.event_seals x where x.event_id = s.event_id and x.kind = 'seal' and x.ref = b.seal_key);
-- …for an uploaded seal its colour (and picture) go to that seal…
update public.custom_seals c set color = lower(s.color), path = coalesce(s.image_path, c.path)
  from public.event_seals s join public.bases b on b.id::text = s.ref and b.event_id = s.event_id
 where s.kind = 'base' and b.seal_key = c.id::text;
-- …and in a carrera of another theme, a base with an edited picture and no seal gets that picture as a seal uploaded for the carrera
do $$
declare r record; sid uuid;
begin
  for r in
    select s.event_id, s.color, s.image_path, b.id as base_id, b.name
      from public.event_seals s join public.bases b on b.id::text = s.ref and b.event_id = s.event_id
     where s.kind = 'base' and b.seal_key is null and s.image_path is not null
     order by b.sort_order, b.name
  loop
    if (select count(*) from public.event_seal_pool(r.event_id)) < 15 then
      insert into public.custom_seals (name, culture, color, path, event_id)
        values (left(r.name, 40), 'otra', lower(r.color), r.image_path, r.event_id) returning id into sid;
      update public.bases set seal_key = sid::text where id = r.base_id;
    end if;
  end loop;
end $$;
delete from public.event_seals where kind = 'base';

-- ============================================================ the rules
-- a base takes the first free seal when it is created; the seal it is given must be one of its carrera, and only the coordi changes it
-- (it runs as the caller: an inductor who updates their base through the app is «authenticated», the SQL Editor and the server are not)
create or replace function public.bases_seal() returns trigger
language plpgsql set search_path = public as $$
begin
  if tg_op = 'UPDATE' and new.seal_key is distinct from old.seal_key and current_user in ('authenticated', 'anon') and not public.is_admin() then
    raise exception 'Solo el coordi elige el sello de una base.';
  end if;
  if new.seal_key is null then
    if tg_op = 'INSERT' then
      select p.seal_key into new.seal_key from public.event_seal_pool(new.event_id) p
       where not exists (select 1 from public.bases b where b.event_id = new.event_id and b.seal_key = p.seal_key)
       order by p.ord limit 1;
    end if;
  elsif not exists (select 1 from public.event_seal_pool(new.event_id) p where p.seal_key = new.seal_key) then
    raise exception 'Ese sello no es de esta carrera: elige uno de los sellos de sus bases (se cargan en Sellos → Bases).';
  elsif exists (select 1 from public.bases b where b.event_id = new.event_id and b.seal_key = new.seal_key and b.id <> new.id) then
    raise exception 'Ese sello ya lo usa la base %: cada base imprime un sello distinto.', (select b.name from public.bases b where b.event_id = new.event_id and b.seal_key = new.seal_key and b.id <> new.id limit 1);
  end if;
  return new;
end;
$$;
drop trigger if exists bases_seal on public.bases;
create trigger bases_seal before insert or update of seal_key, event_id on public.bases
  for each row execute function public.bases_seal();

-- there is no longer a limit of bases by seals: a base without a seal prints a generic one with its name
drop trigger if exists bases_seal_limit on public.bases;

-- the coordi chooses the seal of a base; if another base of the carrera had it, they swap
create or replace function public.set_base_seal(p_base uuid, p_seal text) returns void
language plpgsql security definer set search_path = public as $$
declare ev uuid; mine text; other uuid;
begin
  if not public.is_admin() then raise exception 'Solo el coordi elige el sello de una base.'; end if;
  select event_id, seal_key into ev, mine from public.bases where id = p_base;
  if ev is null then raise exception 'Esa base no existe.'; end if;
  p_seal := nullif(trim(coalesce(p_seal, '')), '');
  if p_seal is not distinct from mine then return; end if;
  if p_seal is not null then
    select id into other from public.bases where event_id = ev and seal_key = p_seal and id <> p_base;
  end if;
  update public.bases set seal_key = null where id = p_base;
  if other is not null then update public.bases set seal_key = mine where id = other; end if;
  update public.bases set seal_key = p_seal where id = p_base;
end;
$$;
revoke all on function public.set_base_seal(uuid, text) from public, anon;
grant execute on function public.set_base_seal(uuid, text) to authenticated;

-- at most 15 seals per carrera
create or replace function public.custom_seals_cap() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  if new.event_id is null then raise exception 'Un sello se sube para una carrera.'; end if;
  if (select count(*) from public.event_seal_pool(new.event_id)) >= 15 then
    raise exception 'Esta carrera ya tiene sus 15 sellos de bases: no se pueden subir más (se puede editar o borrar uno de los que tiene).';
  end if;
  return new;
end;
$$;
revoke all on function public.custom_seals_cap() from public, anon, authenticated;
drop trigger if exists custom_seals_cap on public.custom_seals;
create trigger custom_seals_cap before insert on public.custom_seals
  for each row execute function public.custom_seals_cap();

-- a seal that is uploaded goes to the first base of its carrera that has none
create or replace function public.custom_seals_give() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  update public.bases set seal_key = new.id::text
   where id = (select b.id from public.bases b where b.event_id = new.event_id and b.seal_key is null order by b.sort_order, b.name limit 1);
  return null;
end;
$$;
revoke all on function public.custom_seals_give() from public, anon, authenticated;
drop trigger if exists custom_seals_give on public.custom_seals;
create trigger custom_seals_give after insert on public.custom_seals
  for each row execute function public.custom_seals_give();

-- a seal that a base uses is not deleted (unless its whole carrera goes)
create or replace function public.custom_seals_keep() returns trigger
language plpgsql security definer set search_path = public as $$
declare who text;
begin
  select b.name into who from public.bases b where b.seal_key = old.id::text limit 1;
  if who is not null and exists (select 1 from public.events e where e.id = old.event_id) then
    raise exception 'No puedes borrar este sello: lo usa la base %. Elígele otro sello en las Bases de la carrera y vuelve a intentarlo.', who;
  end if;
  return old;
end;
$$;
