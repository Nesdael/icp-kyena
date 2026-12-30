import type { Datos } from "../../../backend/src/tipos";
import { num, pct, promedio } from "../calculos";
import Programas from "./Programas";

function colorDe(texto: string): string {
  const t = texto.toLowerCase();
  if (/roj|atras/.test(t)) return "rojo";
  if (/[aá]mbar|amar|naran|pend/.test(t)) return "ambar";
  if (/azul|proceso/.test(t)) return "azul";
  return "verde";
}

export default function Control({ datos }: { datos: Datos }) {
  const { meta, cl3, slas, gob, barreras } = datos;
  const pendientes = Math.max(meta.conectadosActual - meta.activosMoodleActual, 0);
  const parte = (valor: number, total: number) => pct(total > 0 ? valor / total : 0);

  return (
    <>
      <dl className="cifras">
        <Cifra titulo="Hogares conectados" valor={meta.conectadosActual} total={meta.metaHogares}
          nota={(v) => `${parte(v, meta.metaHogares)} de la meta`} />
        <Cifra titulo="Usuarios registrados" valor={meta.usuariosRegistrados} total={meta.metaHogares}
          nota={(v) => `${parte(v, meta.metaHogares)} de la meta contractual`} />
        <Cifra titulo="Activos en Moodle" valor={meta.activosMoodleActual}
          nota={(v) => `${parte(v, meta.conectadosActual)} de los conectados`} />
        <Cifra titulo="Pendientes por activar" valor={pendientes} alerta={pendientes > 0}
          nota={(v) => `${parte(v, meta.conectadosActual)} de los conectados. Prioridad en campo`} />
        <div>
          <dt>Respuesta a consultas (SLA)</dt>
          <dd>{pct(meta.slaConsultasPct)}</dd>
          <dd className="nota">{meta.slaConsultasMeta}</dd>
        </div>
        <div>
          <dt>Equipo contractual (cláusula 4.9)</dt>
          <dd>{meta.equipoActivos} de {meta.equipoTotal} activos</dd>
          <dd className="nota">{meta.equipoDetalle}. {meta.equipoBadge}</dd>
        </div>
      </dl>

      <Programas datos={datos} />

      <section className="panel">
        <div className="panel-titulo">
          <h2>Cláusula tercera: entregables</h2>
          <span>Cumplimiento general {pct(promedio(cl3.map((e) => e.avance)))}</span>
        </div>
        <div className="tabla-contenedor">
          <table>
            <thead><tr><th>N.°</th><th>Entregable</th><th>Avance</th><th>Estado</th><th>Observación</th></tr></thead>
            <tbody>
              {cl3.map((e) => (
                <tr key={e.num}>
                  <td>{e.num}</td>
                  <td><strong>{e.entregable}</strong></td>
                  <td><Progreso valor={e.avance} color={colorDe(e.estado)} texto={pct(e.avance)} /></td>
                  <td><span className={`etiqueta ${colorDe(e.estado)}`}>{e.estado.charAt(0) + e.estado.slice(1).toLowerCase()}</span></td>
                  <td className="nota">{e.observacion}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>

      <div className="dos-columnas">
        <section className="panel">
          <div className="panel-titulo">
            <h2>Cláusula cuarta: tiempos de atención</h2>
            <span>Cumplimiento {pct(promedio(slas.map((s) => s.avance)))}</span>
          </div>
          <ul className="lista">
            {slas.map((s) => (
              <li key={s.indicador}>
                <p><strong>{s.indicador}</strong></p>
                <Progreso valor={s.avance} color={colorDe(s.color)} texto={s.etiqueta} />
                <p className="nota">{s.detalle}</p>
              </li>
            ))}
          </ul>
        </section>

        <section className="panel">
          <div className="panel-titulo"><h2>Cláusula cuarta: equipo y gobierno</h2></div>
          <ul className="lista">
            {gob.map((g) => (
              <li key={g.item} className="fila">
                <div><p><strong>{g.item}</strong></p><p className="nota">{g.subtitulo}</p></div>
                <span className={`etiqueta ${colorDe(g.color)}`}>{g.badge}</span>
              </li>
            ))}
          </ul>
        </section>
      </div>

      <section className="panel">
        <div className="panel-titulo"><h2>Barreras de entrada</h2></div>
        <ul className="lista">
          {barreras.map((b) => (
            <li key={b.barrera} className="fila">
              <div><p><strong>{b.barrera}</strong></p><p className="nota">{b.descripcion}</p></div>
              <span className={`etiqueta ${/aprob|resuel/i.test(b.estado) ? "verde" : "ambar"}`}>{b.estado}</span>
            </li>
          ))}
        </ul>
      </section>

      <dl className="panel ficha">
        <div><dt>Fase</dt><dd>{meta.faseActual}</dd></div>
        <div><dt>Otrosí</dt><dd>{meta.otrosiEstado}</dd></div>
        <div><dt>PMO</dt><dd>{meta.pmoResponsable}</dd></div>
      </dl>
    </>
  );
}

interface CifraProps {
  titulo: string;
  valor: number;
  nota: (valor: number) => string;
  total?: number; // si viene, muestra "910 de 1.500" y la línea de meta
  alerta?: boolean;
}

function Cifra({ titulo, valor, nota, total, alerta }: CifraProps) {
  return (
    <div>
      <dt>{titulo}</dt>
      <dd className={alerta ? "rojo" : ""}>{total ? `${num(valor)} de ${num(total)}` : num(valor)}</dd>
      <dd className="nota">{nota(valor)}</dd>
      {total ? (
        <dd className="nota barra"><div style={{ width: `${Math.min(valor / total, 1) * 100}%` }} /></dd>
      ) : null}
    </div>
  );
}

function Progreso({ valor, color, texto }: { valor: number; color: string; texto: string }) {
  return (
    <div className="progreso">
      <div className="progreso-pista"><div className={color} style={{ width: `${valor * 100}%` }} /></div>
      <span>{texto}</span>
    </div>
  );
}
