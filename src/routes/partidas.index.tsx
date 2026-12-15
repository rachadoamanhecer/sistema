import { useSuspenseQuery } from "@tanstack/react-query";
import { Link, createFileRoute } from "@tanstack/react-router";
import { ChevronRight } from "lucide-react";

import { PageHeader, RouteError, RouteNotFound } from "@/components/route-states";
import { Button } from "@/components/ui/button";
import { useAuth } from "@/hooks/use-auth";
import { formatData } from "@/lib/racha";
import { partidasQuery } from "@/lib/racha-queries";

export const Route = createFileRoute("/partidas/")({
  loader: ({ context }) => context.queryClient.ensureQueryData(partidasQuery),
  head: () => ({
    meta: [
      { title: "Histórico de Partidas — Racha do Amanhecer" },
      {
        name: "description",
        content: "Todas as partidas registradas do Racha do Amanhecer, da mais recente à mais antiga.",
      },
      { property: "og:title", content: "Histórico de Partidas — Racha do Amanhecer" },
      {
        property: "og:description",
        content: "Todas as partidas registradas do Racha do Amanhecer, da mais recente à mais antiga.",
      },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
  component: Partidas,
  errorComponent: RouteError,
  notFoundComponent: RouteNotFound,
});

function Partidas() {
  const { data: partidas } = useSuspenseQuery(partidasQuery);
  const { isAdmin } = useAuth();

  return (
    <main className="mx-auto max-w-4xl px-4 py-8">
      <PageHeader titulo="Histórico de Partidas" descricao="Da mais recente à mais antiga.">
        {isAdmin && (
          <Button asChild>
            <Link to="/registrar-partida">Registrar partida</Link>
          </Button>
        )}
      </PageHeader>
      {partidas.length === 0 ? (
        <p className="rounded-xl border bg-card p-10 text-center text-muted-foreground">
          Nenhuma partida registrada ainda.
        </p>
      ) : (
        <ul className="grid gap-2">
          {partidas.map((p) => (
            <li key={p.id}>
              <Link
                to="/partidas/$id"
                params={{ id: p.id }}
                className="grid grid-cols-[minmax(0,1fr)_auto] items-center gap-3 rounded-xl border bg-card px-4 py-3 shadow-card transition-colors hover:border-primary"
              >
                <span className="min-w-0">
                  <span className="block font-display text-2xl font-bold leading-none">
                    {formatData(p.data_partida)}
                  </span>
                  <span className="mt-1 block truncate text-sm text-muted-foreground">
                    {p.descricao ?? "Partida semanal"}
                  </span>
                </span>
                <span className="flex shrink-0 items-center gap-3 text-right text-sm text-muted-foreground">
                  <span>
                    <strong className="text-foreground">{p.jogadores}</strong> jogadores
                    <br />
                    <strong className="text-foreground">{p.gols}</strong> gols
                  </span>
                  <ChevronRight className="size-4" aria-hidden="true" />
                </span>
              </Link>
            </li>
          ))}
        </ul>
      )}
    </main>
  );
}