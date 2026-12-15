import { useSuspenseQuery } from "@tanstack/react-query";
import { createFileRoute } from "@tanstack/react-router";

import { RankingsGrid } from "@/components/rankings-grid";
import { PageHeader, RouteError, RouteNotFound } from "@/components/route-states";
import { resumoQuery } from "@/lib/racha-queries";

export const Route = createFileRoute("/rankings")({
  loader: ({ context }) => context.queryClient.ensureQueryData(resumoQuery),
  head: () => ({
    meta: [
      { title: "Rankings — Racha do Amanhecer" },
      {
        name: "description",
        content: "Top 3 artilheiros, assistentes e goleiros de toda a história do Racha do Amanhecer.",
      },
      { property: "og:title", content: "Rankings — Racha do Amanhecer" },
      {
        property: "og:description",
        content: "Top 3 artilheiros, assistentes e goleiros de toda a história do Racha do Amanhecer.",
      },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
  component: Rankings,
  errorComponent: RouteError,
  notFoundComponent: RouteNotFound,
});

function Rankings() {
  const { data } = useSuspenseQuery(resumoQuery);
  return (
    <main className="mx-auto max-w-6xl px-4 py-8">
      <PageHeader
        titulo="Rankings"
        descricao="Acumulados desde o início do racha. Só entram jogadores ativos."
      />
      <RankingsGrid jogadores={data.jogadores} />
      <p className="mt-6 text-sm text-muted-foreground">
        Goleiros: vence quem sofreu menos gols; no empate, a menor média de gols sofridos por
        partida.
      </p>
    </main>
  );
}