import { Camera } from "lucide-react";
import { useEffect, useState } from "react";

import { JogadorAvatar } from "@/components/jogador-avatar";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { PES, POSICOES, ehGoleiro, mascararTelefone, type CadastroValores } from "@/lib/racha";

const SEM_PE = "nao-informado";

/** Campos do cadastro de jogador, usados pelo proprio jogador e pelo administrador. */
export function JogadorCampos({
  valores,
  onChange,
  fotoAtual,
  foto,
  onFoto,
  telefone,
  onTelefone,
}: {
  valores: CadastroValores;
  onChange: (valores: CadastroValores) => void;
  fotoAtual: string | null;
  foto: File | null;
  onFoto: (foto: File | null) => void;
  /** So o administrador recebe o campo de telefone. */
  telefone?: string;
  onTelefone?: (telefone: string) => void;
}) {
  const [previa, setPrevia] = useState<string | null>(null);
  useEffect(() => {
    if (!foto) {
      setPrevia(null);
      return;
    }
    const url = URL.createObjectURL(foto);
    setPrevia(url);
    return () => URL.revokeObjectURL(url);
  }, [foto]);

  const set = (campo: keyof CadastroValores, valor: string) =>
    onChange({ ...valores, [campo]: valor });

  return (
    <div className="grid gap-4">
      <div className="flex items-center gap-4">
        <JogadorAvatar
          nome={valores.nome}
          foto={previa ?? fotoAtual}
          alt="Foto de perfil"
          className="size-20 text-2xl"
        />
        <div className="grid min-w-0 gap-1.5">
          <Label htmlFor="jogador-foto" className="flex items-center gap-1.5">
            <Camera className="size-4" aria-hidden="true" />
            Foto de perfil
          </Label>
          <Input
            id="jogador-foto"
            type="file"
            accept="image/*"
            onChange={(e) => onFoto(e.target.files?.[0] ?? null)}
          />
          <p className="text-xs text-muted-foreground">Opcional. A foto é recortada em quadrado.</p>
        </div>
      </div>

      <div className="grid gap-1.5">
        <Label htmlFor="jogador-nome">Nome completo</Label>
        <Input
          id="jogador-nome"
          value={valores.nome}
          maxLength={120}
          autoComplete="name"
          onChange={(e) => set("nome", e.target.value)}
        />
      </div>

      <div className="grid gap-4 sm:grid-cols-2">
        <div className="grid gap-1.5">
          <Label htmlFor="jogador-apelido">Apelido (opcional)</Label>
          <Input
            id="jogador-apelido"
            value={valores.apelido}
            maxLength={40}
            autoComplete="off"
            onChange={(e) => set("apelido", e.target.value)}
          />
        </div>
        <div className="grid gap-1.5">
          <Label htmlFor="jogador-posicao">Posição</Label>
          <Select value={valores.posicao} onValueChange={(v) => set("posicao", v)}>
            <SelectTrigger id="jogador-posicao">
              <SelectValue placeholder="Selecione a posição" />
            </SelectTrigger>
            <SelectContent>
              {POSICOES.map((p) => (
                <SelectItem key={p} value={p}>
                  {p}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>
        <div className="grid gap-1.5">
          <Label htmlFor="jogador-camisa">Número da camisa (opcional)</Label>
          <Input
            id="jogador-camisa"
            inputMode="numeric"
            placeholder="0 a 99"
            value={valores.numero_camisa}
            onChange={(e) => set("numero_camisa", e.target.value)}
          />
        </div>
        <div className="grid gap-1.5">
          <Label htmlFor="jogador-pe">Pé preferido (opcional)</Label>
          <Select
            value={valores.pe_preferido === "" ? SEM_PE : valores.pe_preferido}
            onValueChange={(v) => set("pe_preferido", v === SEM_PE ? "" : v)}
          >
            <SelectTrigger id="jogador-pe">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value={SEM_PE}>Não informar</SelectItem>
              {PES.map((p) => (
                <SelectItem key={p} value={p}>
                  {p}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>
      </div>

      {onTelefone && (
        <div className="grid gap-1.5">
          <Label htmlFor="jogador-telefone">Telefone / WhatsApp (opcional)</Label>
          <Input
            id="jogador-telefone"
            type="tel"
            inputMode="tel"
            autoComplete="off"
            placeholder="(85) 99999-9999"
            value={telefone ?? ""}
            onChange={(e) => onTelefone(mascararTelefone(e.target.value))}
          />
          <p className="text-xs text-muted-foreground">
            Celular com DDD. Só o administrador cadastra ou altera o número.
          </p>
        </div>
      )}

      {ehGoleiro(valores.posicao) && (
        <p className="text-xs text-muted-foreground">
          Goleiros também recebem gols sofridos e defesas difíceis em cada partida.
        </p>
      )}
    </div>
  );
}