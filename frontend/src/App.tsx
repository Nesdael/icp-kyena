import { useEffect, useState } from "react";
import { Link, Route, Routes, useLocation } from "react-router";
import { Printer } from "lucide-react";
import type { Tablero } from "../../backend/src/tipos";
import { cerrarSesion, obtenerTablero, SinSesion } from "./api";
import { fechaCorta, fechaLarga, hoyISO, semanaActual, sumarDias } from "./calculos";
import Entrar from "./Entrar";
import Navbar from "./Navbar";
import Control from "./paginas/Control";
import Curva from "./paginas/Curva";

const TITULOS: Record<string, string> = {
  "/": "Tablero de Control - Contrato No 027-2026",
  "/curva": "Curva de 8 semanas",
};

const fechaHora = (iso: string) => new Date(iso).toLocaleString("es-CO", { dateStyle: "medium", timeStyle: "short" });

function textoFuente(t: Tablero): string {
  if (!t.vinculado) return `Datos base del ${fechaLarga(t.datos.meta.cutoffDate)}. Falta vincular la hoja de Google.`;
  if (!t.leido) return "Sin conexión con la hoja vinculada.";
  const edicion = t.editado ? `editado el ${fechaHora(t.editado)}, ` : "";
  return `${t.archivo}, ${edicion}leído el ${fechaHora(t.leido)}`;
}

export default function App() {
  const [tablero, setTablero] = useState<Tablero | null>(null);
  const [error, setError] = useState("");
  const [hoy, setHoy] = useState(hoyISO);
  const [corteElegido, setCorteElegido] = useState(""); // vacío = hoy
  const [sinSesion, setSinSesion] = useState(false);
  const { pathname } = useLocation();
  const vinculado = tablero?.vinculado;

  // Con la hoja vinculada pregunta cada 5 segundos si cambió, solo si la pestaña está a la vista.
  useEffect(() => {
    if (sinSesion) return;
    let fallo = false;
    const cargar = async () => {
      setHoy(hoyISO());
      try {
        setTablero(await obtenerTablero());
        if (fallo) setError("");
        fallo = false;
      } catch (e) {
        if (e instanceof SinSesion) return setSinSesion(true);
        fallo = true;
        setError((e as Error).message);
      }
    };
    cargar();
    const alVolver = () => document.visibilityState === "visible" && cargar();
    document.addEventListener("visibilitychange", alVolver);
    const reloj = vinculado ? setInterval(alVolver, 5000) : undefined;
    return () => {
      document.removeEventListener("visibilitychange", alVolver);
      clearInterval(reloj);
    };
  }, [vinculado, sinSesion]);

  async function salir() {
    try {
      await cerrarSesion();
      setTablero(null);
      setSinSesion(true);
    } catch (e) {
      setError((e as Error).message);
    }
  }

  if (sinSesion) return <Entrar onEntrar={() => setSinSesion(false)} />;
  if (!tablero) return <p className="cargando" role="status">{error || "Cargando el tablero"}</p>;

  const { datos } = tablero;
  const corte = corteElegido || hoy;
  const semana = semanaActual(datos.meta, corte);
  const inicio = sumarDias(datos.meta.projectStart, (semana - 1) * 7);

  return (
    <>
      <Navbar vinculado={tablero.vinculado} onSalir={tablero.conClave ? salir : undefined} />

      <main className="pagina">
        <div className="encabezado">
          <div>
            <h1>{TITULOS[pathname] ?? "Página no encontrada"}</h1>
            {pathname === "/" && <p>{datos.meta.projectName}</p>}
            <p>
              Semana {semana} de {datos.meta.totalWeeks}, del {fechaCorta(inicio)} al {fechaCorta(sumarDias(inicio, 6))}
            </p>
            <p className="fuente">{textoFuente(tablero)}</p>
          </div>
          <div className="encabezado-acciones">
            <label className="corte">
              Fecha de corte
              <input type="date" value={corte} onChange={(e) => setCorteElegido(e.target.value)} />
            </label>
            {corte !== hoy && (
              <button className="boton boton-suave" onClick={() => setCorteElegido("")}>Volver a hoy</button>
            )}
            <button className="boton boton-suave" onClick={() => window.print()}>
              <Printer size={16} aria-hidden /> Imprimir
            </button>
          </div>
        </div>

        {(error || tablero.error) && <p className="aviso aviso-error" role="alert">{error || tablero.error}</p>}
        {tablero.hojasFaltantes.length > 0 && (
          <p className="aviso">
            No se encontraron datos en estas pestañas de la hoja: {tablero.hojasFaltantes.join(", ")}. Esas secciones muestran los datos base.
          </p>
        )}

        <Routes>
          <Route path="/" element={<Control datos={datos} />} />
          <Route path="/curva" element={<Curva datos={datos} corte={corte} />} />
          <Route path="*" element={<p>Esta página no existe. <Link to="/">Ir al inicio</Link></p>} />
        </Routes>
      </main>
    </>
  );
}
