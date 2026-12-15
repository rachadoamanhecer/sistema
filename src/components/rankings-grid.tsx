import { Goal, Handshake, ShieldCheck } from "lucide-react";

import { Podium } from "@/components/podium";
import {
  topArtilheiros,
  topAssistentes,
  topGoleiros,
  type JogadorTotais,
} from "@/lib/racha";

export function RankingsGrid({ jogadores }: { jogadores: JogadorTotais[] }) {
  return (
    <div className="grid gap-4 lg:grid-cols-3">
      <Podium
        titulo="Artilheiros"
        unidade="gols"
        icone={Goal}
        vazio="Ainda não há gols registrados."
        entradas={topArtilheiros(jogadores).map((j) => ({
          id: j.id,
          nome: j.nome,
          posicao: j.posicao,
          foto: j.foto_url,
          valor: j.gols,
        }))}
      />
      <Podium
        titulo="Assistências"
        unidade="assistências"
        icone={Handshake}
        vazio="Ainda não há assistências registradas."
        entradas={topAssistentes(jogadores).map((j) => ({
          id: j.id,
          nome: j.nome,
          posicao: j.posicao,
          foto: j.foto_url,
          valor: j.assistencias,
        }))}
      />
      <Podium
        titulo="Goleiros"
        unidade="gols sofridos"
        icone={ShieldCheck}
        vazio="Nenhum goleiro com partida registrada."
        entradas={topGoleiros(jogadores).map((j) => ({
          id: j.id,
          nome: j.nome,
          posicao: j.posicao,
          foto: j.foto_url,
          valor: j.gols_sofridos,
          detalhe: `${j.defesas_dificeis} defesas difíceis · ${j.partidas} ${j.partidas === 1 ? "partida" : "partidas"}`,
        }))}
      />
    </div>
  );
}