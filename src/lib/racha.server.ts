import { createClient } from "@supabase/supabase-js";

import type { Database } from "@/integrations/supabase/types";
import type {
  HistoricoItem,
  JogadorDetalhe,
  JogadorTotais,
  LancamentoDetalhe,
  PartidaDetalhe,
  PartidaResumo,
  ResumoGeral,
} from "./racha";

// Leitura publica: cliente com a chave publicavel, sujeito as regras de acesso do banco.
function publicClient() {
  const key = process.env["SUPABASE_PUBLISHABLE_KEY"]!;
  return createClient<Database>(process.env["SUPABASE_URL"]!, key, {
    auth: { storage: undefined, persistSession: false, autoRefreshToken: false },
    global: {
      fetch: (input, init) => {
        const h = new Headers(init?.headers);
        if (key.startsWith("sb_") && h.get("Authorization") === `Bearer ${key}`) {
          h.delete("Authorization");
        }
        h.set("apikey", key);
        return fetch(input, { ...init, headers: h });
      },
    },
  });
}

type TotaisRow = Database["public"]["Views"]["totais_jogadores"]["Row"];

const SEMANA = 60 * 60 * 24 * 7;

/** Enderecos temporarios das fotos (o deposito de fotos nao e publico). */
async function assinarFotos(
  supabase: ReturnType<typeof publicClient>,
  paths: (string | null)[],
): Promise<Map<string, string>> {
  const unicos = [...new Set(paths.filter((p): p is string => !!p))];
  const mapa = new Map<string, string>();
  if (unicos.length === 0) return mapa;
  const { data } = await supabase.storage.from("fotos-jogadores").createSignedUrls(unicos, SEMANA);
  // O navegador precisa do endereco publico do backend, nao do interno do servidor.
  const interno = (process.env["SUPABASE_URL"] ?? "").replace(/\/+$/, "");
  const publico = String(import.meta.env["VITE_SUPABASE_URL"] ?? interno).replace(/\/+$/, "");
  for (const d of data ?? []) {
    if (!d.path || !d.signedUrl) continue;
    const url =
      interno && d.signedUrl.startsWith(interno) ? publico + d.signedUrl.slice(interno.length) : d.signedUrl;
    mapa.set(d.path, url);
  }
  return mapa;
}

function mapTotais(r: TotaisRow, fotos: Map<string, string>): JogadorTotais {
  return {
    apelido: r.apelido,
    numero_camisa: r.numero_camisa,
    pe_preferido: r.pe_preferido,
    foto_path: r.foto_path,
    foto_url: (r.foto_path && fotos.get(r.foto_path)) || null,
    id: r.id ?? "",
    nome: r.nome ?? "",
    posicao: r.posicao ?? "",
    ativo: r.ativo ?? false,
    partidas: r.partidas ?? 0,
    gols: r.gols ?? 0,
    assistencias: r.assistencias ?? 0,
    faltas: r.faltas ?? 0,
    km_percorridos: Number(r.km_percorridos ?? 0),
    gols_sofridos: r.gols_sofridos ?? 0,
    defesas_dificeis: r.defesas_dificeis ?? 0,
  };
}

export async function fetchResumo(): Promise<ResumoGeral> {
  const supabase = publicClient();
  const [totais, partidas] = await Promise.all([
    supabase.from("totais_jogadores").select("*").order("nome"),
    supabase.from("partidas").select("id", { count: "exact", head: true }),
  ]);
  if (totais.error) throw new Error(totais.error.message);
  if (partidas.error) throw new Error(partidas.error.message);
  const fotos = await assinarFotos(
    supabase,
    totais.data.map((r) => r.foto_path),
  );
  return {
    jogadores: totais.data.map((r) => mapTotais(r, fotos)),
    totalPartidas: partidas.count ?? 0,
  };
}

export async function fetchPartidas(): Promise<PartidaResumo[]> {
  const { data, error } = await publicClient()
    .from("resumo_partidas")
    .select("*")
    .order("data_partida", { ascending: false })
    .order("created_at", { ascending: false });
  if (error) throw new Error(error.message);
  return data.map((r) => ({
    id: r.id ?? "",
    data_partida: r.data_partida ?? "",
    descricao: r.descricao,
    jogadores: r.jogadores ?? 0,
    gols: r.gols ?? 0,
    assistencias: r.assistencias ?? 0,
  }));
}

export async function fetchPartida(id: string): Promise<PartidaDetalhe | null> {
  const supabase = publicClient();
  const [partida, stats] = await Promise.all([
    supabase.from("partidas").select("id, data_partida, descricao").eq("id", id).maybeSingle(),
    supabase
      .from("estatisticas_partida")
      .select(
        "jogador_id, gols, assistencias, faltas, km_percorridos, gols_sofridos, defesas_dificeis, jogadores(nome, posicao, ativo)",
      )
      .eq("partida_id", id),
  ]);
  if (partida.error) throw new Error(partida.error.message);
  if (stats.error) throw new Error(stats.error.message);
  if (!partida.data) return null;
  const lancamentos: LancamentoDetalhe[] = stats.data
    .map((s) => ({
      jogador_id: s.jogador_id,
      gols: s.gols,
      assistencias: s.assistencias,
      faltas: s.faltas,
      km_percorridos: Number(s.km_percorridos),
      gols_sofridos: s.gols_sofridos,
      defesas_dificeis: s.defesas_dificeis,
      nome: s.jogadores?.nome ?? "",
      posicao: s.jogadores?.posicao ?? "",
      ativo: s.jogadores?.ativo ?? false,
    }))
    .sort((a, b) => a.nome.localeCompare(b.nome, "pt-BR"));
  return { ...partida.data, lancamentos };
}

export async function fetchJogador(id: string): Promise<JogadorDetalhe | null> {
  const supabase = publicClient();
  const [totais, stats] = await Promise.all([
    supabase.from("totais_jogadores").select("*").eq("id", id).maybeSingle(),
    supabase
      .from("estatisticas_partida")
      .select(
        "jogador_id, partida_id, gols, assistencias, faltas, km_percorridos, gols_sofridos, defesas_dificeis, partidas(data_partida, descricao, created_at)",
      )
      .eq("jogador_id", id),
  ]);
  if (totais.error) throw new Error(totais.error.message);
  if (stats.error) throw new Error(stats.error.message);
  if (!totais.data) return null;
  const historico: (HistoricoItem & { ordem: string })[] = stats.data.map((s) => ({
    jogador_id: s.jogador_id,
    partida_id: s.partida_id,
    gols: s.gols,
    assistencias: s.assistencias,
    faltas: s.faltas,
    km_percorridos: Number(s.km_percorridos),
    gols_sofridos: s.gols_sofridos,
    defesas_dificeis: s.defesas_dificeis,
    data_partida: s.partidas?.data_partida ?? "",
    descricao: s.partidas?.descricao ?? null,
    ordem: `${s.partidas?.data_partida ?? ""} ${s.partidas?.created_at ?? ""}`,
  }));
  // Mais recente primeiro.
  historico.sort((a, b) => b.ordem.localeCompare(a.ordem));
  const fotos = await assinarFotos(supabase, [totais.data.foto_path]);
  return {
    jogador: mapTotais(totais.data, fotos),
    historico: historico.map(({ ordem: _ordem, ...item }) => item),
  };
}