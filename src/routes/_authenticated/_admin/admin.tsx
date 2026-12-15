import { useMutation, useQueryClient, useSuspenseQuery } from "@tanstack/react-query";
import { Link, createFileRoute } from "@tanstack/react-router";
import { Pencil, Plus, Trash2 } from "lucide-react";
import { useState } from "react";
import { toast } from "sonner";

import { JogadorAvatar } from "@/components/jogador-avatar";
import { JogadorDialog } from "@/components/jogador-dialog";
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
} from "@/components/ui/alert-dialog";
import { Button } from "@/components/ui/button";
import { Switch } from "@/components/ui/switch";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { useSignOut } from "@/hooks/use-auth";
import { supabase } from "@/integrations/supabase/client";
import type { JogadorTotais } from "@/lib/racha";
import { RACHA_KEY, resumoQuery } from "@/lib/racha-queries";

export const Route = createFileRoute("/_authenticated/_admin/admin")({
  loader: ({ context }) => context.queryClient.ensureQueryData(resumoQuery),
  head: () => ({
    meta: [
      { title: "Administração — Racha do Amanhecer" },
      { name: "description", content: "Cadastro de jogadores e lançamentos do Racha do Amanhecer." },
      { property: "og:title", content: "Administração — Racha do Amanhecer" },
      {
        property: "og:description",
        content: "Cadastro de jogadores e lançamentos do Racha do Amanhecer.",
      },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
      { name: "robots", content: "noindex" },
    ],
  }),
  component: Admin,
  errorComponent: RouteError,
  notFoundComponent: RouteNotFound,
});

type Dialogo = { tipo: "novo" } | { tipo: "editar"; jogador: JogadorTotais } | null;

function Admin() {
  const { email } = Route.useRouteContext();
  const { data } = useSuspenseQuery(resumoQuery);
  const queryClient = useQueryClient();
  const sair = useSignOut();
  const [dialogo, setDialogo] = useState<Dialogo>(null);
  const [excluir, setExcluir] = useState<JogadorTotais | null>(null);

  const alternarAtivo = useMutation({
    mutationFn: async (v: { id: string; ativo: boolean }) => {
      const { error } = await supabase.from("jogadores").update({ ativo: v.ativo }).eq("id", v.id);
      if (error) throw error;
    },
    onSuccess: async (_d, v) => {
      await queryClient.invalidateQueries({ queryKey: RACHA_KEY });
      toast.success(v.ativo ? "Jogador reativado." : "Jogador inativado.");
    },
    onError: () => toast.error("Não foi possível alterar o status."),
  });

  const excluirJogador = useMutation({
    mutationFn: async (id: string) => {
      const { error } = await supabase.from("jogadores").delete().eq("id", id);
      if (error) throw error;
    },
    onSuccess: async () => {
      await queryClient.invalidateQueries({ queryKey: RACHA_KEY });
      toast.success("Jogador excluído.");
    },
    onError: (error: { code?: string }) =>
      toast.error(
        error.code === "23503"
          ? "Este jogador tem partidas ou pagamentos registrados. Para preservar o histórico, inative-o."
          : "Não foi possível excluir o jogador.",
      ),
  });

  const jogadores = [...data.jogadores].sort((a, b) => a.nome.localeCompare(b.nome, "pt-BR"));

  return (
    <main className="mx-auto max-w-5xl px-4 py-8">
      <PageHeader titulo="Administração" descricao={`Você entrou como ${email}.`}>
        <div className="flex flex-wrap gap-2">
          <Button asChild>
            <Link to="/registrar-partida">Registrar partida</Link>
          </Button>
          <Button variant="outline" onClick={() => void sair()}>
            Sair
          </Button>
        </div>
      </PageHeader>

      <div className="mb-3 flex items-center justify-between gap-3">
        <h2 className="text-3xl font-bold uppercase">Jogadores</h2>
        <Button variant="secondary" onClick={() => setDialogo({ tipo: "novo" })}>
          <Plus className="size-4" aria-hidden="true" />
          Cadastrar jogador
        </Button>
      </div>

      {jogadores.length === 0 ? (
        <p className="rounded-xl border bg-card p-10 text-center text-muted-foreground">
          Nenhum jogador cadastrado. Comece cadastrando os jogadores do racha.
        </p>
      ) : (
        <div className="rounded-xl border bg-card shadow-card">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Nome</TableHead>
                <TableHead>Posição</TableHead>
                <TableHead className="text-right">Partidas</TableHead>
                <TableHead>Ativo</TableHead>
                <TableHead className="text-right">Ações</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {jogadores.map((j) => (
                <TableRow key={j.id}>
                  <TableCell className="font-medium">
                    <span className="flex items-center gap-2">
                      <JogadorAvatar nome={j.nome} foto={j.foto_url} className="size-8 text-xs" />
                      {j.nome}
                    </span>
                  </TableCell>
                  <TableCell className="whitespace-nowrap text-muted-foreground">
                    {j.posicao}
                  </TableCell>
                  <TableCell className="text-right tabular-nums">{j.partidas}</TableCell>
                  <TableCell>
                    <Switch
                      checked={j.ativo}
                      aria-label={`${j.nome} ativo`}
                      disabled={alternarAtivo.isPending}
                      onCheckedChange={(ativo) => alternarAtivo.mutate({ id: j.id, ativo })}
                    />
                  </TableCell>
                  <TableCell className="whitespace-nowrap text-right">
                    <Button
                      variant="ghost"
                      size="icon"
                      aria-label={`Editar ${j.nome}`}
                      onClick={() => setDialogo({ tipo: "editar", jogador: j })}
                    >
                      <Pencil className="size-4" aria-hidden="true" />
                    </Button>
                    <Button
                      variant="ghost"
                      size="icon"
                      aria-label={`Excluir ${j.nome}`}
                      onClick={() => setExcluir(j)}
                    >
                      <Trash2 className="size-4 text-destructive" aria-hidden="true" />
                    </Button>
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </div>
      )}

      <p className="mt-4 text-sm text-muted-foreground">
        Para corrigir uma partida antiga, abra-a no{" "}
        <Link to="/partidas" className="font-medium text-foreground underline decoration-primary decoration-2">
          Histórico de Partidas
        </Link>{" "}
        e toque em “Editar lançamentos”.
      </p>

      {dialogo && (
        <JogadorDialog
          key={dialogo.tipo === "editar" ? dialogo.jogador.id : "novo"}
          jogador={dialogo.tipo === "editar" ? dialogo.jogador : null}
          onClose={() => setDialogo(null)}
        />
      )}

      <AlertDialog open={excluir !== null} onOpenChange={(aberto) => !aberto && setExcluir(null)}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Excluir {excluir?.nome}?</AlertDialogTitle>
            <AlertDialogDescription>
              Só é possível excluir quem nunca jogou e não tem pagamento confirmado. Os demais
              devem ser inativados para manter o histórico.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Cancelar</AlertDialogCancel>
            <AlertDialogAction
              onClick={() => {
                if (excluir) excluirJogador.mutate(excluir.id);
                setExcluir(null);
              }}
            >
              Excluir
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </main>
  );
}