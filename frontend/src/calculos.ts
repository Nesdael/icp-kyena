import type { Meta } from "../../backend/src/tipos";

// ---------- Fechas (siempre como texto AAAA-MM-DD) ----------

const MESES = ["ene", "feb", "mar", "abr", "may", "jun", "jul", "ago", "sep", "oct", "nov", "dic"];
const DIA = 86400000;

export function hoyISO(): string {
  const d = new Date();
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
}

const diasEntre = (a: string, b: string) => Math.round((Date.parse(b) - Date.parse(a)) / DIA);
export const sumarDias = (f: string, dias: number) => new Date(Date.parse(f) + dias * DIA).toISOString().slice(0, 10);

export function fechaCorta(f: string): string {
  if (!f) return "sin fecha";
  const [, m, d] = f.split("-").map(Number);
  return `${d} ${MESES[m - 1]}`;
}
export const fechaLarga = (f: string) => (f ? `${fechaCorta(f)} ${f.slice(0, 4)}` : "sin fecha");

// ---------- Formato ----------

export const num = (n: number) => n.toLocaleString("es-CO", { useGrouping: true });
export const pct = (n: number) => `${(n * 100).toLocaleString("es-CO", { maximumFractionDigits: 1 })}%`;

export const pesos = (n: number) => `$${num(n)}`;
export const promedio = (lista: number[]) => lista.reduce((a, b) => a + b, 0) / Math.max(lista.length, 1);

// ---------- Semanas ----------

export function semanaActual(meta: Meta, corte: string): number {
  const semana = Math.floor(diasEntre(meta.projectStart, corte) / 7) + 1;
  return Math.min(Math.max(semana, 1), meta.totalWeeks);
}
