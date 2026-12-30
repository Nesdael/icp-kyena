export interface Meta {
  projectName: string;
  projectStart: string; // AAAA-MM-DD
  cutoffDate: string;
  totalWeeks: number;
  faseActual: string;
  otrosiEstado: string;
  pmoResponsable: string;
  metaHogares: number;
  conectadosActual: number;
  usuariosRegistrados: number;
  activosMoodleActual: number;
  usuariosInscritosCurso: number;
  slaConsultasPct: number; // de 0 a 1
  slaConsultasMeta: string;
  slaConsultasBadge: string;
  equipoActivos: number;
  equipoTotal: number;
  equipoDetalle: string;
  equipoBadge: string;
}

export interface SemanaCurva {
  semNum: number;
  semana: string;
  inicio: string;
  fin: string;
  festivo: string;
  nuevos: number;
  acum: number;
  real: number | null;
  hito: string;
  presupuesto: number;
  foco: string;
}

export interface Ruta { ruta: string; inscritos: number; color: string }
export interface Entregable { num: string; entregable: string; avance: number; estado: string; observacion: string }
export interface Sla { indicador: string; avance: number; etiqueta: string; detalle: string; color: string }
export interface Gobierno { item: string; subtitulo: string; badge: string; color: string }
export interface Barrera { barrera: string; descripcion: string; estado: string }

export interface Datos {
  meta: Meta;
  rutas: Ruta[];
  cl3: Entregable[];
  slas: Sla[];
  gob: Gobierno[];
  barreras: Barrera[];
  curva: SemanaCurva[];
}

// Lo que responde GET /api/tablero
export interface Tablero {
  datos: Datos;
  vinculado: boolean; // true si hay una hoja de Google configurada
  archivo: string | null;
  editado: string | null; // última edición de la hoja de Google
  leido: string | null; // fecha y hora ISO de la última lectura
  hojasFaltantes: string[];
  error: string | null;
  conClave: boolean; // true si el tablero pide contraseña
}
