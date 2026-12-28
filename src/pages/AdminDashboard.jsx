import { Link } from "react-router-dom";
import AdminHeader from "../components/AdminHeader";
import "../styles/AdminDashboard.css";

function AdminDashboard() {
  return (
    <main className="admin-dashboard">
      <AdminHeader titulo="Panel de administración" />
      <p className="admin-dashboard-intro">
        Elegí qué área querés gestionar. Este espacio es privado y requiere iniciar sesión como administrador.
      </p>
      <div className="admin-dashboard-grid">
        <Link to="/pedidos-recibidos" className="admin-dashboard-card">
          <span className="admin-dashboard-icon" aria-hidden="true">📦</span>
          <span className="admin-dashboard-card-title">Pedidos recibidos</span>
          <span className="admin-dashboard-card-description">Revisar pedidos realizados desde la tienda y gestionar su comprobante.</span>
          <span className="admin-dashboard-link">Abrir pedidos →</span>
        </Link>
        <Link to="/admin/clientes" className="admin-dashboard-card">
          <span className="admin-dashboard-icon" aria-hidden="true">👥</span>
          <span className="admin-dashboard-card-title">Clientes y ventas</span>
          <span className="admin-dashboard-card-description">Consultar clientes, registrar ventas y revisar comprobantes.</span>
          <span className="admin-dashboard-link">Abrir administración →</span>
        </Link>
      </div>
    </main>
  );
}

export default AdminDashboard;
