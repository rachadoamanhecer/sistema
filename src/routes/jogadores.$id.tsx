import { useSuspenseQuery } from "@tanstack/react-query";
import { ClientOnly, Link, createFileRoute } from "@tanstack/react-router";
import { Flag, Footprints, Goal, Hand, Handshake, ShieldAlert } from "lucide-react";
import { Bar, BarChart, CartesianGrid, Line, LineChart, XAxis, YAxis } from "recharts";

import { FinanceiroJogador } from "@/components/financeiro-jogador";
import { JogadorAvatar } from "@/components/jogador-avatar";
import { JogadorContato } from "@/components/jogador-contato";
import { PageHeader, RouteError, RouteNotFound } from "@/components/route-states";
import { StatCard } from "@/components/stat-card";
import { Badge } from "@/components/ui/badge";
import {
  ChartContainer,
  ChartLegend,
  ChartLegendContent,
  ChartTooltip,
  ChartTooltipContent,
  type ChartConfig,
} from "@/components/ui/chart";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { ehGoleiro, formatData, formatKm, type HistoricoItem } from "@/lib/racha";
import { jogadorQuery } from "@/lib/racha-queries";

export const Route = createFileRoute("/jogadores/$id")({
  loader: ({ context, params }) => context.queryClient.ensureQueryData(jogadorQuery(params.id)),
  head: ({ loaderData }) => {
    const nome = loaderData?.jogador.nome;
    const title = nome ? `${nome} — Racha do Amanhecer` : "Jogador — Racha do Amanhecer";
    const description = nome
      ? `Estatísticas acumuladas e histórico de partidas de ${nome} no Racha do Amanhecer.`
      : "Estatísticas do jogador no Racha do Amanhecer.";
    return {
      meta: [
        { title },
        { name: "description", content: description },
        { property: "og:title", content: title },
        { property: "og:description", content: description },
        { property: "og:type", content: "profile" },
        { name: "twitter:card", content: "summary" },
        ...(nome ? [] : [{ name: "robots", content: "noindex" }]),
      ],
    };
  },
  component: PerfilJogador,
  errorComponent: RouteError,
  notFoundComponent: RouteNotFound,
});

const configLinha: ChartConfig = {
  gols: { label: "Gols", color: "var(--chart-1)" },
  assistencias: { label: "Assistências", color: "var(--chart-2)" },
};
const configGoleiro: ChartConfig = {
  gols_sofridos: { label: "Gols sofridos", color: "var(--chart-5)" },
  defesas_dificeis: { label: "Defesas difíceis", color: "var(--chart-3)" },
};
const configKm: ChartConfig = {
  km_percorridos: { label: "Km", color: "var(--chart-2)" },
};

function Graficos({ historico, goleiro }: { historico: HistoricoItem[]; goleiro: boolean }) {
  // O historico vem do mais recente para o mais antigo; o grafico segue a ordem do tempo.
  const dados = [...historico].reverse().map((h) => ({
    ...h,
    data: formatData(h.data_partida).slice(0, 5),
  }));

  return (
    <div className="grid gap-4 lg:grid-cols-2">
      <div className="rounded-xl border bg-card p-4 shadow-card">
        <h3 className="mb-2 text-xl font-bold uppercase">
          {goleiro ? "Gols sofridos e defesas por partida" : "Gols e assistências por partida"}
        </h3>
        <ChartContainer
          config={goleiro ? configGoleiro : configLinha}
          className="aspect-auto h-60 w-full"
        >
          <LineChart data={dados} margin={{ left: 0, right: 12, top: 8 }}>
            <CartesianGrid vertical={false} />
            <XAxis dataKey="data" tickLine={false} axisLine={false} />
            <YAxis allowDecimals={false} width={28} tickLine={false} axisLine={false} />
            <ChartTooltip content={<ChartTooltipContent />} />
            <ChartLegend content={<ChartLegendContent />} />
            {goleiro ? (
              <>
                <Line dataKey="gols_sofridos" stroke="var(--color-gols_sofridos)" strokeWidth={2} />
                <Line
                  dataKey="defesas_dificeis"
                  stroke="var(--color-defesas_dificeis)"
                  strokeWidth={2}
                />
              </>
            ) : (
              <>
                <Line dataKey="gols" stroke="var(--color-gols)" strokeWidth={2} />
                <Line dataKey="assistencias" stroke="var(--color-assistencias)" strokeWidth={2} />
              </>
            )}
          </LineChart>
        </ChartContainer>
      </div>
      <div className="rounded-xl border bg-card p-4 shadow-card">
        <h3 className="mb-2 text-xl font-bold uppercase">Quilômetros por partida</h3>
        <ChartContainer config={configKm} className="aspect-auto h-60 w-full">
          <BarChart data={dados} margin={{ left: 0, right: 12, top: 8 }}>
            <CartesianGrid vertical={false} />
            <XAxis dataKey="data" tickLine={false} axisLine={false} />
            <YAxis width={28} tickLine={false} axisLine={false} />
            <ChartTooltip content={<ChartTooltipContent />} />
            <Bar dataKey="km_percorridos" fill="var(--color-km_percorridos)" radius={4} />
          </BarChart>
        </ChartContainer>
      </div>
    </div>
  );
}

function PerfilJogador() {
  const { id } = Route.useParams();
  const { data } = useSuspenseQuery(jogadorQuery(id));
  const { jogador, historico } = data;
  const goleiro = ehGoleiro(jogador.posicao);
  const ultima = historico[0];

  return (
    <main className="mx-auto max-w-6xl px-4 py-8">
      <PageHeader
        titulo={jogador.nome}
        descricao={
          [
            jogador.apelido ? `“${jogador.apelido}”` : null,
            jogador.numero_camisa !== null ? `Camisa ${jogador.numero_camisa}` : null,
            jogador.pe_preferido ? `Pé preferido: ${jogador.pe_preferido.toLowerCase()}` : null,
          ]
            .filter(Boolean)
            .join(" · ") || "Jogador do Racha do Amanhecer"
        }
        avatar={
          <JogadorAvatar
            nome={jogador.nome}
            foto={jogador.foto_url}
            alt={`Foto de ${jogador.nome}`}
            prioridade
            className="size-20 text-2xl sm:size-24"
          />
        }
      >
        <div className="flex items-center gap-2">
          <Badge>{jogador.posicao}</Badge>
          <Badge variant={jogador.ativo ? "outline" : "secondary"}>
            {jogador.ativo ? "Ativo" : "Inativo"}
          </Badge>
        </div>
      </PageHeader>

      <JogadorContato jogadorId={id} nome={jogador.nome} />

      <div className="grid grid-cols-2 gap-3 md:grid-cols-4">
        <StatCard rotulo="Total de gols" valor={String(jogador.gols)} icone={Goal} destaque />
        <StatCard
          rotulo="Total de assistências"
          valor={String(jogador.assistencias)}
          icone={Handshake}
        />
        <StatCard rotulo="Total de faltas" valor={String(jogador.faltas)} icone={Flag} />
        <StatCard
          rotulo="Total de quilômetros"
          valor={formatKm(jogador.km_percorridos)}
          icone={Footprints}
        />
        {goleiro && (
          <>
            <StatCard
              rotulo="Total de gols sofridos"
              valor={String(jogador.gols_sofridos)}
              icone={ShieldAlert}
            />
            <StatCard
              rotulo="Total de defesas difíceis"
              valor={String(jogador.defesas_dificeis)}
              icone={Hand}
            />
          </>
        )}
      </div>

      <p className="mt-4 rounded-xl border bg-card px-4 py-3 text-sm shadow-card">
        <span className="text-muted-foreground">Quilômetros na última partida: </span>
        <strong className="tabular-nums">
          {ultima ? `${formatKm(ultima.km_percorridos)} (${formatData(ultima.data_partida)})` : "—"}
        </strong>
        <span className="text-muted-foreground"> · Partidas disputadas: </span>
        <strong className="tabular-nums">{jogador.partidas}</strong>
      </p>

      <FinanceiroJogador jogadorId={id} />

      {historico.length >= 2 && (
        <section className="mt-8">
          <h2 className="mb-3 text-3xl font-bold uppercase">Evolução</h2>
          <ClientOnly fallback={<div className="h-72 rounded-xl border bg-card" />}>
            <Graficos historico={historico} goleiro={goleiro} />
          </ClientOnly>
        </section>
      )}

      <section className="mt-8">
        <h2 className="mb-3 text-3xl font-bold uppercase">Histórico de partidas</h2>
        {historico.length === 0 ? (
          <p className="rounded-xl border bg-card p-8 text-center text-muted-foreground">
            Este jogador ainda não tem partidas registradas.
          </p>
        ) : (
          <div className="rounded-xl border bg-card shadow-card">
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Partida</TableHead>
                  <TableHead className="text-right">Gols</TableHead>
                  <TableHead className="text-right">Assist.</TableHead>
                  <TableHead className="text-right">Faltas</TableHead>
                  <TableHead className="text-right">Km</TableHead>
                  {goleiro && (
                    <>
                      <TableHead className="text-right">Gols sofridos</TableHead>
                      <TableHead className="text-right">Defesas difíceis</TableHead>
                    </>
                  )}
                </TableRow>
              </TableHeader>
              <TableBody>
                {historico.map((h) => (
                  <TableRow key={h.partida_id}>
                    <TableCell>
                      <Link
                        to="/partidas/$id"
                        params={{ id: h.partida_id }}
                        className="font-medium hover:underline"
                      >
                        {formatData(h.data_partida)}
                      </Link>
                      {h.descricao && (
                        <span className="block text-xs text-muted-foreground">{h.descricao}</span>
                      )}
                    </TableCell>
                    <TableCell className="text-right tabular-nums">{h.gols}</TableCell>
                    <TableCell className="text-right tabular-nums">{h.assistencias}</TableCell>
                    <TableCell className="text-right tabular-nums">{h.faltas}</TableCell>
                    <TableCell className="whitespace-nowrap text-right tabular-nums">
                      {formatKm(h.km_percorridos)}
                    </TableCell>
                    {goleiro && (
                      <>
                        <TableCell className="text-right tabular-nums">{h.gols_sofridos}</TableCell>
                        <TableCell className="text-right tabular-nums">
                          {h.defesas_dificeis}
                        </TableCell>
                      </>
                    )}
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </div>
        )}
      </section>
    </main>
  );
}