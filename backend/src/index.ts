import "./entorno.js"; // primero: carga el .env
import { existsSync } from "node:fs";
import { readFile } from "node:fs/promises";
import path from "node:path";
import express from "express";
import { leerExcel } from "./excel.js";
import { descargarHoja, hayGoogle } from "./google.js";
import { conClave, entrar, pedirSesion, salir } from "./sesion.js";
import type { Datos, Tablero } from "./tipos.js";

const PORT = Number(process.env.PORT) || 3000;
const ESPERA = 15000; // la hoja se lee máximo cada 15 segundos
const DIST = path.resolve("../frontend/dist");

if (process.env.NODE_ENV === "production" && !conClave) {
  throw new Error("Falta la variable CLAVE. Sin contraseña no se publica el tablero.");
}

const base = JSON.parse(await readFile("src/datos-base.json", "utf-8")) as Datos;
let tablero: Tablero = { datos: base, vinculado: hayGoogle, archivo: null, editado: null, leido: null, hojasFaltantes: [], error: null, conClave };
let proximaLectura = 0;
let lectura: Promise<void> | null = null;

async function leerHoja(): Promise<void> {
  try {
    const { archivo, nombre, editado } = await descargarHoja();
    const leida = await leerExcel(archivo, base);
    if (editado !== tablero.editado) {
      const m = leida.datos.meta;
      console.log(`Hoja leída: ${nombre}, editada ${editado}. Conectados ${m.conectadosActual}, registrados ${m.usuariosRegistrados}, activos ${m.activosMoodleActual}, inscritos ${m.usuariosInscritosCurso}`);
    }
    tablero = {
      ...leida, vinculado: true, archivo: nombre, editado, leido: new Date().toISOString(), error: null, conClave,
    };
  } catch (e) {
    // Se conservan los últimos datos buenos y se avisa en la página
    console.error("Error leyendo Google Sheets:", e instanceof Error ? e.message : e);
    tablero = { ...tablero, error: "No se pudo leer Google Sheets. Se muestran los últimos datos disponibles." };
  }
  proximaLectura = Date.now() + ESPERA;
}

// Una sola lectura a la vez, aunque haya varias personas mirando
async function actualizar(): Promise<void> {
  if (!hayGoogle || Date.now() < proximaLectura) return;
  lectura ??= leerHoja().finally(() => { lectura = null; });
  await lectura;
}

const app = express();
app.set("trust proxy", 1); // en la nube hay un proxy delante

app.post("/api/entrar", express.json({ limit: "1kb" }), entrar);
app.post("/api/salir", salir);

app.get("/api/tablero", pedirSesion, async (_req, res) => {
  await actualizar();
  res.set("Cache-Control", "no-store").json(tablero);
});

// Con "npm run build" el mismo servidor entrega la página
if (existsSync(DIST)) {
  app.use(express.static(DIST));
  app.get("/{*ruta}", (_req, res) => res.sendFile(path.join(DIST, "index.html")));
}

// Sin contraseña solo responde en este equipo
app.listen(PORT, conClave ? "0.0.0.0" : "127.0.0.1", () => console.log(`Backend listo en el puerto ${PORT}`));
