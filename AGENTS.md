<!-- LOVABLE:BEGIN -->
> [!IMPORTANT]
> This project is connected to [Lovable](https://lovable.dev). Avoid rewriting
> published git history — force pushing, or rebasing/amending/squashing commits
> that are already pushed — as it rewrites history on Lovable's side and the
> user will likely lose their project history.
>
> Commits you push to the connected branch sync back to Lovable and show up in
> the editor, so keep the branch in a working state.

## What Lovable manages

Rules outside this block are the project's own. Change the pieces below in
Lovable, not by hand. With the [Lovable MCP](https://mcp.lovable.dev)
connected, `send_message` asks Lovable to do it; otherwise ask the user to
use the editor.

- **Database.** Do not add or edit `supabase/migrations/` or `drizzle/`.
  Ask Lovable to change the schema.
- **Generated files.** Do not edit a file whose header says it is automatically
  generated.
- **AI gateway.** Keep model calls on Lovable's gateway, and keep
  `LOVABLE_API_KEY` out of browser code.
- **Connectors.** Lovable provides native connectors. `list_connectors` shows
  which are enabled; `get_connector_setup_url` only returns the dashboard link. When a
  connector is enabled, calls go through the connector gateway and need
  `LOVABLE_API_KEY`. When Lovable does not provide one, users can bring their
  own key and store it in Secrets.
- **Secrets.** Lovable manages them. Do not put secret values in the repo.
<!-- LOVABLE:END -->

## Project rules

- All ranking, parsing and formatting rules live in `src/lib/racha.ts` (pure, tested in `src/test/racha.test.ts`); pages never re-implement them. Why: one place decides who appears on a podium.
- Totals are never stored: they come from the `totais_jogadores` and `resumo_partidas` database views over `estatisticas_partida`. Why: editing an old match must recalculate everything automatically.
- Public pages read through server functions in `src/lib/racha.functions.ts` (publishable-key client, anonymous read policies); admin writes go from the browser client and are enforced by row-level security with `has_role`. Why: no admin credential ever reaches the browser.
- A match and all its stat lines are saved atomically with the `salvar_partida` database function. Why: a half-saved match would corrupt totals.
- Every query key starts with `"racha"`; after any write invalidate `RACHA_KEY`. Why: all pages and rankings depend on the same stat lines.
- Admin role lives in `public.user_roles`; the first account to sign in claims it through `registrar_acesso()`. `perfis.nivel_acesso` is informational only and never used for permission checks.
- `/_authenticated/*` needs any signed-in account; admin-only pages live under `/_authenticated/_admin/*`. Why: players sign in to manage their own registration.
- Player rows: the admin writes any row; a signed-in account writes only the row whose `user_id` is its own, and the `jogadores_proteger_cadastro` trigger keeps `user_id` and `ativo` out of players' hands. Both forms save through `salvarJogador` in `src/lib/jogador-cadastro.ts` and share `JogadorCampos`.
- Player photos live in the private `fotos-jogadores` bucket (public buckets are blocked in this workspace); store only `foto_path` and hand the browser signed URLs. `jogadores.foto_url` is deprecated and unused.
- UI copy is Brazilian Portuguese; database tables and columns use the Portuguese names from the owner's spec.
- Player phone and payments are private: `jogadores_contatos` and `pagamentos` are read and written from the browser client in `src/lib/financeiro.ts` under row-level security (admin writes; admin or the row's own player reads), never through the public server functions. Why: public pages must not leak them.
- Payment date and author are stamped by the `pagamentos_carimbar` trigger; yearly instalments are created by the `jogadores_criar_parcelas` trigger and `abrir_periodo_financeiro()`. Why: the browser is never trusted for audit fields.