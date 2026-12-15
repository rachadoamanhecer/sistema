import { LovableMark } from "@lovable.dev/cloud-auth-js/react";
import { Link, createFileRoute, useNavigate } from "@tanstack/react-router";
import { useState } from "react";
import { toast } from "sonner";

import { BrandMark } from "@/components/brand-mark";
import { Button } from "@/components/ui/button";
import { useAuth, useSignOut } from "@/hooks/use-auth";
import { lovable } from "@/integrations/lovable";
import { supabase } from "@/integrations/supabase/client";

export const Route = createFileRoute("/auth")({
  head: () => ({
    meta: [
      { title: "Entrar — Racha do Amanhecer" },
      { name: "description", content: "Entre para fazer seu cadastro de jogador no Racha do Amanhecer." },
      { property: "og:title", content: "Entrar — Racha do Amanhecer" },
      { property: "og:description", content: "Entre para fazer seu cadastro de jogador no Racha do Amanhecer." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
      { name: "robots", content: "noindex" },
    ],
  }),
  component: Auth,
});

function GoogleLogo() {
  return (
    <svg
      xmlns="http://www.w3.org/2000/svg"
      viewBox="0 0 24 24"
      aria-hidden="true"
      className="size-[18px]"
    >
      <path
        fill="#4285F4"
        d="M23.49 12.27c0-.79-.07-1.54-.19-2.27H12v4.51h6.47c-.29 1.48-1.14 2.73-2.4 3.58v3h3.86c2.26-2.09 3.56-5.17 3.56-8.82z"
      />
      <path
        fill="#34A853"
        d="M12 24c3.24 0 5.95-1.08 7.93-2.91l-3.86-3c-1.08.72-2.45 1.16-4.07 1.16-3.13 0-5.78-2.11-6.73-4.96H1.29v3.09C3.26 21.3 7.31 24 12 24z"
      />
      <path
        fill="#FBBC05"
        d="M5.27 14.29c-.25-.72-.38-1.49-.38-2.29s.14-1.57.38-2.29V6.62H1.29C.47 8.24 0 10.06 0 12s.47 3.76 1.29 5.38l3.98-3.09z"
      />
      <path
        fill="#EA4335"
        d="M12 4.75c1.77 0 3.35.61 4.6 1.8l3.42-3.42C17.95 1.19 15.24 0 12 0 7.31 0 3.26 2.7 1.29 6.62l3.98 3.09c.95-2.85 3.6-4.96 6.73-4.96z"
      />
    </svg>
  );
}

function Auth() {
  const navigate = useNavigate();
  const { email, isAdmin } = useAuth();
  const sair = useSignOut();
  const [entrando, setEntrando] = useState(false);

  async function entrar(provedor: "google" | "lovable") {
    setEntrando(true);
    try {
      const result = await lovable.auth.signInWithOAuth(provedor, {
        redirect_uri: window.location.origin,
      });
      if (result.error) {
        toast.error("Não foi possível entrar. Tente novamente.");
        return;
      }
      if (result.redirected) return;
      const { data: admin } = await supabase.rpc("registrar_acesso");
      await navigate({ to: admin === true ? "/admin" : "/meu-cadastro" });
    } finally {
      setEntrando(false);
    }
  }

  return (
    <main className="mx-auto flex max-w-sm flex-col items-center px-4 py-16 text-center">
      <BrandMark className="size-24" />
      <h1 className="mt-4 text-4xl font-bold uppercase leading-none">Entrar</h1>

      {email ? (
        <>
          <p className="mt-3 text-sm text-muted-foreground">
            Você entrou como <strong className="text-foreground">{email}</strong>.

          </p>
          <div className="mt-6 grid w-full gap-2">
            {isAdmin && (
              <Button asChild>
                <Link to="/admin">Ir para a Administração</Link>
              </Button>
            )}
            <Button asChild variant={isAdmin ? "outline" : "default"}>
              <Link to="/meu-cadastro">Meu cadastro de jogador</Link>
            </Button>
            <Button variant="outline" onClick={() => void sair()}>
              Sair
            </Button>
          </div>
        </>
      ) : (
        <>
          <p className="mt-3 text-sm text-muted-foreground">
            Jogadores entram para fazer o próprio cadastro, com foto. O administrador entra para
            lançar as partidas. Para consultar jogadores e rankings não é preciso entrar.
          </p>
          <div className="mt-6 grid w-full gap-2">
            <Button
              type="button"
              variant="outline"
              className="google-btn h-11 gap-2.5 px-3"
              disabled={entrando}
              onClick={() => void entrar("google")}
            >
              <GoogleLogo />
              Continuar com Google
            </Button>
            <Button
              type="button"
              variant="outline"
              className="h-11 gap-2.5 px-3"
              disabled={entrando}
              onClick={() => void entrar("lovable")}
            >
              <LovableMark className="size-[18px]" />
              Continuar com Lovable
            </Button>
          </div>
        </>
      )}
    </main>
  );
}