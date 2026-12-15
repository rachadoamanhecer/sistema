// Telefone e financeiro do jogador: dados privados, lidos e gravados com a sessao de quem entrou.
// O banco decide: so o administrador grava; o jogador ve apenas o que e dele.
import { queryOptions } from "@tanstack/react-query";

import { supabase } from "@/integrations/supabase/client";
import type { Parcela } from "@/lib/racha";

export const contatoQuery = (jogadorId: string, userId: string | null) =>
  queryOptions({
    queryKey: ["racha", "contato", jogadorId, userId],
    enabled: userId !== null && jogadorId !== "",
    queryFn: async (): Promise<string | null> => {
      const { data, error } = await supabase
        .from("jogadores_contatos")
        .select("telefone_whatsapp")
        .eq("jogador_id", jogadorId)
        .maybeSingle();
      if (error) throw error;
      return data?.telefone_whatsapp ?? null;
    },
  });

export const financeiroQuery = (jogadorId: string, userId: string | null) =>
  queryOptions({
    queryKey: ["racha", "financeiro", jogadorId, userId],
    enabled: userId !== null,
    queryFn: async (): Promise<{ anoAtual: number; parcelas: Parcela[] }> => {
      // Cria as parcelas do ano corrente que ainda nao existem (virada de ano).
      const periodo = await supabase.rpc("abrir_periodo_financeiro");
      if (periodo.error) throw periodo.error;
      const { data, error } = await supabase
        .from("pagamentos")
        .select("id, numero_parcela, ano_referencia, status_pagamento, data_pagamento")
        .eq("jogador_id", jogadorId)
        .order("ano_referencia")
        .order("numero_parcela");
      if (error) throw error;
      return {
        anoAtual: periodo.data,
        parcelas: data.map((p) => ({
          id: p.id,
          numero_parcela: p.numero_parcela,
          ano_referencia: p.ano_referencia,
          pago: p.status_pagamento === "pago",
          data_pagamento: p.data_pagamento,
        })),
      };
    },
  });

/** Confirma ou desfaz o pagamento de uma parcela (so o administrador consegue). */
export async function definirParcela(id: string, pago: boolean): Promise<void> {
  const { data, error } = await supabase
    .from("pagamentos")
    .update({ status_pagamento: pago ? "pago" : "pendente" })
    .eq("id", id)
    .select("id");
  if (error) throw error;
  if (data.length === 0) throw new Error("sem permissao");
}