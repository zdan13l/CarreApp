-- CarreApp · migración 0055: una insignia por grupo de carreras, más la general.
--  * Una insignia ya no se crea a mano: aparece sola cuando se crea un grupo de carreras (con el nombre del grupo, que la sigue si el grupo se
--    renombra) y se va con él. Los grupos que ya existían y no tenían insignia la reciben aquí.
--  * La insignia GENERAL (la de las carreras que no son ingenierías) existe siempre, no pertenece a ningún grupo y no se puede borrar.
--  * Un grupo tiene una sola insignia (índice único). Si había dos, se queda la que tiene imagen (o la más antigua) y la otra se deja sin grupo.
-- Ejecutar completo en Supabase > SQL Editor.

-- the key of an insignia: the name of its group without accents, in lower case (2 to 30 characters of a-z, 0-9, - and _)
create or replace function public.badge_key_of(p_name text, p_id uuid) returns text
language plpgsql as $$
declare base text; k text;
begin
  base := regexp_replace(translate(lower(coalesce(p_name, '')), 'áéíóúüñ', 'aeiouun'), '[^a-z0-9]+', '-', 'g');
  base := trim(both '-' from left(base, 30));
  if length(base) < 2 then base := 'grupo'; end if;
  k := base;
  if exists (select 1 from public.badges where key = k) then k := left(base, 24) || '-' || left(replace(p_id::text, '-', ''), 5); end if;
  return k;
end;
$$;

-- one insignia per group: if a group has two, the one with a picture (or the oldest) stays and the other is left without a group
do $$
begin
  update public.badges b set group_id = null
   where b.group_id is not null
     and b.id <> (select b2.id from public.badges b2 where b2.group_id = b.group_id order by (b2.image_path is not null) desc, b2.created_at, b2.id limit 1);
end $$;
create unique index if not exists badges_one_per_group on public.badges (group_id) where group_id is not null;

-- the general insignia
insert into public.badges (key, name, description, sort_order)
values ('general', 'General', 'La insignia de las carreras que no son ingenierías.', 0)
on conflict (key) do nothing;

-- every group that has none gets its insignia
insert into public.badges (key, name, group_id, sort_order)
select public.badge_key_of(g.name, g.id), g.name, g.id, g.sort_order
  from public.career_groups g
 where not exists (select 1 from public.badges b where b.group_id = g.id);

-- a new group brings its insignia, a renamed group renames it, and a deleted group takes it away
create or replace function public.career_groups_badge() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  if tg_op = 'INSERT' then
    insert into public.badges (key, name, group_id, sort_order) values (public.badge_key_of(new.name, new.id), new.name, new.id, new.sort_order);
    return new;
  elsif tg_op = 'UPDATE' then
    update public.badges set name = new.name where group_id = new.id and name is distinct from new.name;
    return new;
  end if;
  delete from public.badges where group_id = old.id;
  return old;
end;
$$;
revoke all on function public.career_groups_badge() from public, anon, authenticated;
drop trigger if exists career_groups_badge_ins on public.career_groups;
create trigger career_groups_badge_ins after insert on public.career_groups for each row execute function public.career_groups_badge();
drop trigger if exists career_groups_badge_upd on public.career_groups;
create trigger career_groups_badge_upd after update of name on public.career_groups for each row execute function public.career_groups_badge();
drop trigger if exists career_groups_badge_del on public.career_groups;
create trigger career_groups_badge_del before delete on public.career_groups for each row execute function public.career_groups_badge();

-- the general insignia is never deleted
create or replace function public.badges_guard() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  if old.key = 'general' then raise exception 'La insignia general no se borra.'; end if;
  return old;
end;
$$;
revoke all on function public.badges_guard() from public, anon, authenticated;
drop trigger if exists badges_guard on public.badges;
create trigger badges_guard before delete on public.badges for each row execute function public.badges_guard();
