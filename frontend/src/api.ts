import type { Tablero } from "../../backend/src/tipos";

export class SinSesion extends Error {}

async function pedir(url: string, opciones?: RequestInit): Promise<Tablero> {
  const res = await fetch(url, opciones).catch(() => null);
  const cuerpo = await res?.json().catch(() => null);
  if (!res || !cuerpo) throw new Error("No hay conexión con el servidor. Revisa que el backend esté corriendo.");
  if (res.status === 401) throw new SinSesion(cuerpo.error);
  if (!res.ok) throw new Error(cuerpo.error ?? "Algo falló en el servidor.");
  return cuerpo;
}

export const obtenerTablero = () => pedir("/api/tablero");

export const iniciarSesion = (clave: string) =>
  pedir("/api/entrar", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ clave }),
  });

export const cerrarSesion = () => pedir("/api/salir", { method: "POST" });
