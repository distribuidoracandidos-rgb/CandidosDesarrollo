import { useEffect, useMemo, useState } from "react";
import { Link } from "react-router-dom";
import { supabase } from "../services/supabaseClient";
import AdminHeader from "../components/AdminHeader";
import "../styles/AdminDashboard.css";

const pesos = (n) => `$ ${Number(n || 0).toLocaleString("es-AR", { maximumFractionDigits: 0 })}`;
const fechaCorta = (d) => new Intl.DateTimeFormat("es-AR", { day: "2-digit", month: "short" }).format(d);
const inicioDia = (d = new Date()) => new Date(d.getFullYear(), d.getMonth(), d.getDate());

export default function AdminDashboard() {
  const [ventas, setVentas] = useState([]);
  const [pedidos, setPedidos] = useState([]);
  const [items, setItems] = useState([]);
  const [cargando, setCargando] = useState(true);
  const [error, setError] = useState("");
  const [actualizado, setActualizado] = useState(null);

  useEffect(() => {
    let activo = true;
    async function cargar() {
      setCargando(true);
      setError("");
      const [v, p, i] = await Promise.all([
        supabase.from("comprobantes_ventas").select("id,total,creado_en,cliente_id,numero,comprobantes_ventas_items(producto,cantidad,subtotal)").order("creado_en", { ascending: false }),
        supabase.from("pedidos").select("id,creado_en,total,estado").order("creado_en", { ascending: false }),
        supabase.from("comprobantes_ventas_items").select("producto,cantidad,subtotal")
      ]);
      if (!activo) return;
      if (v.error || p.error || i.error) {
        const problemas = [v.error, p.error, i.error].filter(Boolean).map(e => e.message);
        setError(`No se pudieron cargar todos los indicadores: ${problemas.join(" · ")}`);
      }
      setVentas(v.data || []);
      setPedidos(p.data || []);
      setItems(i.data || []);
      setActualizado(new Date());
      setCargando(false);
    }
    cargar();
    return () => { activo = false; };
  }, []);

  const ahora = new Date();
  const hoy = inicioDia(ahora);
  const inicioSemana = new Date(hoy);
  inicioSemana.setDate(hoy.getDate() - ((hoy.getDay() + 6) % 7));
  const inicioMes = new Date(ahora.getFullYear(), ahora.getMonth(), 1);
  const total = (lista) => lista.reduce((s, v) => s + Number(v.total || 0), 0);
  const ventasHoy = ventas.filter(v => new Date(v.creado_en) >= hoy);
  const ventasSemana = ventas.filter(v => new Date(v.creado_en) >= inicioSemana);
  const ventasMes = ventas.filter(v => new Date(v.creado_en) >= inicioMes);
  const totalMes = total(ventasMes);
  const promedio = ventas.length ? total(ventas) / ventas.length : 0;
  const pendientes = pedidos.filter(p => !["completado", "entregado", "cancelado"].includes(String(p.estado || "").toLowerCase()));

  const topProductos = useMemo(() => {
    const mapa = new Map();
    items.forEach(i => mapa.set(i.producto || "Producto", (mapa.get(i.producto || "Producto") || 0) + Number(i.cantidad || 0)));
    return [...mapa.entries()].sort((a, b) => b[1] - a[1]).slice(0, 5);
  }, [items]);
  const maxProducto = Math.max(1, ...topProductos.map(x => x[1]));

  const dias = useMemo(() => Array.from({ length: 7 }, (_, idx) => {
    const d = new Date(inicioSemana);
    d.setDate(d.getDate() + idx);
    const monto = ventas.filter(v => inicioDia(new Date(v.creado_en)).getTime() === d.getTime()).reduce((s, v) => s + Number(v.total || 0), 0);
    return { fecha: d, monto };
  }), [ventas, inicioSemana.getTime()]);
  const maxDia = Math.max(1, ...dias.map(d => d.monto));

  return <div className="admin-dashboard-page">
    <AdminHeader titulo="Candido’s · Administración" />
    <main className="admin-dashboard-content">
      <section className="admin-welcome">
        <div>
          <span className="admin-eyebrow">CENTRO DE CONTROL · DISTRIBUIDORA MAYORISTA</span>
          <h2>Resumen del negocio</h2>
          <p>Un vistazo a tus ventas, pedidos y movimiento comercial.</p>
        </div>
        <div className="admin-welcome-side">
          <span className="admin-live-dot" />
          <span>{actualizado ? `Actualizado ${actualizado.toLocaleTimeString("es-AR", { hour: "2-digit", minute: "2-digit" })}` : "Conectando datos"}</span>
          <Link to="/" className="admin-site-link">Ver tienda ↗</Link>
        </div>
      </section>

      {error && <div className="admin-dashboard-error">{error}</div>}

      <section className="admin-dashboard-section">
        <div className="admin-section-heading"><div><span>ACCESOS DIRECTOS</span><h3>Gestión diaria</h3></div><p>Entrá al área que necesitás administrar.</p></div>
        <div className="admin-management-grid">
          <Link to="/pedidos-recibidos" className="admin-management-card orders-card">
            <div className="admin-management-icon">▤</div>
            <div className="admin-management-copy"><span>OPERACIÓN WEB</span><strong>Pedidos recibidos</strong><small>Revisá pedidos de la tienda y generá el comprobante con sus productos cargados.</small></div>
            <div className="admin-management-count"><strong>{cargando ? "—" : pendientes.length}</strong><small>por gestionar</small></div>
            <span className="admin-management-arrow">↗</span>
          </Link>
          <Link to="/admin/clientes" className="admin-management-card customers-card">
            <div className="admin-management-icon">♙</div>
            <div className="admin-management-copy"><span>GESTIÓN COMERCIAL</span><strong>Clientes y ventas</strong><small>Administrá clientes, registrá ventas y consultá el historial de comprobantes.</small></div>
            <div className="admin-management-count"><strong>{cargando ? "—" : ventas.length}</strong><small>comprobantes</small></div>
            <span className="admin-management-arrow">↗</span>
          </Link>
        </div>
      </section>

      <section className="admin-dashboard-section">
        <div className="admin-section-heading"><div><span>INDICADORES PRINCIPALES</span><h3>Rendimiento comercial</h3></div><p>Importes calculados sobre comprobantes emitidos.</p></div>
        {cargando ? <div className="admin-loading">Cargando indicadores...</div> : <div className="admin-kpi-grid">
          <article className="admin-kpi admin-kpi-primary"><div className="admin-kpi-top"><span>Facturación del mes</span><i>↗</i></div><strong>{pesos(totalMes)}</strong><small>{ventasMes.length} operaciones este mes</small></article>
          <article className="admin-kpi"><div className="admin-kpi-top"><span>Ventas de hoy</span><i>◷</i></div><strong>{pesos(total(ventasHoy))}</strong><small>{ventasHoy.length} comprobantes emitidos</small></article>
          <article className="admin-kpi"><div className="admin-kpi-top"><span>Ventas de la semana</span><i>▥</i></div><strong>{pesos(total(ventasSemana))}</strong><small>{ventasSemana.length} operaciones desde el lunes</small></article>
          <article className="admin-kpi"><div className="admin-kpi-top"><span>Ticket promedio</span><i>◈</i></div><strong>{pesos(promedio)}</strong><small>Sobre {ventas.length} comprobantes registrados</small></article>
        </div>}
      </section>

      <section className="admin-dashboard-lower">
        <article className="admin-insight-panel admin-week-panel">
          <div className="admin-panel-heading"><div><span>ÚLTIMOS 7 DÍAS</span><h3>Movimiento de ventas</h3></div><b>{pesos(total(ventasSemana))}</b></div>
          <div className="admin-week-chart" aria-label="Facturación diaria de la semana">
            {dias.map((d, idx) => <div className="admin-week-column" key={d.fecha.toISOString()} title={`${fechaCorta(d.fecha)}: ${pesos(d.monto)}`}><div className="admin-week-bar-track"><div className={`admin-week-bar ${idx === ((ahora.getDay() + 6) % 7) ? "today" : ""}`} style={{ height: `${Math.max(d.monto ? 7 : 3, d.monto / maxDia * 100)}%` }} /></div><small>{new Intl.DateTimeFormat("es-AR", { weekday: "short" }).format(d.fecha).replace(".", "")}</small></div>)}
          </div>
          <p className="admin-panel-footnote">La evolución se calcula con los comprobantes emitidos y registrados en el sistema.</p>
        </article>
        <article className="admin-insight-panel admin-products-panel">
          <div className="admin-panel-heading"><div><span>RANKING</span><h3>Productos más vendidos</h3></div><span className="admin-panel-pill">Top 5</span></div>
          {topProductos.length ? <div className="admin-product-ranking">{topProductos.map(([nombre, cantidad], idx) => <div className="admin-product-rank" key={nombre}><span className="admin-product-position">0{idx + 1}</span><div className="admin-product-info"><div><strong>{nombre}</strong><small>{cantidad.toLocaleString("es-AR")} unidades</small></div><div className="admin-product-track"><i style={{ width: `${cantidad / maxProducto * 100}%` }} /></div></div></div>)}</div> : <p className="admin-empty-insight">Todavía no hay productos registrados en comprobantes.</p>}
        </article>
      </section>

      <section className="admin-dashboard-footer-stats">
        <div><span>Pedidos recibidos</span><strong>{cargando ? "—" : pedidos.length}</strong></div>
        <div><span>Por gestionar</span><strong>{cargando ? "—" : pendientes.length}</strong></div>
        <div><span>Comprobantes emitidos</span><strong>{cargando ? "—" : ventas.length}</strong></div>
        <div><span>Facturación histórica</span><strong>{cargando ? "—" : pesos(total(ventas))}</strong></div>
      </section>
      <footer className="admin-dashboard-footer">CANDIDO’S <span>·</span> Acompañamos el crecimiento de tu negocio.</footer>
    </main>
  </div>;
}
