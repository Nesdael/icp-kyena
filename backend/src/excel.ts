import ExcelJS from "exceljs";
import JSZip from "jszip";
import type { Datos, Meta, Ruta, SemanaCurva } from "./tipos.js";

type Valor = string | number | boolean | Date | null;
type Fila = Record<string, Valor>;

// Parametro en la hoja -> campo del tablero
const TEXTOS: Record<string, keyof Meta> = {
  nombre_proyecto: "projectName",
  fase_actual: "faseActual",
  otrosi_estado: "otrosiEstado",
  pmo_responsable: "pmoResponsable",
  sla_consultas_meta: "slaConsultasMeta",
  sla_consultas_badge: "slaConsultasBadge",
  equipo_detalle: "equipoDetalle",
  equipo_badge: "equipoBadge",
};
const NUMEROS: Record<string, keyof Meta> = {
  total_semanas: "totalWeeks",
  meta_hogares: "metaHogares",
  hogares_conectados: "conectadosActual",
  hogares_conectados_actual: "conectadosActual",
  usuarios_registrados: "usuariosRegistrados",
  hogares_registrados: "usuariosRegistrados",
  registrados: "usuariosRegistrados",
  ingresos_moodle_activos: "activosMoodleActual",
  ingresos_moodle_actual: "activosMoodleActual",
  usuarios_inscritos_curso: "usuariosInscritosCurso",
  personas_curso_iniciado: "usuariosInscritosCurso",
  equipo_activos: "equipoActivos",
  equipo_total: "equipoTotal",
};
const FECHAS: Record<string, keyof Meta> = {
  fecha_inicio_proyecto: "projectStart",
  fecha_corte: "cutoffDate",
};

// ---------- Leer celdas ----------

function valor(celda: ExcelJS.Cell): Valor {
  // Si es fórmula interesa el resultado, no la fórmula
  const v = celda.formula ? celda.result : celda.value;
  if (v === null || v === undefined) return null;
  if (typeof v !== "object" || v instanceof Date) return v;
  if ("error" in v) return null;
  return celda.text;
}

const texto = (v: Valor | undefined): string => (v === null || v === undefined ? "" : String(v).trim());

function numero(v: Valor | undefined): number | null {
  if (texto(v) === "") return null;
  const n = Number(v);
  return Number.isNaN(n) ? null : n;
}

// Acepta 0.65, 65, "65%" y "65,5%"
function avance(v: Valor | undefined): number {
  const n = typeof v === "number" ? v : parseFloat(texto(v).replace("%", "").replace(",", "."));
  if (Number.isNaN(n)) return 0;
  const esPorcentaje = n > 1 || texto(v).includes("%");
  return Math.min(Math.max(esPorcentaje ? n / 100 : n, 0), 1);
}

function fecha(v: Valor | undefined): string {
  if (v instanceof Date) return v.toISOString().slice(0, 10);
  if (typeof v === "number" && v > 20000 && v < 80000) {
    return new Date((v - 25569) * 86400000).toISOString().slice(0, 10);
  }
  const s = texto(v);
  if (/^\d{4}-\d{2}-\d{2}/.test(s)) return s.slice(0, 10);
  const m = s.match(/^(\d{1,2})[/-](\d{1,2})[/-](\d{2,4})$/);
  if (!m) return "";
  const anio = m[3].length === 2 ? `20${m[3]}` : m[3];
  return `${anio}-${m[2].padStart(2, "0")}-${m[1].padStart(2, "0")}`;
}

// "Hogares Registrados" y "Hogares_Registrados" son el mismo parámetro
const clave = (v: Valor | undefined): string =>
  texto(v).toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, "").replace(/[^a-z0-9]+/g, "_").replace(/^_|_$/g, "");

// Convierte una hoja con encabezados en la fila 1 en una lista de objetos
function filas(libro: ExcelJS.Workbook, nombre: string): Fila[] {
  const hoja = libro.getWorksheet(nombre);
  if (!hoja) return [];
  const lista: Fila[] = [];
  hoja.eachRow((row, n) => {
    if (n === 1) return;
    const fila: Fila = {};
    hoja.getRow(1).eachCell((celda, col) => {
      fila[texto(valor(celda))] = valor(row.getCell(col));
    });
    lista.push(fila);
  });
  return lista;
}

// ---------- Leer hojas ----------

function leerMeta(filasHoja: Fila[], base: Meta, inscritosPorRuta: number | null): Meta {
  // Si la hoja no trae el total de inscritos, se usa la suma de las rutas
  const cambios: Record<string, string | number> = {};
  if (inscritosPorRuta !== null) cambios.usuariosInscritosCurso = inscritosPorRuta;
  for (const f of filasHoja) {
    const k = clave(f.Parametro ?? f["Parámetro"]);
    const num = numero(f.Valor_Numero);
    if (TEXTOS[k] && texto(f.Valor_Texto)) cambios[TEXTOS[k]] = texto(f.Valor_Texto);
    if (NUMEROS[k] && num !== null) cambios[NUMEROS[k]] = num;
    if (k === "sla_consultas_pct" && num !== null) cambios.slaConsultasPct = avance(num);
    if (FECHAS[k] && fecha(f.Valor_Fecha)) cambios[FECHAS[k]] = fecha(f.Valor_Fecha);
  }
  return { ...base, ...cambios };
}

function leerCurva(filasHoja: Fila[]): SemanaCurva[] {
  let acum = 0;
  return filasHoja.filter((f) => texto(f.Semana)).map((f, i) => {
    const nuevos = numero(f.Meta_Nuevos) ?? 0;
    acum += nuevos;
    return {
      semNum: numero(f.Semana_Num) ?? i + 1,
      semana: texto(f.Semana),
      inicio: fecha(f.Fecha_Inicio_Sem),
      fin: fecha(f.Fecha_Fin_Sem),
      festivo: texto(f.Festivo) || "Ninguno",
      nuevos,
      acum,
      real: numero(f.Real_Activos_Moodle),
      hito: texto(f.Hito),
      presupuesto: numero(f.Presupuesto_M1C_VUCA) ?? 0,
      foco: texto(f.Foco_Operativo),
    };
  });
}

function leerRutas(filasHoja: Fila[]): Ruta[] {
  return filasHoja
    .map((f) => ({
      ruta: texto(f.Programa_Ruta ?? f.Ruta ?? f.Programa),
      inscritos: numero(f.Inscritos) ?? 0,
      color: texto(f.Color_Acento ?? f.Color),
    }))
    .filter((r) => r.ruta && !/^(total|nota:)/i.test(r.ruta));
}

// ExcelJS falla con algunos gráficos, imágenes y comentarios. El tablero solo usa las celdas, así que se quitan antes de leer.
const EXTRAS = ["drawing", "legacyDrawing", "picture", "hyperlinks", "tableParts"];

async function soloCeldas(archivo: Buffer): Promise<ExcelJS.Buffer> {
  const zip = await JSZip.loadAsync(archivo);
  zip.remove("xl/drawings");
  zip.remove("xl/worksheets/_rels");
  return (await zip.generateAsync({ type: "nodebuffer" })) as unknown as ExcelJS.Buffer;
}

// Si falta una hoja o no trae filas, esa sección conserva los datos base
export async function leerExcel(archivo: Buffer, base: Datos): Promise<{ datos: Datos; hojasFaltantes: string[] }> {
  const libro = new ExcelJS.Workbook();
  await libro.xlsx.load(await soloCeldas(archivo), { ignoreNodes: EXTRAS });

  const hojasFaltantes: string[] = [];
  function leer<T>(hoja: string, convertir: (f: Fila[]) => T[], respaldo: T[]): T[] {
    const lista = convertir(filas(libro, hoja));
    if (lista.length) return lista;
    hojasFaltantes.push(hoja);
    return respaldo;
  }

  const parametros = leer("Parametros", (f) => f, []);
  const rutas = leer("Inscripcion_Por_Ruta", leerRutas, base.rutas);
  const sumaRutas = hojasFaltantes.includes("Inscripcion_Por_Ruta") ? null : rutas.reduce((s, r) => s + r.inscritos, 0);

  const datos: Datos = {
    meta: leerMeta(parametros, base.meta, sumaRutas),
    rutas,
    cl3: leer("Clausula_3_Entregables", (hoja) => hoja.filter((f) => texto(f.Entregable)).map((f) => ({
      num: texto(f.Num),
      entregable: texto(f.Entregable),
      avance: avance(f.Avance),
      estado: texto(f.Estado).replace(/\s*hito\s*1/i, "") || "EN PROCESO",
      observacion: texto(f.Observacion ?? f["Observación"]),
    })), base.cl3),
    slas: leer("Clausula_4_SLAs", (hoja) => hoja.filter((f) => texto(f.Indicador)).map((f) => ({
      indicador: texto(f.Indicador),
      avance: avance(f.Avance_Pct),
      etiqueta: texto(f.Etiqueta_Valor),
      detalle: texto(f.Detalle),
      color: texto(f.Color_Estado) || "Verde",
    })), base.slas),
    gob: leer("Clausula_4_Gobernanza", (hoja) => hoja.filter((f) => texto(f.Item)).map((f) => ({
      item: texto(f.Item),
      subtitulo: texto(f.Subtitulo ?? f["Subtítulo"]),
      badge: texto(f.Estado_Badge),
      color: texto(f.Color_Badge) || "Verde",
    })), base.gob),
    barreras: leer("Barreras_Entrada", (hoja) => hoja.filter((f) => texto(f.Barrera)).map((f) => ({
      barrera: texto(f.Barrera),
      descripcion: texto(f.Descripcion ?? f["Descripción"]),
      estado: texto(f.Estado),
    })), base.barreras),
    curva: leer("Curva_Semanal", leerCurva, base.curva),
  };
  return { datos, hojasFaltantes };
}
