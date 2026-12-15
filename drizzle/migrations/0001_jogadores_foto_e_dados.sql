alter table public.jogadores
  add column foto_url text check (foto_url is null or length(foto_url) <= 500),
  add column apelido text check (apelido is null or length(apelido) <= 40),
  add column numero_camisa integer check (numero_camisa is null or numero_camisa between 0 and 99),
  add column pe_preferido text check (pe_preferido is null or pe_preferido in ('Direito', 'Esquerdo', 'Ambidestro'));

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
  j.foto_url, j.apelido, j.numero_camisa, j.pe_preferido
from public.jogadores j
left join public.estatisticas_partida e on e.jogador_id = j.id
group by j.id;

create policy "Admin ve fotos de jogadores" on storage.objects for select to authenticated
  using (bucket_id = 'fotos-jogadores' and (select public.has_role((select auth.uid()), 'admin')));
create policy "Admin envia fotos de jogadores" on storage.objects for insert to authenticated
  with check (bucket_id = 'fotos-jogadores' and (select public.has_role((select auth.uid()), 'admin')));
create policy "Admin troca fotos de jogadores" on storage.objects for update to authenticated
  using (bucket_id = 'fotos-jogadores' and (select public.has_role((select auth.uid()), 'admin')))
  with check (bucket_id = 'fotos-jogadores' and (select public.has_role((select auth.uid()), 'admin')));
create policy "Admin remove fotos de jogadores" on storage.objects for delete to authenticated
  using (bucket_id = 'fotos-jogadores' and (select public.has_role((select auth.uid()), 'admin')));