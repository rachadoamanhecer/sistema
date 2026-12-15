alter table public.jogadores
  add column user_id uuid unique,
  add column foto_path text check (foto_path is null or length(foto_path) <= 300);
comment on column public.jogadores.foto_url is 'DEPRECATED: replaced by foto_path';

create or replace view public.totais_jogadores with (security_invoker = on) as
select
  j.id, j.nome, j.posicao, j.ativo, j.created_at,
  count(e.id)::int as partidas,
  coalesce(sum(e.gols), 0)::int as gols,
  coalesce(sum(e.assistencias), 0)::int as assistencias,
  coalesce(sum(e.faltas), 0)::int as faltas,
  coalesce(sum(e.km_percorridos), 0)::float8 as km_percorridos,
  coalesce(sum(e.gols_sofridos), 0)::int as gols_sofridos,
  coalesce(sum(e.defesas_dificeis), 0)::int as defesas_dificeis,
  j.foto_url, j.apelido, j.numero_camisa, j.pe_preferido, j.foto_path
from public.jogadores j
left join public.estatisticas_partida e on e.jogador_id = j.id
group by j.id;

-- Jogador so mexe no proprio cadastro e nunca no status nem no vinculo com a conta.
create or replace function public.proteger_cadastro_jogador()
returns trigger
language plpgsql
set search_path = public
as $$
declare
  _uid uuid := auth.uid();
begin
  if _uid is null or public.has_role(_uid, 'admin') then
    return new;
  end if;
  if tg_op = 'INSERT' then
    new.user_id := _uid;
    new.ativo := true;
  else
    new.user_id := old.user_id;
    new.ativo := old.ativo;
  end if;
  return new;
end;
$$;
revoke execute on function public.proteger_cadastro_jogador() from public, anon;

create trigger jogadores_proteger_cadastro
  before insert or update on public.jogadores
  for each row execute function public.proteger_cadastro_jogador();

drop policy "Admin insere" on public.jogadores;
drop policy "Admin atualiza" on public.jogadores;
create policy "Admin ou o proprio jogador insere" on public.jogadores for insert to authenticated
  with check (
    (select public.has_role((select auth.uid()), 'admin'))
    or user_id = (select auth.uid())
  );
create policy "Admin ou o proprio jogador atualiza" on public.jogadores for update to authenticated
  using (
    (select public.has_role((select auth.uid()), 'admin'))
    or user_id = (select auth.uid())
  )
  with check (
    (select public.has_role((select auth.uid()), 'admin'))
    or user_id = (select auth.uid())
  );

drop policy "Admin ve fotos de jogadores" on storage.objects;
drop policy "Admin envia fotos de jogadores" on storage.objects;
drop policy "Admin troca fotos de jogadores" on storage.objects;
drop policy "Admin remove fotos de jogadores" on storage.objects;

create policy "Fotos de jogadores visiveis ao publico" on storage.objects for select to anon
  using (bucket_id = 'fotos-jogadores');
create policy "Fotos de jogadores visiveis a quem entrou" on storage.objects for select to authenticated
  using (bucket_id = 'fotos-jogadores');
create policy "Envio de fotos de jogadores" on storage.objects for insert to authenticated
  with check (
    bucket_id = 'fotos-jogadores'
    and ((select public.has_role((select auth.uid()), 'admin'))
      or (storage.foldername(name))[1] = (select auth.uid())::text)
  );
create policy "Troca de fotos de jogadores" on storage.objects for update to authenticated
  using (
    bucket_id = 'fotos-jogadores'
    and ((select public.has_role((select auth.uid()), 'admin'))
      or (storage.foldername(name))[1] = (select auth.uid())::text)
  )
  with check (
    bucket_id = 'fotos-jogadores'
    and ((select public.has_role((select auth.uid()), 'admin'))
      or (storage.foldername(name))[1] = (select auth.uid())::text)
  );
create policy "Remocao de fotos de jogadores" on storage.objects for delete to authenticated
  using (
    bucket_id = 'fotos-jogadores'
    and ((select public.has_role((select auth.uid()), 'admin'))
      or (storage.foldername(name))[1] = (select auth.uid())::text)
  );