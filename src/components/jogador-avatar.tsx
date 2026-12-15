import { iniciais } from "@/lib/racha";
import { cn } from "@/lib/utils";

/** Foto do jogador ou, sem foto, as iniciais. Sem `alt`, e decorativa (o nome ja aparece ao lado). */
export function JogadorAvatar({
  nome,
  foto,
  alt,
  prioridade = false,
  className,
}: {
  nome: string;
  foto: string | null;
  alt?: string;
  prioridade?: boolean;
  className?: string;
}) {
  return (
    <span
      className={cn(
        "inline-flex size-10 shrink-0 items-center justify-center overflow-hidden rounded-full border bg-secondary font-display font-bold text-foreground",
        className,
      )}
    >
      {foto ? (
        <img
          src={foto}
          alt={alt ?? ""}
          width={96}
          height={96}
          loading={prioridade ? "eager" : "lazy"}
          className="size-full object-cover"
        />
      ) : (
        <span aria-hidden="true">{iniciais(nome)}</span>
      )}
    </span>
  );
}