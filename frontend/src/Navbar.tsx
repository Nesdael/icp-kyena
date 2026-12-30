import { NavLink } from "react-router";
import { LogOut } from "lucide-react";

const ENLACES = [
  { ruta: "/", texto: "Control contractual" },
  { ruta: "/curva", texto: "Curva 8 semanas" },
];

interface Props {
  vinculado: boolean;
  onSalir?: () => void;
}

export default function Navbar({ vinculado, onSalir }: Props) {
  return (
    <header className="navbar">
      <div className="navbar-contenido">
        <NavLink to="/" className="navbar-logo">
          <img src="/logo-alcaldia.png" alt="Alcaldía de Barranquilla, ir al inicio" width="792" height="180" />
        </NavLink>

        <nav className="navbar-enlaces" aria-label="Principal">
          {ENLACES.map((e) => (
            <NavLink key={e.ruta} to={e.ruta} end>
              <span>{e.texto}</span>
            </NavLink>
          ))}
        </nav>

        <div className="navbar-acciones">
          {vinculado && <span className="navbar-vinculado">Hoja vinculada</span>}
          {onSalir && (
            <button className="boton boton-suave" onClick={onSalir} aria-label="Salir">
              <LogOut size={16} aria-hidden /> <span>Salir</span>
            </button>
          )}
        </div>
      </div>
    </header>
  );
}
