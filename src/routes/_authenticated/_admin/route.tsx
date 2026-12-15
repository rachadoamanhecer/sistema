import { Link, Outlet, createFileRoute } from "@tanstack/react-router";

import { Button } from "@/components/ui/button";

// Telas so do administrador. O banco tambem recusa gravacoes de quem nao e administrador.
export const Route = createFileRoute("/_authenticated/_admin")({
  component: AreaAdmin,
});

function AreaAdmin() {
  const { isAdmin, email } = Route.useRouteContext();

  if (!isAdmin) {
    return (
      <main className="mx-auto max-w-md px-4 py-20 text-center">
        <h1 className="text-3xl font-bold uppercase">Acesso restrito</h1>
        <p className="mt-2 text-sm text-muted-foreground">
          A conta {email} não é a do administrador. Você pode fazer o seu cadastro de jogador e
          consultar partidas e rankings normalmente.
        </p>
        <Button asChild className="mt-6">
          <Link to="/meu-cadastro">Meu cadastro</Link>
        </Button>
      </main>
    );
  }

  return <Outlet />;
}