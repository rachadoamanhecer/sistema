import { useSuspenseQuery } from "@tanstack/react-query";
import { Link, createFileRoute } from "@tanstack/react-router";

import { JogadorAvatar } from "@/components/jogador-avatar";
import { PageHeader, RouteError, RouteNotFound } from "@/components/route-states";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { formatKm } from "@/lib/racha";
import { resumoQuery } from "@/lib/racha-queries";

export const Route = createFileRoute("/jogadores/")({
  loader: ({ context }) => context.queryClient.ensureQueryData(resumoQuery),
  head: () => ({
    meta: [
      { title: "Jogadores — Racha do Amanhecer" },
      {
        name: "description",
        content: "Todos os jogadores do Racha do Amanhecer com seus totais acumulados.",
      },
      { property: "og:title", content: "Jogadores — Racha do Amanhecer" },
      {
        property: "og:description",
        content: "Todos os jogadores do Racha do Amanhecer com seus totais acumulados.",
      },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
  component: Jogadores,
  errorComponent: RouteError,
  notFoundComponent: RouteNotFound,
});

function Jogadores() {
  const { data } = useSuspenseQuery(resumoQuery);
  const jogadores = [...data.jogadores].sort(
    (a, b) => Number(b.ativo) - Number(a.ativo) || a.nome.localeCompare(b.nome, "pt-BR"),
  );

  return (
    <main className="mx-auto max-w-6xl px-4 py-8">
      <PageHeader
        titulo="Jogadores"
        descricao="Toque em um jogador para ver o histórico completo."
      >
        <Button asChild>
          <Link to="/meu-cadastro">Fazer meu cadastro</Link>
        </Button>
      </PageHeader>
      {jogadores.length === 0 ? (
        <p className="rounded-xl border bg-card p-10 text-center text-muted-foreground">
          Nenhum jogador cadastrado ainda.
        </p>
      ) : (
        <div className="rounded-xl border bg-card shadow-card">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Jogador</TableHead>
                <TableHead>Posição</TableHead>
                <TableHead className="text-right">Partidas</TableHead>
                <TableHead className="text-right">Gols</TableHead>
                <TableHead className="text-right">Assist.</TableHead>
                <TableHead className="text-right">Faltas</TableHead>
                <TableHead className="text-right">Km</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {jogadores.map((j) => (
                <TableRow key={j.id}>
                  <TableCell className="font-medium">
                    <span className="flex items-center gap-3">
                      <JogadorAvatar nome={j.nome} foto={j.foto_url} className="size-10 text-sm" />
                      <span className="min-w-0">
                        <Link
                          to="/jogadores/$id"
                          params={{ id: j.id }}
                          className="hover:underline"
                        >
                          {j.nome}
                        </Link>
                        {!j.ativo && (
                          <Badge variant="secondary" className="ml-2">
                            Inativo
                          </Badge>
                        )}
                        {j.apelido && (
                          <span className="block text-xs font-normal text-muted-foreground">
                            “{j.apelido}”
                          </span>
                        )}
                      </span>
                    </span>
                  </TableCell>
                  <TableCell className="whitespace-nowrap text-muted-foreground">
                    {j.posicao}
                  </TableCell>
                  <TableCell className="text-right tabular-nums">{j.partidas}</TableCell>
                  <TableCell className="text-right tabular-nums">{j.gols}</TableCell>
                  <TableCell className="text-right tabular-nums">{j.assistencias}</TableCell>
                  <TableCell className="text-right tabular-nums">{j.faltas}</TableCell>
                  <TableCell className="whitespace-nowrap text-right tabular-nums">
                    {formatKm(j.km_percorridos)}
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </div>
      )}
    </main>
  );
}