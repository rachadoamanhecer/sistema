import { Link } from "@tanstack/react-router";
import type { LucideIcon } from "lucide-react";

import { JogadorAvatar } from "@/components/jogador-avatar";

export interface PodiumEntry {
  id: string;
  nome: string;
  posicao: string;
  foto: string | null;
  valor: number;
  detalhe?: string | undefined;
}

const LUGARES = [
  { rotulo: "2º", medalha: "bg-silver", altura: "h-16", nome: "Prata" },
  { rotulo: "1º", medalha: "bg-gold", altura: "h-24", nome: "Ouro" },
  { rotulo: "3º", medalha: "bg-bronze", altura: "h-11", nome: "Bronze" },
] as const;

export function Podium({
  titulo,
  unidade,
  icone: Icone,
  entradas,
  vazio,
}: {
  titulo: string;
  unidade: string;
  icone: LucideIcon;
  entradas: PodiumEntry[];
  vazio: string;
}) {
  // Ordem visual do podio: 2º, 1º, 3º.
  const ordem = [entradas[1], entradas[0], entradas[2]];

  return (
    <section className="flex flex-col rounded-xl border bg-card p-5 shadow-card">
      <header className="mb-4 flex items-center gap-2">
        <span className="inline-flex size-8 items-center justify-center rounded-lg bg-primary text-primary-foreground">
          <Icone className="size-4" aria-hidden="true" />
        </span>
        <h2 className="text-2xl font-bold uppercase leading-none">{titulo}</h2>
      </header>

      {entradas.length === 0 ? (
        <p className="flex flex-1 items-center justify-center rounded-lg bg-muted px-4 py-10 text-center text-sm text-muted-foreground">
          {vazio}
        </p>
      ) : (
        <ol className="grid flex-1 grid-cols-3 items-end gap-2">
          {LUGARES.map((lugar, i) => {
            const e = ordem[i];
            return (
              <li
                key={lugar.rotulo}
                className="flex min-w-0 flex-col items-center text-center"
                aria-label={e ? `${lugar.rotulo} lugar: ${e.nome}` : `${lugar.rotulo} lugar: vago`}
              >
                {e ? (
                  <>
                    <JogadorAvatar nome={e.nome} foto={e.foto} className="mb-1.5 size-14 text-lg" />
                    <Link
                      to="/jogadores/$id"
                      params={{ id: e.id }}
                      className="line-clamp-2 w-full text-sm font-semibold leading-tight hover:underline"
                    >
                      {e.nome}
                    </Link>
                    <span className="w-full truncate text-xs text-muted-foreground">
                      {e.posicao}
                    </span>
                    <span className="mt-1 font-display text-3xl font-bold leading-none tabular-nums">
                      {e.valor}
                    </span>
                    <span className="text-[11px] uppercase tracking-wide text-muted-foreground">
                      {unidade}
                    </span>
                    {e.detalhe && (
                      <span className="mt-0.5 text-[11px] leading-tight text-muted-foreground">
                        {e.detalhe}
                      </span>
                    )}
                  </>
                ) : (
                  <span className="text-sm text-muted-foreground">—</span>
                )}
                <div
                  className={`mt-2 flex w-full items-start justify-center rounded-t-lg pt-1.5 font-display text-xl font-bold text-medal-foreground ${lugar.medalha} ${lugar.altura}`}
                >
                  <span title={lugar.nome}>{lugar.rotulo}</span>
                </div>
              </li>
            );
          })}
        </ol>
      )}
    </section>
  );
}