-- 0071 — Con quién estás en la base.
-- La página «Tu grupo / Tu base» del pasaporte dice con quién corres (los compañeros del grupo) y, para quien atiende una base, con quién está en ella.
-- my_passport_context() ya devolvía `partners` solo para el grupo; ahora también para la base: los otros inductores que el coordinador puso en la
-- MISMA base en esa inducción. Mismas columnas y mismo permiso (solo la persona logueada, solo sus propios registros): no se abre ninguna lectura nueva,
-- pues solo salen los nombres de quienes comparten el grupo o la base con ella.
create or replace function public.my_passport_context()
returns table (record_id uuid, team_id uuid, team_name text, team_photo_path text, partners text[],
               base_id uuid, base_name text, base_photo_path text, event_id uuid, event_name text, event_active boolean)
language sql stable security definer set search_path = public as $$
  select r.id, t.id, t.name, t.photo_path,
         coalesce((select array_agg(p.full_name order by p.full_name)
                     from public.passport_records o join public.passports p on p.id = o.passport_id
                    where o.id <> r.id
                      and ((r.team_id is not null and o.team_id = r.team_id)
                        or (r.base_id is not null and o.base_id = r.base_id))), '{}'),
         b.id, b.name, b.location_photo_path, e.id, e.name, coalesce(e.is_active, false)
    from public.passport_records r
    left join public.teams t on t.id = r.team_id
    left join public.bases b on b.id = r.base_id
    left join public.events e on e.id = coalesce(
           t.event_id, b.event_id,
           (select x.id from public.events x where x.term_id = r.term_id order by x.is_active desc, x.created_at desc limit 1))
   where r.passport_id = auth.uid()
$$;
revoke all on function public.my_passport_context() from public, anon;
grant execute on function public.my_passport_context() to authenticated;
