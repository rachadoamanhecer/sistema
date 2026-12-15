import { useMutation, useQueryClient } from "@tanstack/react-query";
import { Link, createFileRoute, useNavigate } from "@tanstack/react-router";
import { useState } from "react";
import { toast } from "sonner";

import { PageHeader, RouteError, RouteNotFound } from "@/components/route-states";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
  AlertDialogTrigger,
} from "@/components/ui/alert-dialog";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { supabase } from "@/integrations/supabase/client";
import {
  ehGoleiro,
  parseInteiro,
  parseKm,
  type Lancamento,
  type PartidaDetalhe,
} from "@/lib/racha";
import { RACHA_KEY, partidaQuery, resumoQuery } from "@/lib/racha-queries";

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

export const Route = createFileRoute("/_authenticated/_admin/registrar-partida")({
  validateSearch: (s: Record<string, unknown>): { partida?: string } => {
    const p = s["partida"];
    return typeof p === "string" && UUID.test(p) ? { partida: p } : {};
  },
  loaderDeps: ({ search }) => ({ partida: search.partida }),
  // Sempre busca dados novos: o formulario nasce do que esta gravado agora.
  loader: async ({ context, deps }) => {
    const [resumo, partida] = await Promise.all([
      context.queryClient.fetchQuery(resumoQuery),
      deps.partida ? context.queryClient.fetchQuery(partidaQuery(deps.partida)) : null,
    ]);
    return { jogadores: resumo.jogadores, partida };
  },
  head: () => ({
    meta: [
      { title: "Registrar Partida — Racha do Amanhecer" },
      { name: "description", content: "Lançamento das estatísticas da partida semanal." },
      { property: "og:title", content: "Registrar Partida — Racha do Amanhecer" },
      { property: "og:description", content: "Lançamento das estatísticas da partida semanal." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
      { name: "robots", content: "noindex" },
    ],
  }),
  component: RegistrarPartida,
  errorComponent: RouteError,
  notFoundComponent: RouteNotFound,
});

type Campo = "gols" | "assistencias" | "faltas" | "km_percorridos" | "gols_sofridos" | "defesas_dificeis";

const CAMPOS_LINHA: { campo: Campo; rotulo: string }[] = [
  { campo: "gols", rotulo: "Gols" },
  { campo: "assistencias", rotulo: "Assistências" },
  { campo: "faltas", rotulo: "Faltas" },
  { campo: "km_percorridos", rotulo: "Km" },
];
const CAMPOS_GOLEIRO: { campo: Campo; rotulo: string }[] = [
  { campo: "gols_sofridos", rotulo: "Gols sofridos" },
  { campo: "defesas_dificeis", rotulo: "Defesas difíceis" },
];

interface Linha {
  participou: boolean;
  valores: Record<Campo, string>;
}

interface JogadorLinha {
  id: string;
  nome: string;
  posicao: string;
}

const VAZIA: Record<Campo, string> = {
  gols: "",
  assistencias: "",
  faltas: "",
  km_percorridos: "",
  gols_sofridos: "",
  defesas_dificeis: "",
};

function hoje(): string {
  const d = new Date();
  const p = (n: number) => String(n).padStart(2, "0");
  return `${d.getFullYear()}-${p(d.getMonth() + 1)}-${p(d.getDate())}`;
}

function RegistrarPartida() {
  const { jogadores, partida } = Route.useLoaderData();

  // Jogadores ativos, mais quem ja esta lancado nesta partida (mesmo se hoje inativo).
  const lancados = new Set(partida?.lancamentos.map((l) => l.jogador_id));
  const lista: JogadorLinha[] = jogadores
    .filter((j) => j.ativo || lancados.has(j.id))
    .sort((a, b) => a.nome.localeCompare(b.nome, "pt-BR"));

  return <Formulario key={partida?.id ?? "nova"} jogadores={lista} partida={partida} />;
}

function Formulario({
  jogadores,
  partida,
}: {
  jogadores: JogadorLinha[];
  partida: PartidaDetalhe | null;
}) {
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const [data, setData] = useState(partida?.data_partida ?? hoje);
  const [descricao, setDescricao] = useState(partida?.descricao ?? "");
  const [erros, setErros] = useState<Set<string>>(new Set());
  const [linhas, setLinhas] = useState<Record<string, Linha>>(() => {
    const inicial: Record<string, Linha> = {};
    for (const j of jogadores) inicial[j.id] = { participou: false, valores: { ...VAZIA } };
    for (const l of partida?.lancamentos ?? []) {
      inicial[l.jogador_id] = {
        participou: true,
        valores: {
          gols: String(l.gols),
          assistencias: String(l.assistencias),
          faltas: String(l.faltas),
          km_percorridos: String(l.km_percorridos).replace(".", ","),
          gols_sofridos: String(l.gols_sofridos),
          defesas_dificeis: String(l.defesas_dificeis),
        },
      };
    }
    return inicial;
  });

  const linhaDe = (id: string): Linha => linhas[id] ?? { participou: false, valores: { ...VAZIA } };
  const participantes = jogadores.filter((j) => linhaDe(j.id).participou);

  function alterar(id: string, mudanca: Partial<Linha>) {
    setLinhas((atual) => ({ ...atual, [id]: { ...linhaDe(id), ...mudanca } }));
  }

  function marcarTodos(participou: boolean) {
    setLinhas((atual) => {
      const novo: Record<string, Linha> = {};
      for (const j of jogadores) {
        novo[j.id] = { ...(atual[j.id] ?? { valores: { ...VAZIA } }), participou };
      }
      return novo;
    });
  }

  const salvar = useMutation({
    mutationFn: async (estatisticas: Lancamento[]) => {
      const { data: id, error } = await supabase.rpc("salvar_partida", {
        // Sem id o banco cria uma partida nova; os tipos gerados nao marcam o parametro como opcional.
        _partida_id: (partida?.id ?? null) as unknown as string,
        _data_partida: data,
        _descricao: descricao,
        _estatisticas: estatisticas.map((e) => ({ ...e })),
      });
      if (error) throw error;
      return id;
    },
    onSuccess: async (id) => {
      await queryClient.invalidateQueries({ queryKey: RACHA_KEY });
      toast.success("Partida salva. Totais e rankings atualizados.");
      await navigate({ to: "/partidas/$id", params: { id } });
    },
    onError: () => toast.error("Não foi possível salvar a partida."),
  });

  const excluir = useMutation({
    mutationFn: async (id: string) => {
      const { error } = await supabase.from("partidas").delete().eq("id", id);
      if (error) throw error;
    },
    onSuccess: async () => {
      await queryClient.invalidateQueries({ queryKey: RACHA_KEY });
      toast.success("Partida excluída.");
      await navigate({ to: "/partidas" });
    },
    onError: () => toast.error("Não foi possível excluir a partida."),
  });

  function enviar() {
    if (!data) {
      toast.error("Informe a data da partida.");
      return;
    }
    if (participantes.length === 0) {
      toast.error("Selecione ao menos um jogador participante.");
      return;
    }
    const novosErros = new Set<string>();
    const estatisticas: Lancamento[] = participantes.map((j) => {
      const { valores } = linhaDe(j.id);
      const ler = (campo: Campo) => {
        const usado = ehGoleiro(j.posicao) || !CAMPOS_GOLEIRO.some((c) => c.campo === campo);
        if (!usado) return 0;
        const n = campo === "km_percorridos" ? parseKm(valores[campo]) : parseInteiro(valores[campo]);
        if (n === null) novosErros.add(`${j.id}:${campo}`);
        return n ?? 0;
      };
      return {
        jogador_id: j.id,
        gols: ler("gols"),
        assistencias: ler("assistencias"),
        faltas: ler("faltas"),
        km_percorridos: ler("km_percorridos"),
        gols_sofridos: ler("gols_sofridos"),
        defesas_dificeis: ler("defesas_dificeis"),
      };
    });
    setErros(novosErros);
    if (novosErros.size > 0) {
      toast.error(
        "Revise os campos em vermelho: use números sem sinal de menos; só os quilômetros aceitam vírgula.",
      );
      return;
    }
    salvar.mutate(estatisticas);
  }

  return (
    <main className="mx-auto max-w-6xl px-4 py-8">
      <PageHeader
        titulo={partida ? "Editar Partida" : "Registrar Partida"}
        descricao="Marque quem jogou e preencha os números. Campo vazio vale zero."
      >
        {partida && (
          <AlertDialog>
            <AlertDialogTrigger asChild>
              <Button variant="outline" className="text-destructive">
                Excluir partida
              </Button>
            </AlertDialogTrigger>
            <AlertDialogContent>
              <AlertDialogHeader>
                <AlertDialogTitle>Excluir esta partida?</AlertDialogTitle>
                <AlertDialogDescription>
                  Todos os lançamentos desta partida serão removidos e os totais recalculados. Esta
                  ação não pode ser desfeita.
                </AlertDialogDescription>
              </AlertDialogHeader>
              <AlertDialogFooter>
                <AlertDialogCancel>Cancelar</AlertDialogCancel>
                <AlertDialogAction onClick={() => excluir.mutate(partida.id)}>
                  Excluir
                </AlertDialogAction>
              </AlertDialogFooter>
            </AlertDialogContent>
          </AlertDialog>
        )}
      </PageHeader>

      <form
        noValidate
        onSubmit={(e) => {
          e.preventDefault();
          enviar();
        }}
      >
        <div className="grid gap-4 rounded-xl border bg-card p-4 shadow-card sm:grid-cols-[12rem_minmax(0,1fr)]">
          <div className="grid gap-1.5">
            <Label htmlFor="data-partida">Data da partida</Label>
            <Input
              id="data-partida"
              type="date"
              value={data}
              onChange={(e) => setData(e.target.value)}
            />
          </div>
          <div className="grid gap-1.5">
            <Label htmlFor="descricao-partida">Descrição (opcional)</Label>
            <Input
              id="descricao-partida"
              value={descricao}
              maxLength={300}
              placeholder="Ex.: Racha de sábado"
              onChange={(e) => setDescricao(e.target.value)}
            />
          </div>
        </div>

        <div className="mb-3 mt-8 flex flex-wrap items-end justify-between gap-3">
          <h2 className="text-3xl font-bold uppercase leading-none">
            Jogadores{" "}
            <span className="text-lg text-muted-foreground">
              ({participantes.length} de {jogadores.length})
            </span>
          </h2>
          <div className="flex gap-2">
            <Button type="button" variant="outline" size="sm" onClick={() => marcarTodos(true)}>
              Marcar todos
            </Button>
            <Button type="button" variant="outline" size="sm" onClick={() => marcarTodos(false)}>
              Desmarcar todos
            </Button>
          </div>
        </div>

        {jogadores.length === 0 ? (
          <p className="rounded-xl border bg-card p-10 text-center text-muted-foreground">
            Cadastre os jogadores na{" "}
            <Link to="/admin" className="font-medium text-foreground underline decoration-primary decoration-2">
              Administração
            </Link>{" "}
            antes de registrar uma partida.
          </p>
        ) : (
          <ul className="grid gap-2">
            {jogadores.map((j) => {
              const linha = linhaDe(j.id);
              const campos = ehGoleiro(j.posicao)
                ? [...CAMPOS_LINHA, ...CAMPOS_GOLEIRO]
                : CAMPOS_LINHA;
              return (
                <li
                  key={j.id}
                  className={`grid gap-3 rounded-xl border bg-card p-3 lg:grid-cols-[minmax(0,15rem)_minmax(0,1fr)] lg:items-center ${
                    linha.participou ? "border-primary/60 shadow-card" : ""
                  }`}
                >
                  <label className="flex min-w-0 cursor-pointer items-center gap-3">
                    <Checkbox
                      checked={linha.participou}
                      aria-label={`${j.nome} participou`}
                      onCheckedChange={(v) => alterar(j.id, { participou: v === true })}
                    />
                    <span className="min-w-0">
                      <span className="block truncate font-medium">{j.nome}</span>
                      <Badge variant={ehGoleiro(j.posicao) ? "default" : "secondary"}>
                        {j.posicao}
                      </Badge>
                    </span>
                  </label>
                  <div className="grid grid-cols-2 gap-2 sm:grid-cols-3 md:grid-cols-6">
                    {campos.map(({ campo, rotulo }) => {
                      const invalido = erros.has(`${j.id}:${campo}`);
                      return (
                        <label key={campo} className="grid gap-1 text-xs text-muted-foreground">
                          {rotulo}
                          <Input
                            aria-label={`${rotulo} de ${j.nome}`}
                            aria-invalid={invalido}
                            inputMode={campo === "km_percorridos" ? "decimal" : "numeric"}
                            placeholder="0"
                            disabled={!linha.participou}
                            value={linha.valores[campo]}
                            className={`h-10 text-base tabular-nums text-foreground ${
                              invalido ? "border-destructive ring-1 ring-destructive" : ""
                            }`}
                            onChange={(e) =>
                              alterar(j.id, {
                                valores: { ...linha.valores, [campo]: e.target.value },
                              })
                            }
                          />
                        </label>
                      );
                    })}
                  </div>
                </li>
              );
            })}
          </ul>
        )}

        <div className="sticky bottom-0 -mx-4 mt-6 flex flex-wrap items-center justify-end gap-2 border-t bg-background/95 px-4 py-3">
          <Button asChild type="button" variant="outline">
            <Link to="/partidas">Cancelar</Link>
          </Button>
          <Button type="submit" disabled={salvar.isPending || jogadores.length === 0}>
            {salvar.isPending ? "Salvando..." : "Salvar partida"}
          </Button>
        </div>
      </form>
    </main>
  );
}