import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";

import { fetchJogador, fetchPartida, fetchPartidas, fetchResumo } from "./racha.server";

const idSchema = z.object({ id: z.string().uuid() });

export const getResumo = createServerFn({ method: "GET" }).handler(async () => fetchResumo());

export const getPartidas = createServerFn({ method: "GET" }).handler(async () => fetchPartidas());

export const getPartida = createServerFn({ method: "GET" })
  .inputValidator((d) => idSchema.parse(d))
  .handler(async ({ data }) => fetchPartida(data.id));

export const getJogador = createServerFn({ method: "GET" })
  .inputValidator((d) => idSchema.parse(d))
  .handler(async ({ data }) => fetchJogador(data.id));