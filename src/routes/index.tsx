import { useSuspenseQuery } from "@tanstack/react-query";
import { Link, createFileRoute } from "@tanstack/react-router";
import { CalendarDays, Flag, Footprints, Goal, Handshake, Users } from "lucide-react";

import { RankingsGrid } from "@/components/rankings-grid";
import { RouteError, RouteNotFound } from "@/components/route-states";
import { StatCard } from "@/components/stat-card";
import { Button } from "@/components/ui/button";
import { formatKm, somar } from "@/lib/racha";
import { resumoQuery } from "@/lib/racha-queries";

export const Route = createFileRoute("/")({
  loader: ({ context }) => context.queryClient.ensureQueryData(resumoQuery),
  head: () => ({
    meta: [
      { title: "Racha do Amanhecer — Dashboard" },
      {
        name: "description",
        content: "Números gerais e os melhores do Racha do Amanhecer: artilheiros, assistências e goleiros.",
      },
      { property: "og:title", content: "Racha do Amanhecer — Dashboard" },
      {
        property: "og:description",
        content: "Números gerais e os melhores do Racha do Amanhecer: artilheiros, assistências e goleiros.",
      },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
  component: Dashboard,
  errorComponent: RouteError,
  notFoundComponent: RouteNotFound,
});

function Dashboard() {
  const { data } = useSuspenseQuery(resumoQuery);
  const { jogadores, totalPartidas } = data;
  const ativos = jogadores.filter((j) => j.ativo).length;

  return (
    <>
      <section className="border-b bg-background">
        <div className="mx-auto max-w-6xl px-4 py-8 sm:py-12">
          <p className="inline-block rounded-full bg-primary px-3 py-1 text-xs font-semibold uppercase tracking-[0.2em] text-primary-foreground">
            Futebol semanal
          </p>
          <h1 className="mt-3 max-w-2xl text-5xl font-bold uppercase leading-[0.95] sm:text-7xl">
            Racha do Amanhecer
          </h1>
          <p className="mt-3 max-w-md text-muted-foreground">
            Todos os números somados desde o primeiro jogo. Nada é zerado.
          </p>
          <div className="mt-6 flex flex-wrap gap-2">
            <Button asChild>
              <Link to="/rankings">Ver rankings</Link>
            </Button>
            <Button
              asChild
              variant="outline"
            >
              <Link to="/jogadores">Jogadores</Link>
            </Button>
          </div>
        </div>
      </section>

      <main className="mx-auto max-w-6xl px-4 pb-12 pt-8">
        <div className="grid grid-cols-2 gap-3 md:grid-cols-3 lg:grid-cols-6">
          <StatCard rotulo="Jogadores ativos" valor={String(ativos)} icone={Users} destaque />
          <StatCard rotulo="Partidas registradas" valor={String(totalPartidas)} icone={CalendarDays} />
          <StatCard rotulo="Gols marcados" valor={String(somar(jogadores, "gols"))} icone={Goal} />
          <StatCard
            rotulo="Assistências"
            valor={String(somar(jogadores, "assistencias"))}
            icone={Handshake}
          />
          <StatCard rotulo="Faltas" valor={String(somar(jogadores, "faltas"))} icone={Flag} />
          <StatCard
            rotulo="Quilômetros percorridos"
            valor={formatKm(somar(jogadores, "km_percorridos"))}
            icone={Footprints}
          />
        </div>

        <h2 className="mb-3 mt-10 text-3xl font-bold uppercase">Os melhores da história</h2>
        <RankingsGrid jogadores={jogadores} />
      </main>
    </>
  );
}