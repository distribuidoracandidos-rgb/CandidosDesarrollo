import { Link, useLocation } from "react-router-dom";
import { useAuth } from "../context/AuthContext";
import "../styles/AdminHeader.css";

function AdminHeader({ titulo, mostrarVolver }) {
  const { logout } = useAuth();
  const location = useLocation();

  return (
    <div className="admin-header">
      <div className="admin-header-textos">
        {mostrarVolver && (
          <Link to="/admin/clientes" className="admin-volver">
            ← Clientes
          </Link>
        )}
        <h1>{titulo}</h1>
      </div>

      <nav className="admin-header-nav">
        <Link className={location.pathname === "/admin" ? "active" : ""} to="/admin">Panel</Link>
        <Link className={location.pathname === "/pedidos-recibidos" ? "active" : ""} to="/pedidos-recibidos">Pedidos</Link>
        <Link className={location.pathname.startsWith("/admin/clientes") ? "active" : ""} to="/admin/clientes">Clientes y ventas</Link>
      </nav>
      <button className="admin-logout" onClick={logout}>
        Salir
      </button>
    </div>
  );
}

export default AdminHeader;

