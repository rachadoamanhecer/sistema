import { Link } from "@tanstack/react-router";

import { BrandMark } from "@/components/brand-mark";
import { useAuth } from "@/hooks/use-auth";

const linkClass =
  "whitespace-nowrap rounded-full px-3 py-1.5 text-sm font-medium text-foreground transition-colors hover:bg-secondary";
const activeProps = { className: "bg-primary text-primary-foreground hover:bg-primary" };

export function SiteHeader() {
  const { isAdmin, email } = useAuth();

  return (
    <header className="sticky top-0 z-40 border-b bg-background text-foreground">
      <div className="mx-auto flex max-w-6xl flex-col gap-2 px-4 py-3 lg:flex-row lg:items-center lg:justify-between">
        <Link to="/" className="flex min-w-0 items-center gap-3">
          <BrandMark className="size-14 shrink-0" />
          <span className="min-w-0">
            <span className="block truncate font-display text-2xl font-bold uppercase leading-none tracking-wide">
              Racha do Amanhecer
            </span>
            <span className="block text-xs text-muted-foreground">
              Jogadores, partidas e rankings
            </span>
          </span>
        </Link>
        <nav aria-label="Principal" className="-mx-4 flex gap-1 overflow-x-auto px-4 lg:mx-0 lg:px-0">
          <Link to="/" className={linkClass} activeProps={activeProps} activeOptions={{ exact: true }}>
            Dashboard
          </Link>
          <Link to="/jogadores" className={linkClass} activeProps={activeProps}>
            Jogadores
          </Link>
          {isAdmin && (
            <Link to="/registrar-partida" className={linkClass} activeProps={activeProps}>
              Registrar Partida
            </Link>
          )}
          <Link to="/partidas" className={linkClass} activeProps={activeProps}>
            Histórico de Partidas
          </Link>
          <Link to="/rankings" className={linkClass} activeProps={activeProps}>
            Rankings
          </Link>
          <Link to="/meu-cadastro" className={linkClass} activeProps={activeProps}>
            Meu cadastro
          </Link>
          {(isAdmin || !email) && (
            <Link to="/admin" className={linkClass} activeProps={activeProps}>
              Administração
            </Link>
          )}
        </nav>
      </div>
    </header>
  );
}