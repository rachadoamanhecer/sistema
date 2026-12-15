-- Telefone: regras de acesso diferentes do cadastro publico, por isso em tabela propria.
create table public.jogadores_contatos (
  jogador_id uuid primary key references public.jogadores(id) on delete cascade,
  telefone_whatsapp text not null check (telefone_whatsapp ~ '^[1-9]{2}9[0-9]{8}$'),
  created_at timestamptz not null default now()
);
comment on column public.jogadores_contatos.telefone_whatsapp is 'Celular brasileiro, so digitos: DDD + 9 digitos (sem +55)';
grant select, insert, update, delete on public.jogadores_contatos to authenticated;
grant all on public.jogadores_contatos to service_role;
alter table public.jogadores_contatos enable row level security;

create policy "Admin ou o proprio jogador le o contato" on public.jogadores_contatos for select to authenticated
  using (
    (select public.has_role((select auth.uid()), 'admin'))
    or jogador_id in (select j.id from public.jogadores j where j.user_id = (select auth.uid()))
  );
create policy "Admin insere contato" on public.jogadores_contatos for insert to authenticated
  with check ((select public.has_role((select auth.uid()), 'admin')));
create policy "Admin atualiza contato" on public.jogadores_contatos for update to authenticated
  using ((select public.has_role((select auth.uid()), 'admin')))
  with check ((select public.has_role((select auth.uid()), 'admin')));
create policy "Admin exclui contato" on public.jogadores_contatos for delete to authenticated
  using ((select public.has_role((select auth.uid()), 'admin')));

-- Financeiro: 10 parcelas por jogador por ano.
create table public.pagamentos (
  id uuid primary key default gen_random_uuid(),
  jogador_id uuid not null references public.jogadores(id) on delete cascade,
  numero_parcela smallint not null check (numero_parcela between 1 and 10),
  ano_referencia smallint not null check (ano_referencia between 2000 and 2200),
  status_pagamento text not null default 'pendente' check (status_pagamento in ('pago', 'pendente')),
  data_pagamento timestamptz,
  atualizado_por uuid,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint pagamentos_parcela_unica unique (jogador_id, ano_referencia, numero_parcela)
);
grant select, update on public.pagamentos to authenticated;
grant all on public.pagamentos to service_role;
alter table public.pagamentos enable row level security;

create policy "Admin ou o proprio jogador le pagamentos" on public.pagamentos for select to authenticated
  using (
    (select public.has_role((select auth.uid()), 'admin'))
    or jogador_id in (select j.id from public.jogadores j where j.user_id = (select auth.uid()))
  );
create policy "Admin atualiza pagamentos" on public.pagamentos for update to authenticated
  using ((select public.has_role((select auth.uid()), 'admin')))
  with check ((select public.has_role((select auth.uid()), 'admin')));

-- O banco registra a data e o responsavel; a parcela nunca muda de jogador, ano ou numero.
create function public.carimbar_pagamento()
returns trigger
language plpgsql
set search_path = public
as $$
begin
  if tg_op = 'UPDATE' then
    new.id := old.id;
    new.jogador_id := old.jogador_id;
    new.numero_parcela := old.numero_parcela;
    new.ano_referencia := old.ano_referencia;
    new.created_at := old.created_at;
    new.updated_at := now();
    if new.status_pagamento is distinct from old.status_pagamento then
      new.atualizado_por := auth.uid();
      new.data_pagamento := case when new.status_pagamento = 'pago' then now() end;
    else
      new.atualizado_por := old.atualizado_por;
      new.data_pagamento := old.data_pagamento;
    end if;
  elsif new.status_pagamento = 'pago' then
    new.atualizado_por := auth.uid();
    new.data_pagamento := now();
  else
    new.atualizado_por := null;
    new.data_pagamento := null;
  end if;
  return new;
end;
$$;
revoke execute on function public.carimbar_pagamento() from public, anon;
create trigger pagamentos_carimbar
  before insert or update on public.pagamentos
  for each row execute function public.carimbar_pagamento();

-- Parcelas do ano corrente para quem acabou de ser cadastrado.
create function public.criar_parcelas_do_jogador()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  insert into public.pagamentos (jogador_id, ano_referencia, numero_parcela)
  select new.id, extract(year from (now() at time zone 'America/Sao_Paulo'))::int, n
  from generate_series(1, 10) n
  on conflict do nothing;
  return new;
end;
$$;
revoke execute on function public.criar_parcelas_do_jogador() from public, anon, authenticated;
create trigger jogadores_criar_parcelas
  after insert on public.jogadores
  for each row execute function public.criar_parcelas_do_jogador();

-- Abre o periodo do ano corrente: cria as parcelas que faltam, todas pendentes. Devolve o ano.
create function public.abrir_periodo_financeiro()
returns integer
language plpgsql
security definer
set search_path = public
as $$
declare
  _ano integer := extract(year from (now() at time zone 'America/Sao_Paulo'))::int;
begin
  insert into public.pagamentos (jogador_id, ano_referencia, numero_parcela)
  select j.id, _ano, n
  from public.jogadores j
  cross join generate_series(1, 10) n
  where not exists (
    select 1 from public.pagamentos p
    where p.jogador_id = j.id and p.ano_referencia = _ano and p.numero_parcela = n
  )
  on conflict do nothing;
  return _ano;
end;
$$;
revoke execute on function public.abrir_periodo_financeiro() from public, anon;
grant execute on function public.abrir_periodo_financeiro() to authenticated, service_role;

-- Quem tem pagamento confirmado nao e excluido: o registro financeiro e preservado.
create function public.proteger_exclusao_jogador()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  if exists (
    select 1 from public.pagamentos p
    where p.jogador_id = old.id and p.status_pagamento = 'pago'
  ) then
    raise exception 'jogador com pagamentos confirmados' using errcode = '23503';
  end if;
  return old;
end;
$$;
revoke execute on function public.proteger_exclusao_jogador() from public, anon, authenticated;
create trigger jogadores_proteger_exclusao
  before delete on public.jogadores
  for each row execute function public.proteger_exclusao_jogador();

-- Jogadores que ja existem recebem as parcelas do ano corrente.
insert into public.pagamentos (jogador_id, ano_referencia, numero_parcela)
select j.id, extract(year from (now() at time zone 'America/Sao_Paulo'))::int, n
from public.jogadores j
cross join generate_series(1, 10) n
on conflict do nothing;