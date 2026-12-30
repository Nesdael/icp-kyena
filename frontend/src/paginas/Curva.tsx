import type { Datos } from "../../../backend/src/tipos";
import { fechaCorta, num, pesos, semanaActual } from "../calculos";

const ANCHO = 1000;
const ALTO = 320;
const M = { izq: 56, der: 28, arriba: 28, abajo: 36 };

export default function Curva({ datos, corte }: { datos: Datos; corte: string }) {
  const { curva, meta } = datos;
  const semana = semanaActual(meta, corte);
  const tope = Math.max(meta.metaHogares, ...curva.map((s) => Math.max(s.acum, s.real ?? 0)));
  const x = (i: number) => M.izq + (i * (ANCHO - M.izq - M.der)) / Math.max(curva.length - 1, 1);
  const y = (v: number) => ALTO - M.abajo - (v / tope) * (ALTO - M.arriba - M.abajo);
  const reales = curva.flatMap((s, i) => (s.real === null ? [] : [{ x: x(i), y: y(s.real), valor: s.real, sobreMeta: s.real >= s.acum }]));

  return (
    <>
      <section className="panel">
        <div className="panel-titulo">
          <h2>Avance hacia {num(meta.metaHogares)} hogares</h2>
          <p className="leyenda">
            <span><i className="muestra meta" /> Meta de hogares conectados</span>
            <span><i className="muestra real" /> Activos en Moodle</span>
          </p>
        </div>
        <div className="tabla-contenedor">
          <svg className="grafica" viewBox={`0 0 ${ANCHO} ${ALTO}`} role="img" aria-label="Meta acumulada y activos en Moodle por semana. Los valores están en la tabla.">
            {[0, 0.25, 0.5, 0.75, 1].map((p) => (
              <g key={p}>
                <line className="guia" x1={M.izq} x2={ANCHO - M.der} y1={y(tope * p)} y2={y(tope * p)} />
                <text x={M.izq - 12} y={y(tope * p) + 4} textAnchor="end">{num(Math.round(tope * p))}</text>
              </g>
            ))}
            <polyline className="linea-meta" points={curva.map((s, i) => `${x(i)},${y(s.acum)}`).join(" ")} />
            <polyline className="linea-real" points={reales.map((r) => `${r.x},${r.y}`).join(" ")} />
            {curva.map((s, i) => (
              <g key={s.semNum}>
                <circle className="punto-meta" cx={x(i)} cy={y(s.acum)} r="5" />
                {(s.real === null || s.real < s.acum) && <text className="valor" x={x(i)} y={y(s.acum) - 12} textAnchor="middle">{num(s.acum)}</text>}
                <text className={s.semNum === semana ? "valor" : ""} x={x(i)} y={ALTO - 10} textAnchor="middle">S{s.semNum}</text>
              </g>
            ))}
            {reales.map((r) => (
              <g key={r.x}>
                <circle className="punto-real" cx={r.x} cy={r.y} r="6" />
                <text className="valor real" x={r.x} y={r.sobreMeta ? r.y - 12 : r.y + 20} textAnchor="middle">{num(r.valor)}</text>
              </g>
            ))}
          </svg>
        </div>
        <p className="nota pie">
          La meta cuenta hogares conectados y la línea verde cuenta activos en Moodle. No son la misma medida: van{" "}
          {num(meta.conectadosActual)} conectados y {num(meta.activosMoodleActual)} activos.
        </p>
      </section>

      <section className="panel">
        <div className="panel-titulo">
          <h2>Plan semanal</h2>
          <span>Presupuesto M1C con 10% VUCA: {pesos(curva.reduce((suma, s) => suma + s.presupuesto, 0))}</span>
        </div>
        <div className="tabla-contenedor">
          <table>
            <thead>
              <tr>
                <th>Semana</th><th>Fechas</th><th className="der">Meta</th><th className="der">Acumulado</th>
                <th className="der">Activos</th><th className="der">Presupuesto M1C</th><th>Hito y foco</th>
              </tr>
            </thead>
            <tbody>
              {curva.map((s) => (
                <tr key={s.semNum} className={s.semNum === semana ? "actual" : ""}>
                  <td><strong>{s.semana}</strong></td>
                  <td className="fechas">
                    {fechaCorta(s.inicio)} al {fechaCorta(s.fin)}
                    {s.festivo !== "Ninguno" && <span className="nota">Festivo: {s.festivo}</span>}
                  </td>
                  <td className="der">{num(s.nuevos)}</td>
                  <td className="der"><strong>{num(s.acum)}</strong></td>
                  <td className="der">{s.real === null ? "Sin dato" : num(s.real)}</td>
                  <td className="der">{pesos(s.presupuesto)}</td>
                  <td><strong>{s.hito}</strong><p className="nota">{s.foco}</p></td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>
    </>
  );
}
