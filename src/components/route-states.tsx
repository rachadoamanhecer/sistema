import { Link, useRouter, type ErrorComponentProps } from "@tanstack/react-router";

import { Button } from "@/components/ui/button";

export function RouteError({ reset }: ErrorComponentProps) {
  const router = useRouter();
  return (
    <main className="mx-auto max-w-md px-4 py-20 text-center">
      <h1 className="text-3xl font-bold uppercase">Não foi possível carregar</h1>
      <p className="mt-2 text-sm text-muted-foreground">
        Algo deu errado ao buscar os dados. Tente novamente.
      </p>
      <Button
        className="mt-6"
        onClick={() => {
          void router.invalidate();
          reset();
        }}
      >
        Tentar novamente
      </Button>
    </main>
  );
}

export function RouteNotFound() {
  return (
    <main className="mx-auto max-w-md px-4 py-20 text-center">
      <h1 className="text-3xl font-bold uppercase">Não encontrado</h1>
      <p className="mt-2 text-sm text-muted-foreground">
        Este registro não existe ou foi removido.
      </p>
      <Button asChild className="mt-6">
        <Link to="/">Voltar ao Dashboard</Link>
      </Button>
    </main>
  );
}

export function PageHeader({
  titulo,
  descricao,
  avatar,
  children,
}: {
  titulo: string;
  descricao?: string;
  avatar?: React.ReactNode;
  children?: React.ReactNode;
}) {
  return (
    <div className="mb-6 flex flex-wrap items-end justify-between gap-3">
      <div className="flex min-w-0 items-center gap-4">
        {avatar}
        <div className="min-w-0">
          <h1 className="text-4xl font-bold uppercase leading-none">{titulo}</h1>
          {descricao && <p className="mt-1.5 text-sm text-muted-foreground">{descricao}</p>}
        </div>
      </div>
      {children}
    </div>
  );
}