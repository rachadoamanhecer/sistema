// Gravacao do cadastro de jogador a partir do navegador. O banco decide quem pode:
// o administrador grava qualquer jogador; cada conta grava so o proprio cadastro.
import { supabase } from "@/integrations/supabase/client";
import type { CadastroDados } from "@/lib/racha";

export const BUCKET_FOTOS = "fotos-jogadores";
const LADO = 512;

/** Recorta a foto em quadrado e reduz para JPEG leve. */
async function prepararFoto(arquivo: File): Promise<Blob> {
  const imagem = await createImageBitmap(arquivo);
  const lado = Math.min(imagem.width, imagem.height);
  const canvas = document.createElement("canvas");
  canvas.width = LADO;
  canvas.height = LADO;
  const ctx = canvas.getContext("2d");
  if (!ctx) throw new Error("canvas indisponivel");
  ctx.drawImage(
    imagem,
    (imagem.width - lado) / 2,
    (imagem.height - lado) / 2,
    lado,
    lado,
    0,
    0,
    LADO,
    LADO,
  );
  return new Promise((resolve, reject) =>
    canvas.toBlob((b) => (b ? resolve(b) : reject(new Error("foto invalida"))), "image/jpeg", 0.85),
  );
}

export async function salvarJogador(opts: {
  id: string | null;
  dados: CadastroDados;
  foto: File | null;
  fotoPathAtual: string | null;
  /** So o administrador altera o status. */
  ativo?: boolean;
  /** Liga o novo cadastro a conta de quem esta gravando (cadastro feito pelo proprio jogador). */
  vincularConta: boolean;
  /** So o administrador: numero (so digitos), null para remover; ausente nao mexe no telefone. */
  telefone?: string | null;
}): Promise<void> {
  const { data: sessao } = await supabase.auth.getUser();
  const uid = sessao.user?.id;
  if (!uid) throw new Error("sem sessao");

  let foto_path = opts.fotoPathAtual;
  if (opts.foto) {
    const blob = await prepararFoto(opts.foto);
    const caminho = `${uid}/${crypto.randomUUID()}.jpg`;
    const { error } = await supabase.storage
      .from(BUCKET_FOTOS)
      .upload(caminho, blob, { contentType: "image/jpeg" });
    if (error) throw error;
    foto_path = caminho;
  }

  const linha = {
    ...opts.dados,
    foto_path,
    ...(opts.ativo === undefined ? {} : { ativo: opts.ativo }),
  };
  let jogadorId = opts.id;
  if (jogadorId) {
    const { error } = await supabase.from("jogadores").update(linha).eq("id", jogadorId);
    if (error) throw error;
  } else {
    const { data, error } = await supabase
      .from("jogadores")
      .insert({ ...linha, ...(opts.vincularConta ? { user_id: uid } : {}) })
      .select("id")
      .single();
    if (error) throw error;
    jogadorId = data.id;
  }

  if (opts.telefone !== undefined) {
    const { error } = opts.telefone
      ? await supabase
          .from("jogadores_contatos")
          .upsert({ jogador_id: jogadorId, telefone_whatsapp: opts.telefone })
      : await supabase.from("jogadores_contatos").delete().eq("jogador_id", jogadorId);
    if (error) throw error;
  }

  if (opts.foto && opts.fotoPathAtual) {
    void supabase.storage.from(BUCKET_FOTOS).remove([opts.fotoPathAtual]);
  }
}