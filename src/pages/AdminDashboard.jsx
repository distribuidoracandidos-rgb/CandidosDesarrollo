import { useEffect, useMemo, useState } from "react";
import { Link } from "react-router-dom";
import { supabase } from "../services/supabaseClient";
import AdminHeader from "../components/AdminHeader";
import "../styles/AdminDashboard.css";

const pesos = (n) => `$ ${Number(n || 0).toLocaleString("es-AR", { maximumFractionDigits: 2 })}`;
const inicioDelDia = () => { const d = new Date(); d.setHours(0,0,0,0); return d; };

export default function AdminDashboard() {
  const [ventas, setVentas] = useState([]);
  const [pedidos, setPedidos] = useState([]);
  const [items, setItems] = useState([]);
  const [cargando, setCargando] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    let activo = true;
    async function cargar() {
      setCargando(true); setError("");
      const [v, p, i] = await Promise.all([
        supabase.from("comprobantes_ventas").select("id,total,creado_en,cliente_id,comprobantes_ventas_items(producto,cantidad,subtotal)").order("creado_en", { ascending: false }),
        supabase.from("pedidos").select("id,creado_en,total,estado"),
        supabase.from("comprobantes_ventas_items").select("producto,cantidad,subtotal")
      ]);
      if (!activo) return;
      if (v.error) setError(`No se pudieron cargar las métricas: ${v.error.message}`);
      setVentas(v.data || []); setPedidos(p.data || []); setItems(i.data || []);
      setCargando(false);
    }
    cargar(); return () => { activo = false; };
  }, []);

  const hoy = inicioDelDia();
  const ventasHoy = useMemo(() => ventas.filter(v => new Date(v.creado_en) >= hoy), [ventas]);
  const totalHoy = ventasHoy.reduce((s,v) => s + Number(v.total || 0), 0);
  const totalMes = ventas.filter(v => { const d = new Date(v.creado_en); const n = new Date(); return d.getMonth() === n.getMonth() && d.getFullYear() === n.getFullYear(); }).reduce((s,v) => s + Number(v.total || 0), 0);
  const ticketPromedio = ventas.length ? ventas.reduce((s,v) => s + Number(v.total || 0), 0) / ventas.length : 0;
  const productos = useMemo(() => { const m = new Map(); items.forEach(i => m.set(i.producto, (m.get(i.producto)||0) + Number(i.cantidad||0))); return [...m.entries()].sort((a,b)=>b[1]-a[1]).slice(0,5); }, [items]);
  const pedidosPendientes = pedidos.filter(p => !["completado","entregado","cancelado"].includes(String(p.estado||"").toLowerCase())).length;

  return <div className="admin-page admin-dashboard-page">
    <AdminHeader titulo="Panel de gestión" />
    <main className="admin-dashboard-content">
      <div className="admin-dashboard-intro"><div><span>GESTIÓN COMERCIAL</span><h2>Resumen del negocio</h2><p>Pedidos, ventas y actividad de Candido’s en un solo lugar.</p></div><Link to="/" className="admin-link-sitio">Ver sitio ↗</Link></div>
      {error && <p className="admin-alerta">{error}</p>}
      <section className="admin-dashboard-accesos">
        <Link to="/pedidos-recibidos" className="admin-access-card admin-access-orders"><span className="admin-access-icon">▤</span><div><strong>Pedidos recibidos</strong><small>Revisar pedidos y emitir comprobantes</small></div><b>{pedidos.length}</b></Link>
        <Link to="/admin/clientes" className="admin-access-card"><span className="admin-access-icon">♙</span><div><strong>Clientes y ventas</strong><small>Historial, cuentas y nuevas ventas</small></div><span>→</span></Link>
      </section>
      <div className="admin-dashboard-section-title"><div><h3>Indicadores</h3><p>Calculados a partir de los comprobantes emitidos.</p></div><span>Actualizado al ingresar</span></div>
      {cargando ? <p className="admin-vacio">Cargando indicadores...</p> : <section className="admin-kpi-grid">
        <article className="admin-kpi"><span>Ventas de hoy</span><strong>{pesos(totalHoy)}</strong><small>{ventasHoy.length} comprobante(s)</small></article>
        <article className="admin-kpi"><span>Facturación del mes</span><strong>{pesos(totalMes)}</strong><small>Mes en curso</small></article>
        <article className="admin-kpi"><span>Ticket promedio</span><strong>{pesos(ticketPromedio)}</strong><small>Sobre {ventas.length} ventas registradas</small></article>
        <article className="admin-kpi"><span>Pedidos por gestionar</span><strong>{pedidosPendientes}</strong><small>{pedidos.length} pedidos recibidos en total</small></article>
      </section>}
      <section className="admin-dashboard-bottom"><div className="admin-dashboard-panel"><h3>Productos más vendidos</h3>{productos.length ? productos.map(([nombre,cantidad])=><div className="admin-top-product" key={nombre}><span>{nombre}</span><strong>{cantidad.toLocaleString("es-AR")} u.</strong></div>) : <p className="admin-vacio">Todavía no hay productos en comprobantes.</p>}</div><div className="admin-dashboard-panel"><h3>Actividad</h3><div className="admin-activity-row"><span>Comprobantes emitidos</span><strong>{ventas.length}</strong></div><div className="admin-activity-row"><span>Pedidos recibidos</span><strong>{pedidos.length}</strong></div><p className="admin-dashboard-note">Las métricas de rentabilidad y margen se podrán incorporar cuando registremos el costo de compra de cada producto.</p></div></section>
    </main>
  </div>;
}
