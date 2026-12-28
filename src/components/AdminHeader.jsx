import { Link } from "react-router-dom";
import { useAuth } from "../context/AuthContext";
import "../styles/AdminHeader.css";

function AdminHeader({ titulo, mostrarVolver }) {
  const { logout } = useAuth();
  return (
    <header className="admin-header">
      <div className="admin-header-brand">
        <Link to="/admin" className="admin-brand-mark" aria-label="Candido's Administración">
          <span className="admin-brand-symbol">C</span>
          <span className="admin-brand-words"><strong>CANDIDO’S</strong><small>ADMINISTRACIÓN</small></span>
        </Link>
        <span className="admin-header-divider" />
        <div className="admin-header-textos">
          {mostrarVolver && <Link to="/admin/clientes" className="admin-volver">← Clientes</Link>}
          <h1>{titulo}</h1>
        </div>
      </div>
      <button className="admin-logout" onClick={logout}>Salir</button>
    </header>
  );
}
export default AdminHeader;
