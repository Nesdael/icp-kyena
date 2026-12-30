import type { Datos } from "../../../backend/src/tipos";
import { num, pct } from "../calculos";

// Color que viene en la hoja -> clase del CSS
function acento(color: string): string {
  const c = color.toLowerCase();
  if (/dor|amb|[aá]mb|oro/.test(c)) return "dorado";
  if (/ver/.test(c)) return "verde";
  if (/vio|mor/.test(c)) return "violeta";
  return "azul";
}

export default function Programas({ datos }: { datos: Datos }) {
  const { meta, rutas } = datos;
  const total = rutas.reduce((suma, r) => suma + r.inscritos, 0);
  const deLaMeta = meta.usuariosInscritosCurso / Math.max(meta.metaHogares, 1);

  return (
    <section className="panel">
      <div className="panel-titulo">
        <h2>Inscritos por programa</h2>
        <span>Un hogar es un usuario</span>
      </div>
      <div className="programas">
        <div>
          <h3>Usuarios inscritos a algún curso</h3>
          <p className="programa-total">{num(meta.usuariosInscritosCurso)}</p>
          <p className="nota">{pct(deLaMeta)} de la meta de {num(meta.metaHogares)} hogares</p>
          <div className="barra violeta"><div style={{ width: `${Math.min(deLaMeta, 1) * 100}%` }} /></div>
        </div>
        <ul>
          {rutas.map((r) => {
            const parte = total > 0 ? r.inscritos / total : 0;
            return (
              <li key={r.ruta}>
                <div className="programa-fila">
                  <h3>{r.ruta}</h3>
                  <p><strong>{num(r.inscritos)}</strong> <span className="nota">{pct(parte)}</span></p>
                </div>
                <div className={`barra ${acento(r.color)}`}><div style={{ width: `${parte * 100}%` }} /></div>
              </li>
            );
          })}
          <li className="nota">Total en las {rutas.length} rutas: {num(total)} inscritos</li>
        </ul>
      </div>
    </section>
  );
}
