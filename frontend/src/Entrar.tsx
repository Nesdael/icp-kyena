import { useState } from "react";
import { iniciarSesion } from "./api";

export default function Entrar({ onEntrar }: { onEntrar: () => void }) {
  const [clave, setClave] = useState("");
  const [error, setError] = useState("");
  const [ocupado, setOcupado] = useState(false);

  async function enviar(e: React.FormEvent) {
    e.preventDefault();
    setOcupado(true);
    setError("");
    try {
      await iniciarSesion(clave);
      onEntrar();
    } catch (err) {
      setError((err as Error).message);
      setOcupado(false);
    }
  }

  return (
    <main className="entrar">
      <form className="panel" onSubmit={enviar}>
        <img src="/logo-alcaldia.png" alt="Alcaldía de Barranquilla" width="792" height="180" />
        <div>
          <h1>Internet con Propósito</h1>
          <p className="nota">Contrato 027-2026, operado por Riwi y <span style={{ whiteSpace: "nowrap" }}>K-YENA</span></p>
        </div>
        <label>
          Contraseña del equipo
          <input type="password" autoComplete="current-password" required autoFocus value={clave} onChange={(e) => setClave(e.target.value)} />
        </label>
        {error && <p className="aviso aviso-error" role="alert">{error}</p>}
        <button className="boton boton-principal" disabled={ocupado}>{ocupado ? "Entrando" : "Entrar"}</button>
      </form>
    </main>
  );
}
