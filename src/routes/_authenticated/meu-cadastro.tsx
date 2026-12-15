import { useMutation, useQueryClient } from "@tanstack/react-query";
import { Link, createFileRoute, useRouter } from "@tanstack/react-router";
import { useState } from "react";
import { toast } from "sonner";

import { JogadorCampos } from "@/components/jogador-campos";
import { PageHeader, RouteError, RouteNotFound } from "@/components/route-states";
import { Button } from "@/components/ui/button";
import { useSignOut } from "@/hooks/use-auth";
import { supabase } from "@/integrations/supabase/client";
import { BUCKET_FOTOS, salvarJogador } from "@/lib/jogador-cadastro";
import { validarCadastro, type CadastroDados, type CadastroValores } from "@/lib/racha";
import { RACHA_KEY } from "@/lib/racha-queries";

export const Route = createFileRoute("/_authenticated/meu-cadastro")({
  // O cadastro ligado a conta de quem entrou (cada conta tem no maximo um).
  loader: async ({ context }) => {
    const { data, error } = await supabase
      .from("jogadores")
      .select("id, nome, apelido, posicao, numero_camisa, pe_preferido, foto_path, ativo")
      .eq("user_id", context.userId)
      .maybeSingle();
    if (error) throw new Error(error.message);
    let fotoUrl: string | null = null;
    if (data?.foto_path) {
      const assinada = await supabase.storage
        .from(BUCKET_FOTOS)
        .createSignedUrl(data.foto_path, 3600);
      fotoUrl = assinada.data?.signedUrl ?? null;
    }
    return { cadastro: data, fotoUrl };
  },
  head: () => ({
    meta: [
      { title: "Meu cadastro — Racha do Amanhecer" },
      { name: "description", content: "Cadastro de jogador do Racha do Amanhecer, com foto." },
      { property: "og:title", content: "Meu cadastro — Racha do Amanhecer" },
      {
        property: "og:description",
        content: "Cadastro de jogador do Racha do Amanhecer, com foto.",
      },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
      { name: "robots", content: "noindex" },
    ],
  }),
  component: MeuCadastro,
  errorComponent: RouteError,
  notFoundComponent: RouteNotFound,
});

function MeuCadastro() {
  const { cadastro } = Route.useLoaderData();
  return <Formulario key={cadastro?.id ?? "novo"} />;
}

function Formulario() {
  const { cadastro, fotoUrl } = Route.useLoaderData();
  const { email } = Route.useRouteContext();
  const router = useRouter();
  const queryClient = useQueryClient();
  const sair = useSignOut();
  const [valores, setValores] = useState<CadastroValores>({
    nome: cadastro?.nome ?? "",
    apelido: cadastro?.apelido ?? "",
    posicao: cadastro?.posicao ?? "",
    numero_camisa: cadastro?.numero_camisa?.toString() ?? "",
    pe_preferido: cadastro?.pe_preferido ?? "",
  });
  const [foto, setFoto] = useState<File | null>(null);

  const salvar = useMutation({
    mutationFn: (dados: CadastroDados) =>
      salvarJogador({
        id: cadastro?.id ?? null,
        dados,
        foto,
        fotoPathAtual: cadastro?.foto_path ?? null,
        vincularConta: true,
      }),
    onSuccess: async () => {
      setFoto(null);
      await queryClient.invalidateQueries({ queryKey: RACHA_KEY });
      await router.invalidate();
      toast.success(cadastro ? "Cadastro atualizado." : "Cadastro feito. Bem-vindo ao racha!");
    },
    onError: () => toast.error("Não foi possível salvar o cadastro."),
  });

  return (
    <main className="mx-auto max-w-2xl px-4 py-8">
      <PageHeader
        titulo="Meu cadastro"
        descricao={
          cadastro
            ? `Você entrou como ${email}. Altere seus dados quando quiser.`
            : `Você entrou como ${email}. Preencha seus dados para entrar na lista de jogadores.`
        }
      >
        <Button variant="outline" onClick={() => void sair()}>
          Sair
        </Button>
      </PageHeader>

      {cadastro && !cadastro.ativo && (
        <p className="mb-4 rounded-xl border bg-secondary px-4 py-3 text-sm">
          Seu cadastro está inativo. Fale com o administrador para reativá-lo.
        </p>
      )}

      <form
        className="grid gap-5 rounded-xl border bg-card p-5 shadow-card"
        onSubmit={(e) => {
          e.preventDefault();
          const r = validarCadastro(valores);
          if ("erro" in r) toast.error(r.erro);
          else salvar.mutate(r.dados);
        }}
      >
        <JogadorCampos
          valores={valores}
          onChange={setValores}
          fotoAtual={fotoUrl}
          foto={foto}
          onFoto={setFoto}
        />
        <div className="flex flex-wrap justify-end gap-2">
          {cadastro && (
            <Button asChild type="button" variant="outline">
              <Link to="/jogadores/$id" params={{ id: cadastro.id }}>
                Ver meu perfil
              </Link>
            </Button>
          )}
          <Button type="submit" disabled={salvar.isPending}>
            {salvar.isPending ? "Salvando..." : cadastro ? "Salvar alterações" : "Fazer meu cadastro"}
          </Button>
        </div>
      </form>

      <p className="mt-4 text-sm text-muted-foreground">
        Gols, assistências e demais números são lançados pelo administrador a cada partida.
      </p>
    </main>
  );
}