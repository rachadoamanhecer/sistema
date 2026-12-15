import { useSuspenseQuery } from "@tanstack/react-query";
import { Link, createFileRoute } from "@tanstack/react-router";

import { PageHeader, RouteError, RouteNotFound } from "@/components/route-states";
import { Button } from "@/components/ui/button";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { useAuth } from "@/hooks/use-auth";
import { ehGoleiro, formatData, formatKm } from "@/lib/racha";
import { partidaQuery } from "@/lib/racha-queries";

export const Route = createFileRoute("/partidas/$id")({
  loader: ({ context, params }) => context.queryClient.ensureQueryData(partidaQuery(params.id)),
  head: ({ loaderData }) => {
    const title = loaderData
      ? `Partida de ${formatData(loaderData.data_partida)} — Racha do Amanhecer`
      : "Partida — Racha do Amanhecer";
    const description = "Estatísticas individuais desta partida do Racha do Amanhecer.";
    return {
      meta: [
        { title },
        { name: "description", content: description },
        { property: "og:title", content: title },
        { property: "og:description", content: description },
        { property: "og:type", content: "article" },
        { name: "twitter:card", content: "summary" },
        ...(loaderData ? [] : [{ name: "robots", content: "noindex" }]),
      ],
    };
  },
  component: Partida,
  errorComponent: RouteError,
  notFoundComponent: RouteNotFound,
});

function Partida() {
  const { id } = Route.useParams();
  const { data: partida } = useSuspenseQuery(partidaQuery(id));
  const { isAdmin } = useAuth();

  return (
    <main className="mx-auto max-w-6xl px-4 py-8">
      <PageHeader
        titulo={`Partida de ${formatData(partida.data_partida)}`}
        descricao={partida.descricao ?? "Partida semanal"}
      >
        <div className="flex gap-2">
          <Button asChild variant="outline">
            <Link to="/partidas">Voltar</Link>
          </Button>
          {isAdmin && (
            <Button asChild>
              <Link to="/registrar-partida" search={{ partida: partida.id }}>
                Editar lançamentos
              </Link>
            </Button>
          )}
        </div>
      </PageHeader>

      {partida.lancamentos.length === 0 ? (
        <p className="rounded-xl border bg-card p-10 text-center text-muted-foreground">
          Nenhum jogador lançado nesta partida.
        </p>
      ) : (
        <div className="rounded-xl border bg-card shadow-card">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Jogador</TableHead>
                <TableHead>Posição</TableHead>
                <TableHead className="text-right">Gols</TableHead>
                <TableHead className="text-right">Assist.</TableHead>
                <TableHead className="text-right">Faltas</TableHead>
                <TableHead className="text-right">Km</TableHead>
                <TableHead className="text-right">Gols sofridos</TableHead>
                <TableHead className="text-right">Defesas difíceis</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {partida.lancamentos.map((l) => {
                const goleiro = ehGoleiro(l.posicao);
                return (
                  <TableRow key={l.jogador_id}>
                    <TableCell className="font-medium">
                      <Link
                        to="/jogadores/$id"
                        params={{ id: l.jogador_id }}
                        className="hover:underline"
                      >
                        {l.nome}
                      </Link>
                    </TableCell>
                    <TableCell className="whitespace-nowrap text-muted-foreground">
                      {l.posicao}
                    </TableCell>
                    <TableCell className="text-right tabular-nums">{l.gols}</TableCell>
                    <TableCell className="text-right tabular-nums">{l.assistencias}</TableCell>
                    <TableCell className="text-right tabular-nums">{l.faltas}</TableCell>
                    <TableCell className="whitespace-nowrap text-right tabular-nums">
                      {formatKm(l.km_percorridos)}
                    </TableCell>
                    <TableCell className="text-right tabular-nums">
                      {goleiro ? l.gols_sofridos : "—"}
                    </TableCell>
                    <TableCell className="text-right tabular-nums">
                      {goleiro ? l.defesas_dificeis : "—"}
                    </TableCell>
                  </TableRow>
                );
              })}
            </TableBody>
          </Table>
        </div>
      )}
    </main>
  );
}