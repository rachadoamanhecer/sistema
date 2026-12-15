// Regras e tipos do Racha do Amanhecer (seguros para navegador e servidor).

export const POSICOES = [
  "Goleiro",
  "Zagueiro",
  "Lateral",
  "Volante",
  "Meio-campo",
  "Atacante",
] as const;
export type Posicao = (typeof POSICOES)[number];

export const PES = ["Direito", "Esquerdo", "Ambidestro"] as const;

export interface JogadorTotais {
  id: string;
  nome: string;
  posicao: string;
  ativo: boolean;
  apelido: string | null;
  numero_camisa: number | null;
  pe_preferido: string | null;
  foto_path: string | null;
  /** Endereco temporario da foto, pronto para exibir. */
  foto_url: string | null;
  partidas: number;
  gols: number;
  assistencias: number;
  faltas: number;
  km_percorridos: number;
  gols_sofridos: number;
  defesas_dificeis: number;
}

export interface PartidaResumo {
  id: string;
  data_partida: string;
  descricao: string | null;
  jogadores: number;
  gols: number;
  assistencias: number;
}

export interface Lancamento {
  jogador_id: string;
  gols: number;
  assistencias: number;
  faltas: number;
  km_percorridos: number;
  gols_sofridos: number;
  defesas_dificeis: number;
}

export interface LancamentoDetalhe extends Lancamento {
  nome: string;
  posicao: string;
  ativo: boolean;
}

export interface PartidaDetalhe {
  id: string;
  data_partida: string;
  descricao: string | null;
  lancamentos: LancamentoDetalhe[];
}

export interface HistoricoItem extends Lancamento {
  partida_id: string;
  data_partida: string;
  descricao: string | null;
}

export interface JogadorDetalhe {
  jogador: JogadorTotais;
  historico: HistoricoItem[];
}

export interface ResumoGeral {
  jogadores: JogadorTotais[];
  totalPartidas: number;
}

/** O que a pessoa digitou no cadastro de jogador. */
export interface CadastroValores {
  nome: string;
  apelido: string;
  posicao: string;
  numero_camisa: string;
  pe_preferido: string;
}

export interface CadastroDados {
  nome: string;
  apelido: string | null;
  posicao: string;
  numero_camisa: number | null;
  pe_preferido: string | null;
}

/** Nome e posicao sao obrigatorios; camisa de 0 a 99; o resto e opcional. */
export function validarCadastro(v: CadastroValores): { dados: CadastroDados } | { erro: string } {
  const nome = v.nome.trim();
  if (nome.length < 1 || nome.length > 120) return { erro: "Informe o nome completo." };
  if (!(POSICOES as readonly string[]).includes(v.posicao)) return { erro: "Selecione a posição." };
  const apelido = v.apelido.trim();
  if (apelido.length > 40) return { erro: "O apelido deve ter até 40 letras." };
  const camisa = v.numero_camisa.trim();
  if (camisa !== "" && !/^\d{1,2}$/.test(camisa)) {
    return { erro: "O número da camisa deve ser de 0 a 99." };
  }
  return {
    dados: {
      nome,
      apelido: apelido === "" ? null : apelido,
      posicao: v.posicao,
      numero_camisa: camisa === "" ? null : Number(camisa),
      pe_preferido: (PES as readonly string[]).includes(v.pe_preferido) ? v.pe_preferido : null,
    },
  };
}

export function iniciais(nome: string): string {
  const partes = nome.trim().split(/\s+/).filter(Boolean);
  const primeira = partes[0]?.[0] ?? "";
  const ultima = partes.length > 1 ? (partes[partes.length - 1]?.[0] ?? "") : "";
  return (primeira + ultima).toUpperCase();
}

export const ehGoleiro = (posicao: string) => posicao === "Goleiro";

const porNome = (a: JogadorTotais, b: JogadorTotais) => a.nome.localeCompare(b.nome, "pt-BR");

/** Top 3 por um total acumulado. Inativos e quem ainda nao pontuou ficam fora. */
function top3(jogadores: JogadorTotais[], campo: "gols" | "assistencias"): JogadorTotais[] {
  return jogadores
    .filter((j) => j.ativo && j[campo] > 0)
    .sort((a, b) => b[campo] - a[campo] || a.partidas - b.partidas || porNome(a, b))
    .slice(0, 3);
}

export const topArtilheiros = (jogadores: JogadorTotais[]) => top3(jogadores, "gols");
export const topAssistentes = (jogadores: JogadorTotais[]) => top3(jogadores, "assistencias");

export const mediaGolsSofridos = (j: JogadorTotais) =>
  j.partidas > 0 ? j.gols_sofridos / j.partidas : 0;

/**
 * Goleiros ativos com ao menos uma partida: menos gols sofridos primeiro;
 * no empate, menor media de gols sofridos por partida.
 */
export function topGoleiros(jogadores: JogadorTotais[]): JogadorTotais[] {
  return jogadores
    .filter((j) => j.ativo && ehGoleiro(j.posicao) && j.partidas >= 1)
    .sort(
      (a, b) =>
        a.gols_sofridos - b.gols_sofridos ||
        mediaGolsSofridos(a) - mediaGolsSofridos(b) ||
        b.defesas_dificeis - a.defesas_dificeis ||
        porNome(a, b),
    )
    .slice(0, 3);
}

/** Numero inteiro nao negativo; vazio vale 0; invalido retorna null. */
export function parseInteiro(texto: string): number | null {
  const t = texto.trim();
  if (t === "") return 0;
  if (!/^\d{1,4}$/.test(t)) return null;
  return Number(t);
}

/** Quilometros nao negativos com ate 2 casas decimais (virgula ou ponto). */
export function parseKm(texto: string): number | null {
  const t = texto.trim().replace(",", ".");
  if (t === "") return 0;
  if (!/^\d{1,4}(\.\d{1,2})?$/.test(t)) return null;
  return Number(t);
}

export function formatKm(valor: number): string {
  return `${valor.toLocaleString("pt-BR", { maximumFractionDigits: 2 })} km`;
}

/** "2026-12-11" -> "11/12/2026", sem depender de fuso horario. */
export function formatData(iso: string): string {
  const [ano, mes, dia] = iso.split("-");
  if (!ano || !mes || !dia) return iso;
  return `${dia}/${mes}/${ano}`;
}

export function somar(jogadores: JogadorTotais[], campo: keyof Lancamento & keyof JogadorTotais) {
  return jogadores.reduce((total, j) => total + Number(j[campo]), 0);
}

// ---------- Telefone / WhatsApp ----------

function digitosTelefone(texto: string): string {
  let d = texto.replace(/\D/g, "");
  // Numero colado com o codigo do pais (+55).
  if (d.length > 11 && d.startsWith("55")) d = d.slice(2);
  return d.slice(0, 11);
}

/** Mascara de celular brasileiro enquanto a pessoa digita: (85) 99999-9999. */
export function mascararTelefone(texto: string): string {
  const d = digitosTelefone(texto);
  if (d.length === 0) return "";
  if (d.length <= 2) return `(${d}`;
  if (d.length <= 7) return `(${d.slice(0, 2)}) ${d.slice(2)}`;
  return `(${d.slice(0, 2)}) ${d.slice(2, 7)}-${d.slice(7)}`;
}

export const formatTelefone = mascararTelefone;

/** Celular brasileiro com DDD (11 digitos, comecando por 9). Vazio vale "sem telefone". */
export function parseTelefone(texto: string): { telefone: string | null } | { erro: string } {
  if (texto.trim() === "") return { telefone: null };
  const d = digitosTelefone(texto);
  if (!/^[1-9]{2}9\d{8}$/.test(d)) {
    return { erro: "Informe um celular com DDD, como (85) 99999-9999." };
  }
  return { telefone: d };
}

/** Conversa no WhatsApp, no formato internacional brasileiro (+55). */
export const linkWhatsApp = (telefone: string) => `https://wa.me/55${telefone}`;

// ---------- Financeiro ----------

export const TOTAL_PARCELAS = 10;

export interface Parcela {
  id: string;
  numero_parcela: number;
  ano_referencia: number;
  pago: boolean;
  data_pagamento: string | null;
}

/** Sao sempre 10 parcelas no ano; o que nao esta pago esta pendente. */
export function resumoFinanceiro(parcelas: { pago: boolean }[]) {
  const pagas = Math.min(parcelas.filter((p) => p.pago).length, TOTAL_PARCELAS);
  return {
    total: TOTAL_PARCELAS,
    pagas,
    pendentes: TOTAL_PARCELAS - pagas,
    percentual: Math.round((pagas / TOTAL_PARCELAS) * 100),
  };
}

export const rotuloParcela = (numero: number) => String(numero).padStart(2, "0");