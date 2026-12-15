import { describe, expect, it } from "vitest";

import {
  parseInteiro,
  parseKm,
  topArtilheiros,
  topAssistentes,
  topGoleiros,
  validarCadastro,
  type JogadorTotais,
  linkWhatsApp,
  mascararTelefone,
  parseTelefone,
  resumoFinanceiro,
} from "@/lib/racha";

function jogador(p: Partial<JogadorTotais> & { nome: string }): JogadorTotais {
  return {
    id: p.nome,
    posicao: "Atacante",
    ativo: true,
    apelido: null,
    numero_camisa: null,
    pe_preferido: null,
    foto_path: null,
    foto_url: null,
    partidas: 1,
    gols: 0,
    assistencias: 0,
    faltas: 0,
    km_percorridos: 0,
    gols_sofridos: 0,
    defesas_dificeis: 0,
    ...p,
  };
}

describe("ranking de artilheiros", () => {
  it("mostra os tres com mais gols acumulados, do maior para o menor", () => {
    const top = topArtilheiros([
      jogador({ nome: "A", gols: 2 }),
      jogador({ nome: "B", gols: 9 }),
      jogador({ nome: "C", gols: 5 }),
      jogador({ nome: "D", gols: 7 }),
    ]);
    expect(top.map((j) => j.nome)).toEqual(["B", "D", "C"]);
  });

  it("jogadores inativos nao aparecem no ranking", () => {
    const top = topArtilheiros([
      jogador({ nome: "Inativo", gols: 50, ativo: false }),
      jogador({ nome: "Ativo", gols: 1 }),
    ]);
    expect(top.map((j) => j.nome)).toEqual(["Ativo"]);
  });
});

describe("ranking de assistencias", () => {
  it("e independente dos gols", () => {
    const top = topAssistentes([
      jogador({ nome: "Goleador", gols: 20, assistencias: 1 }),
      jogador({ nome: "Garcom", gols: 0, assistencias: 8 }),
    ]);
    expect(top.map((j) => j.nome)).toEqual(["Garcom", "Goleador"]);
  });
});

describe("ranking de goleiros", () => {
  it("ordena pelo menor total de gols sofridos e considera so goleiros", () => {
    const top = topGoleiros([
      jogador({ nome: "G1", posicao: "Goleiro", gols_sofridos: 10, partidas: 5 }),
      jogador({ nome: "G2", posicao: "Goleiro", gols_sofridos: 4, partidas: 5 }),
      jogador({ nome: "Zagueiro", posicao: "Zagueiro", gols_sofridos: 0, partidas: 5 }),
    ]);
    expect(top.map((j) => j.nome)).toEqual(["G2", "G1"]);
  });

  it("ignora goleiros sem nenhuma partida registrada", () => {
    const top = topGoleiros([
      jogador({ nome: "Sem jogo", posicao: "Goleiro", partidas: 0 }),
      jogador({ nome: "Com jogo", posicao: "Goleiro", partidas: 1, gols_sofridos: 3 }),
    ]);
    expect(top.map((j) => j.nome)).toEqual(["Com jogo"]);
  });

  it("no empate, vence a menor media de gols sofridos por partida", () => {
    const top = topGoleiros([
      jogador({ nome: "Poucos jogos", posicao: "Goleiro", gols_sofridos: 6, partidas: 2 }),
      jogador({ nome: "Muitos jogos", posicao: "Goleiro", gols_sofridos: 6, partidas: 6 }),
    ]);
    expect(top.map((j) => j.nome)).toEqual(["Muitos jogos", "Poucos jogos"]);
  });
});

describe("lancamento de numeros", () => {
  it("nao aceita numeros negativos", () => {
    expect(parseInteiro("-1")).toBeNull();
    expect(parseKm("-2,5")).toBeNull();
  });

  it("quilometros aceitam casas decimais, gols nao", () => {
    expect(parseKm("5,75")).toBe(5.75);
    expect(parseKm("4.2")).toBe(4.2);
    expect(parseInteiro("1.5")).toBeNull();
    expect(parseInteiro("3")).toBe(3);
  });
});

describe("cadastro do jogador", () => {
  const base = { nome: "João Silva", apelido: "", posicao: "Atacante", numero_camisa: "", pe_preferido: "" };

  it("exige nome e posicao", () => {
    expect(validarCadastro({ ...base, nome: "  " })).toHaveProperty("erro");
    expect(validarCadastro({ ...base, posicao: "" })).toHaveProperty("erro");
  });

  it("numero da camisa vai de 0 a 99 e e opcional", () => {
    expect(validarCadastro({ ...base, numero_camisa: "100" })).toHaveProperty("erro");
    expect(validarCadastro({ ...base, numero_camisa: "-1" })).toHaveProperty("erro");
    expect(validarCadastro({ ...base, numero_camisa: "10" })).toEqual({
      dados: { nome: "João Silva", apelido: null, posicao: "Atacante", numero_camisa: 10, pe_preferido: null },
    });
    expect(validarCadastro(base)).toHaveProperty("dados.numero_camisa", null);
  });
});

describe("telefone / WhatsApp", () => {
  it("aceita celular brasileiro com DDD e e opcional", () => {
    expect(parseTelefone("(85) 99999-1234")).toEqual({ telefone: "85999991234" });
    expect(parseTelefone("+55 85 99999-1234")).toEqual({ telefone: "85999991234" });
    expect(parseTelefone("")).toEqual({ telefone: null });
  });

  it("recusa numero sem DDD ou que nao e celular", () => {
    expect(parseTelefone("99999-1234")).toHaveProperty("erro");
    expect(parseTelefone("(85) 3222-1234")).toHaveProperty("erro");
  });

  it("aplica a mascara enquanto digita", () => {
    expect(mascararTelefone("85")).toBe("(85");
    expect(mascararTelefone("859999")).toBe("(85) 9999");
    expect(mascararTelefone("85999991234")).toBe("(85) 99999-1234");
  });

  it("gera o link do WhatsApp com +55", () => {
    expect(linkWhatsApp("85999991234")).toBe("https://wa.me/5585999991234");
  });
});

describe("financeiro", () => {
  it("sao 10 parcelas no ano: 6 pagas deixam 4 pendentes", () => {
    const parcelas = Array.from({ length: 10 }, (_, i) => ({ pago: i < 6 }));
    expect(resumoFinanceiro(parcelas)).toEqual({ total: 10, pagas: 6, pendentes: 4, percentual: 60 });
  });

  it("sem nenhum pagamento, as 10 ficam pendentes", () => {
    expect(resumoFinanceiro([])).toEqual({ total: 10, pagas: 0, pendentes: 10, percentual: 0 });
  });
});