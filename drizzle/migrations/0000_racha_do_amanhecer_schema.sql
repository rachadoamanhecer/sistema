create type public.app_role as enum ('admin', 'visitante');

create table public.user_roles (
  id uuid primary key default gen_random_uuid(),
  user_id uuid references auth.users(id) on delete cascade not null,
  role public.app_role not null,
  unique (user_id, role)
);
grant select on public.user_roles to authenticated;
grant all on public.user_roles to service_role;
alter table public.user_roles enable row level security;
create policy "Usuario le os proprios papeis" on public.user_roles
  for select to authenticated using (user_id = (select auth.uid()));

create or replace function public.has_role(_user_id uuid, _role public.app_role)
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select exists (select 1 from public.user_roles where user_id = _user_id and role = _role)
$$;

create table public.perfis (
  id uuid primary key references auth.users(id) on delete cascade,
  nome text not null default '',
  nivel_acesso text not null default 'visitante' check (nivel_acesso in ('admin', 'visitante')),
  created_at timestamptz not null default now()
);
grant select on public.perfis to authenticated;
grant all on public.perfis to service_role;
alter table public.perfis enable row level security;
create policy "Usuario le o proprio perfil" on public.perfis
  for select to authenticated using (id = (select auth.uid()));

create table public.jogadores (
  id uuid primary key default gen_random_uuid(),
  nome text not null check (length(btrim(nome)) between 1 and 120),
  posicao text not null check (posicao in ('Goleiro', 'Zagueiro', 'Lateral', 'Volante', 'Meio-campo', 'Atacante')),
  ativo boolean not null default true,
  created_at timestamptz not null default now()
);

create table public.partidas (
  id uuid primary key default gen_random_uuid(),
  data_partida date not null,
  descricao text check (descricao is null or length(descricao) <= 300),
  created_at timestamptz not null default now()
);
create index partidas_data_partida_idx on public.partidas (data_partida desc);

create table public.estatisticas_partida (
  id uuid primary key default gen_random_uuid(),
  partida_id uuid not null references public.partidas(id) on delete cascade,
  jogador_id uuid not null references public.jogadores(id) on delete restrict,
  gols integer not null default 0 check (gols >= 0),
  assistencias integer not null default 0 check (assistencias >= 0),
  faltas integer not null default 0 check (faltas >= 0),
  km_percorridos numeric(6,2) not null default 0 check (km_percorridos >= 0),
  gols_sofridos integer not null default 0 check (gols_sofridos >= 0),
  defesas_dificeis integer not null default 0 check (defesas_dificeis >= 0),
  created_at timestamptz not null default now(),
  constraint estatisticas_partida_jogador_unico unique (partida_id, jogador_id)
);
create index estatisticas_partida_jogador_id_idx on public.estatisticas_partida (jogador_id);

grant select on public.jogadores, public.partidas, public.estatisticas_partida to anon;
grant select, insert, update, delete on public.jogadores, public.partidas, public.estatisticas_partida to authenticated;
grant all on public.jogadores, public.partidas, public.estatisticas_partida to service_role;

alter table public.jogadores enable row level security;
alter table public.partidas enable row level security;
alter table public.estatisticas_partida enable row level security;

create policy "Leitura publica" on public.jogadores for select to anon using (true);
create policy "Leitura autenticada" on public.jogadores for select to authenticated using (true);
create policy "Admin insere" on public.jogadores for insert to authenticated
  with check ((select public.has_role((select auth.uid()), 'admin')));
create policy "Admin atualiza" on public.jogadores for update to authenticated
  using ((select public.has_role((select auth.uid()), 'admin')))
  with check ((select public.has_role((select auth.uid()), 'admin')));
create policy "Admin exclui" on public.jogadores for delete to authenticated
  using ((select public.has_role((select auth.uid()), 'admin')));

create policy "Leitura publica" on public.partidas for select to anon using (true);
create policy "Leitura autenticada" on public.partidas for select to authenticated using (true);
create policy "Admin insere" on public.partidas for insert to authenticated
  with check ((select public.has_role((select auth.uid()), 'admin')));
create policy "Admin atualiza" on public.partidas for update to authenticated
  using ((select public.has_role((select auth.uid()), 'admin')))
  with check ((select public.has_role((select auth.uid()), 'admin')));
create policy "Admin exclui" on public.partidas for delete to authenticated
  using ((select public.has_role((select auth.uid()), 'admin')));

create policy "Leitura publica" on public.estatisticas_partida for select to anon using (true);
create policy "Leitura autenticada" on public.estatisticas_partida for select to authenticated using (true);
create policy "Admin insere" on public.estatisticas_partida for insert to authenticated
  with check ((select public.has_role((select auth.uid()), 'admin')));
create policy "Admin atualiza" on public.estatisticas_partida for update to authenticated
  using ((select public.has_role((select auth.uid()), 'admin')))
  with check ((select public.has_role((select auth.uid()), 'admin')));
create policy "Admin exclui" on public.estatisticas_partida for delete to authenticated
  using ((select public.has_role((select auth.uid()), 'admin')));

do $$
begin
  if exists (select 1 from pg_policies where roles && array['public', 'anon']::name[] and concat(qual, ' ', with_check) ~ '(^|[^A-Za-z0-9_.]|public\.)has_role\(') then
    raise exception 'a policy that calls has_role still applies to anon: add to authenticated before this revoke';
  end if;
end $$;
revoke execute on function public.has_role(uuid, public.app_role) from public, anon;
grant execute on function public.has_role(uuid, public.app_role) to authenticated, service_role;

create view public.totais_jogadores with (security_invoker = on) as
select
  j.id, j.nome, j.posicao, j.ativo, j.created_at,
  count(e.id)::int as partidas,
  coalesce(sum(e.gols), 0)::int as gols,
  coalesce(sum(e.assistencias), 0)::int as assistencias,
  coalesce(sum(e.faltas), 0)::int as faltas,
  coalesce(sum(e.km_percorridos), 0)::float8 as km_percorridos,
  coalesce(sum(e.gols_sofridos), 0)::int as gols_sofridos,
  coalesce(sum(e.defesas_dificeis), 0)::int as defesas_dificeis
from public.jogadores j
left join public.estatisticas_partida e on e.jogador_id = j.id
group by j.id;

create view public.resumo_partidas with (security_invoker = on) as
select
  p.id, p.data_partida, p.descricao, p.created_at,
  count(e.id)::int as jogadores,
  coalesce(sum(e.gols), 0)::int as gols,
  coalesce(sum(e.assistencias), 0)::int as assistencias
from public.partidas p
left join public.estatisticas_partida e on e.partida_id = p.id
group by p.id;

grant select on public.totais_jogadores, public.resumo_partidas to anon, authenticated;
grant all on public.totais_jogadores, public.resumo_partidas to service_role;

-- A primeira conta que entrar vira administrador; as demais ficam como visitantes.
create or replace function public.registrar_acesso()
returns boolean
language plpgsql
security definer
set search_path = public
as $$
declare
  _uid uuid := auth.uid();
  _admin boolean;
  _nome text;
begin
  if _uid is null then
    return false;
  end if;
  if not exists (select 1 from public.user_roles where role = 'admin') then
    perform pg_advisory_xact_lock(hashtext('racha_primeiro_admin'));
    if not exists (select 1 from public.user_roles where role = 'admin') then
      insert into public.user_roles (user_id, role) values (_uid, 'admin') on conflict do nothing;
    end if;
  end if;
  _admin := exists (select 1 from public.user_roles where user_id = _uid and role = 'admin');
  _nome := coalesce(
    auth.jwt() -> 'user_metadata' ->> 'full_name',
    auth.jwt() -> 'user_metadata' ->> 'name',
    auth.jwt() ->> 'email',
    ''
  );
  insert into public.perfis (id, nome, nivel_acesso)
  values (_uid, _nome, case when _admin then 'admin' else 'visitante' end)
  on conflict (id) do update set nivel_acesso = excluded.nivel_acesso;
  return _admin;
end;
$$;
revoke execute on function public.registrar_acesso() from public, anon;
grant execute on function public.registrar_acesso() to authenticated, service_role;

-- Salva a partida e todos os lancamentos de uma vez (roda com as permissoes de quem chama).
create or replace function public.salvar_partida(
  _partida_id uuid,
  _data_partida date,
  _descricao text,
  _estatisticas jsonb
)
returns uuid
language plpgsql
set search_path = public
as $$
declare
  _id uuid;
begin
  if not public.has_role(auth.uid(), 'admin') then
    raise exception 'Apenas o administrador pode registrar partidas';
  end if;
  if _data_partida is null then
    raise exception 'Informe a data da partida';
  end if;
  if _partida_id is null then
    insert into public.partidas (data_partida, descricao)
    values (_data_partida, nullif(btrim(coalesce(_descricao, '')), ''))
    returning id into _id;
  else
    update public.partidas
    set data_partida = _data_partida, descricao = nullif(btrim(coalesce(_descricao, '')), '')
    where id = _partida_id
    returning id into _id;
    if _id is null then
      raise exception 'Partida nao encontrada';
    end if;
    delete from public.estatisticas_partida where partida_id = _id;
  end if;

  insert into public.estatisticas_partida
    (partida_id, jogador_id, gols, assistencias, faltas, km_percorridos, gols_sofridos, defesas_dificeis)
  select
    _id, j.id,
    coalesce(x.gols, 0), coalesce(x.assistencias, 0), coalesce(x.faltas, 0), coalesce(x.km_percorridos, 0),
    case when j.posicao = 'Goleiro' then coalesce(x.gols_sofridos, 0) else 0 end,
    case when j.posicao = 'Goleiro' then coalesce(x.defesas_dificeis, 0) else 0 end
  from jsonb_to_recordset(coalesce(_estatisticas, '[]'::jsonb)) as x(
    jogador_id uuid, gols integer, assistencias integer, faltas integer,
    km_percorridos numeric, gols_sofridos integer, defesas_dificeis integer
  )
  join public.jogadores j on j.id = x.jogador_id;

  return _id;
end;
$$;
revoke execute on function public.salvar_partida(uuid, date, text, jsonb) from public, anon;
grant execute on function public.salvar_partida(uuid, date, text, jsonb) to authenticated, service_role;