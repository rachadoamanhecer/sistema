import { queryOptions } from "@tanstack/react-query";
import { notFound } from "@tanstack/react-router";

import { getJogador, getPartida, getPartidas, getResumo } from "./racha.functions";

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

// Tudo sob a chave "racha": qualquer lancamento invalida a chave inteira e recalcula totais e rankings.
export const RACHA_KEY = ["racha"] as const;

export const resumoQuery = queryOptions({
  queryKey: ["racha", "resumo"],
  queryFn: () => getResumo(),
});

export const partidasQuery = queryOptions({
  queryKey: ["racha", "partidas"],
  queryFn: () => getPartidas(),
});

export const partidaQuery = (id: string) =>
  queryOptions({
    queryKey: ["racha", "partida", id],
    queryFn: async () => {
      if (!UUID.test(id)) throw notFound();
      const partida = await getPartida({ data: { id } });
      if (!partida) throw notFound();
      return partida;
    },
  });

export const jogadorQuery = (id: string) =>
  queryOptions({
    queryKey: ["racha", "jogador", id],
    queryFn: async () => {
      if (!UUID.test(id)) throw notFound();
      const jogador = await getJogador({ data: { id } });
      if (!jogador) throw notFound();
      return jogador;
    },
  });