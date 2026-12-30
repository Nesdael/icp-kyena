import { createHash, createHmac, timingSafeEqual } from "node:crypto";
import type { Request, Response, NextFunction } from "express";

// Una sola contraseña para el equipo, en la variable CLAVE. Sin CLAVE no se pide (uso en tu equipo).
const CLAVE = process.env.CLAVE ?? "";
const DURACION = 7 * 24 * 60 * 60 * 1000; // 7 días
const MAX_INTENTOS = 10;
const ESPERA = 15 * 60 * 1000;

export const conClave = CLAVE !== "";
const intentos = new Map<string, { fallos: number; hasta: number }>();

const huella = (texto: string) => createHash("sha256").update(texto).digest();
const iguales = (a: string, b: string) => timingSafeEqual(huella(a), huella(b));
const firmar = (vence: string) => createHmac("sha256", CLAVE).update(vence).digest("hex");

function sesionValida(req: Request): boolean {
  const cookie = req.headers.cookie?.match(/(?:^|;\s*)sesion=(\d+)\.([0-9a-f]+)/);
  return !!cookie && Number(cookie[1]) > Date.now() && iguales(cookie[2], firmar(cookie[1]));
}

export function pedirSesion(req: Request, res: Response, next: NextFunction): void {
  if (!conClave || sesionValida(req)) next();
  else res.status(401).json({ error: "Escribe la contraseña para entrar." });
}

export function entrar(req: Request, res: Response): void {
  const ip = req.ip ?? "";
  const previo = intentos.get(ip);
  const actual = previo && previo.hasta > Date.now() ? previo : { fallos: 0, hasta: Date.now() + ESPERA };
  if (actual.fallos >= MAX_INTENTOS) {
    res.status(429).json({ error: "Demasiados intentos. Espera 15 minutos." });
    return;
  }
  if (!conClave || !iguales(String(req.body?.clave ?? ""), CLAVE)) {
    if (intentos.size > 1000) intentos.clear();
    intentos.set(ip, { ...actual, fallos: actual.fallos + 1 });
    res.status(401).json({ error: "La contraseña no es correcta." });
    return;
  }
  intentos.delete(ip);
  const vence = String(Date.now() + DURACION);
  res.cookie("sesion", `${vence}.${firmar(vence)}`, {
    httpOnly: true, sameSite: "strict", secure: process.env.NODE_ENV === "production", maxAge: DURACION,
  });
  res.json({ ok: true });
}

export function salir(_req: Request, res: Response): void {
  res.clearCookie("sesion");
  res.json({ ok: true });
}
