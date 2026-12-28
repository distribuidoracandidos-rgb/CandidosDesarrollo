import { useCallback, useEffect, useMemo, useState } from "react";
import { useParams } from "react-router-dom";
import { supabase } from "../services/supabaseClient";
import { useProducts } from "../context/ProductsContext";
import AdminHeader from "../components/AdminHeader";
import "../styles/Admin.css";

const pesos = (valor) => `$ ${Number(valor || 0).toLocaleString("es-AR", { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;
const fechaLarga = (valor) => new Date(valor).toLocaleString("es-AR", { dateStyle: "short", timeStyle: "short" });

function getFormatos(producto) {
  return [
    { nombre: "Cartón", precio: producto.Precio_Carton },
    { nombre: "Caja", precio: producto.Precio_Caja },
    { nombre: "Pack", precio: producto.Precio_Pack },
    { nombre: "Blister", precio: producto.Precio_Blister },
    { nombre: "Bulto", precio: producto.Precio_Bulto },
    { nombre: "Unidad", precio: producto.Precio_Unidad },
    { nombre: "Botella", precio: producto.Precio_Botella },
  ].filter((formato) => Number(formato.precio) > 0);
}

function AdminClienteDetalle() {
  const { id } = useParams();
  const { productos = [] } = useProducts();
  const [cliente, setCliente] = useState(null);
  const [ventas, setVentas] = useState([]);
  const [ventasAntiguas, setVentasAntiguas] = useState([]);
  const [cargando, setCargando] = useState(true);
  const [mostrarForm, setMostrarForm] = useState(false);
  const [guardando, setGuardando] = useState(false);
  const [error, setError] = useState("");
  const [busqueda, setBusqueda] = useState("");
  const [productoSeleccionado, setProductoSeleccionado] = useState(null);
  const [formato, setFormato] = useState(null);
  const [cantidad, setCantidad] = useState(1);
  const [carrito, setCarrito] = useState([]);
  const [manual, setManual] = useState({ producto: "", formato: "Unidad", cantidad: 1, precio: "" });
  const [descuento, setDescuento] = useState("0");
  const [formaPago, setFormaPago] = useState("Efectivo");
  const [abonado, setAbonado] = useState("");
  const [notas, setNotas] = useState("");
  const [comprobante, setComprobante] = useState(null);

  const cargar = useCallback(async () => {
    if (!supabase) {
      setError("Supabase no está configurado en este entorno.");
      setCargando(false);
      return;
    }
    setCargando(true);
    setError("");
    const [{ data: dataCliente, error: errorCliente }, { data: dataVentas, error: errorVentas }, { data: antiguas }] = await Promise.all([
      supabase.from("clientes").select("*").eq("id", id).single(),
      supabase.from("comprobantes_ventas").select("*, comprobantes_ventas_items(*)").eq("cliente_id", id).order("creado_en", { ascending: false }),
      supabase.from("ventas_clientes").select("*").eq("cliente_id", id).order("fecha", { ascending: false }),
    ]);
    setCliente(dataCliente || null);
    setVentas(dataVentas || []);
    setVentasAntiguas(antiguas || []);
    if (errorCliente) setError(`No se pudo cargar el cliente: ${errorCliente.message}`);
    else if (errorVentas) setError(`No se pudieron cargar los comprobantes. Aplicá primero la migración SQL incluida en el ZIP. Detalle: ${errorVentas.message}`);
    setCargando(false);
  }, [id]);

  useEffect(() => { cargar(); }, [cargar]);

  const resultados = useMemo(() => busqueda.trim() ? productos.filter((p) => (p.Producto || "").toLowerCase().includes(busqueda.toLowerCase())).slice(0, 7) : [], [busqueda, productos]);
  const subtotal = carrito.reduce((s, item) => s + item.cantidad * item.precio_unitario, 0);
  const descuentoNum = Math.max(0, Number(descuento) || 0);
  const total = Math.max(0, subtotal - descuentoNum);
  const abonadoNum = abonado === "" ? total : Math.max(0, Number(abonado) || 0);
  const saldo = Math.max(0, total - abonadoNum);
  const totalHistorico = ventas.reduce((s, v) => s + Number(v.total), 0) + ventasAntiguas.reduce((s, v) => s + Number(v.monto), 0);

  function agregarAlCarrito(item) {
    if (!item.nombre.trim() || !(item.cantidad > 0) || !(item.precio_unitario >= 0)) return;
    setCarrito((actual) => [...actual, { ...item, cantidad: Number(item.cantidad), precio_unitario: Number(item.precio_unitario) }]);
    setProductoSeleccionado(null); setFormato(null); setBusqueda(""); setCantidad(1);
    setManual({ producto: "", formato: "Unidad", cantidad: 1, precio: "" });
  }

  function resetFormulario() {
    setCarrito([]); setDescuento("0"); setFormaPago("Efectivo"); setAbonado(""); setNotas("");
    setProductoSeleccionado(null); setFormato(null); setBusqueda(""); setCantidad(1);
    setManual({ producto: "", formato: "Unidad", cantidad: 1, precio: "" });
  }

  async function guardarVenta(e) {
    e.preventDefault();
    if (!carrito.length) { setError("Agregá al menos un producto para registrar la venta."); return; }
    if (descuentoNum > subtotal) { setError("El descuento no puede superar el subtotal."); return; }
    if (abonadoNum > total) { setError("El monto abonado no puede superar el total."); return; }
    setGuardando(true); setError("");
    const { data, error: rpcError } = await supabase.rpc("registrar_comprobante_venta", {
      p_cliente_id: id,
      p_items: carrito,
      p_descuento: descuentoNum,
      p_forma_pago: formaPago,
      p_abonado: abonadoNum,
      p_notas: notas.trim() || null,
    });
    setGuardando(false);
    if (rpcError) {
      setError(`No se pudo guardar la venta. Verificá que aplicaste la migración SQL. ${rpcError.message}`);
      return;
    }
    const nueva = Array.isArray(data) ? data[0] : data;
    const ticket = {
      id: nueva.id,
      numero: nueva.numero,
      creado_en: nueva.creado_en || new Date().toISOString(),
      cliente: cliente.nombre,
      telefono: cliente.telefono,
      productos: carrito,
      subtotal,
      descuento: descuentoNum,
      total,
      forma_pago: formaPago,
      abonado: abonadoNum,
      saldo: Math.max(0, total - abonadoNum),
      notas: notas.trim(),
    };
    setComprobante(ticket); setMostrarForm(false); resetFormulario();
    await cargar();
  }

  async function abrirComprobante(venta) {
    const { data, error: readError } = await supabase.from("comprobantes_ventas").select("*, comprobantes_ventas_items(*)").eq("id", venta.id).single();
    if (readError) { setError(`No se pudo abrir el comprobante: ${readError.message}`); return; }
    setComprobante({ ...data, cliente: cliente.nombre, telefono: cliente.telefono, productos: (data.comprobantes_ventas_items || []).map((item) => ({ nombre: item.producto, formato: item.formato, cantidad: Number(item.cantidad), precio_unitario: Number(item.precio_unitario) })) });
  }

  function imprimir() { window.print(); }
  function compartirWhatsApp() {
    if (!comprobante) return;
    const texto = `Comprobante ${comprobante.numero} - Candido's\nCliente: ${comprobante.cliente}\nTotal: ${pesos(comprobante.total)}\nAbonado: ${pesos(comprobante.abonado)}\nSaldo: ${pesos(comprobante.saldo)}`;
    window.open(`https://wa.me/?text=${encodeURIComponent(texto)}`, "_blank", "noopener,noreferrer");
  }

  if (cargando) return <div className="admin-page"><AdminHeader titulo="Cliente" mostrarVolver /><p className="admin-vacio">Cargando...</p></div>;
  if (!cliente) return <div className="admin-page"><AdminHeader titulo="Cliente no encontrado" mostrarVolver /><p className="admin-alerta">{error}</p></div>;

  return (
    <div className="admin-page">
      <AdminHeader titulo={cliente.nombre} mostrarVolver />
      <div className="admin-cliente-info">
        {cliente.direccion && <p>📍 {cliente.direccion}</p>}{cliente.telefono && <p>📞 {cliente.telefono}</p>}{cliente.notas && <p className="admin-cliente-notas">📝 {cliente.notas}</p>}
      </div>
      <div className="admin-cliente-total-box"><span>Total histórico vendido</span><strong>{pesos(totalHistorico)}</strong></div>
      {error && <p className="admin-alerta" role="alert">{error}</p>}
      <button className="admin-boton-primario" onClick={() => { setMostrarForm(!mostrarForm); setError(""); }}>{mostrarForm ? "Cancelar" : "+ Nueva venta"}</button>

      {mostrarForm && <form className="admin-form-venta admin-form-venta-nueva" onSubmit={guardarVenta}>
        <div className="admin-venta-seccion-titulo"><strong>Agregar productos</strong><span>La venta se guarda como una única operación.</span></div>
        <div className="admin-producto-buscador">
          <input value={busqueda} onChange={(e) => { setBusqueda(e.target.value); setProductoSeleccionado(null); setFormato(null); }} placeholder="Buscar en el catálogo..." />
          {resultados.length > 0 && <div className="admin-producto-resultados">{resultados.map((p) => <button type="button" key={p.ID} className="admin-producto-resultado-item" onClick={() => { setProductoSeleccionado(p); setBusqueda(p.Producto); setFormato(null); const fs = getFormatos(p); if (fs.length === 1) setFormato(fs[0]); }}><span>{p.Producto}</span><span className="admin-producto-resultado-marca">{p.Marca}</span></button>)}</div>}
        </div>
        {productoSeleccionado && <div className="admin-linea-agregar">
          <strong>{productoSeleccionado.Producto}</strong>
          <select value={formato?.nombre || ""} onChange={(e) => setFormato(getFormatos(productoSeleccionado).find((f) => f.nombre === e.target.value) || null)}><option value="">Elegir presentación</option>{getFormatos(productoSeleccionado).map((f) => <option key={f.nombre} value={f.nombre}>{f.nombre} · {pesos(f.precio)}</option>)}</select>
          <div className="admin-form-venta-fila"><input type="number" min="1" step="1" value={cantidad} onChange={(e) => setCantidad(e.target.value)} aria-label="Cantidad" /><button type="button" disabled={!formato || !(Number(cantidad) > 0)} onClick={() => agregarAlCarrito({ nombre: productoSeleccionado.Producto, formato: formato.nombre, cantidad: Number(cantidad), precio_unitario: Number(formato.precio) })}>Agregar</button></div>
        </div>}
        <details className="admin-carga-manual"><summary>Agregar un producto manual</summary><input placeholder="Descripción del producto" value={manual.producto} onChange={(e) => setManual({ ...manual, producto: e.target.value })} /><div className="admin-form-venta-fila"><input type="number" min="1" value={manual.cantidad} onChange={(e) => setManual({ ...manual, cantidad: e.target.value })} placeholder="Cantidad" /><input type="number" min="0" step="0.01" value={manual.precio} onChange={(e) => setManual({ ...manual, precio: e.target.value })} placeholder="Precio unitario" /></div><button type="button" disabled={!manual.producto.trim() || !(Number(manual.cantidad) > 0) || manual.precio === ""} onClick={() => agregarAlCarrito({ nombre: manual.producto.trim(), formato: manual.formato, cantidad: Number(manual.cantidad), precio_unitario: Number(manual.precio) })}>Agregar manual</button></details>
        <div className="admin-carrito-venta"><div className="admin-venta-seccion-titulo"><strong>Detalle de la venta</strong><span>{carrito.length} producto(s)</span></div>
          {!carrito.length ? <p className="admin-vacio">Todavía no agregaste productos.</p> : carrito.map((item, index) => <div className="admin-carrito-item" key={`${item.nombre}-${index}`}><div><strong>{item.nombre}</strong><small>{item.formato} · {item.cantidad} × {pesos(item.precio_unitario)}</small></div><strong>{pesos(item.cantidad * item.precio_unitario)}</strong><button type="button" onClick={() => setCarrito((actual) => actual.filter((_, i) => i !== index))} aria-label="Quitar producto">×</button></div>)}
        </div>
        <div className="admin-resumen-venta"><div><span>Subtotal</span><strong>{pesos(subtotal)}</strong></div><label>Descuento<input type="number" min="0" max={subtotal} step="0.01" value={descuento} onChange={(e) => setDescuento(e.target.value)} /></label><div className="admin-total-venta"><span>Total</span><strong>{pesos(total)}</strong></div></div>
        <div className="admin-pago-grid"><label>Forma de pago<select value={formaPago} onChange={(e) => setFormaPago(e.target.value)}><option>Efectivo</option><option>Transferencia</option><option>Mercado Pago</option><option>Tarjeta</option><option>Cuenta corriente</option><option>Mixto</option></select></label><label>Monto abonado<input type="number" min="0" max={total} step="0.01" value={abonado} placeholder={pesos(total)} onChange={(e) => setAbonado(e.target.value)} /></label></div>
        <div className="admin-saldo-preview"><span>Saldo pendiente</span><strong>{pesos(saldo)}</strong></div>
        <textarea placeholder="Observaciones de la venta (opcional)" value={notas} onChange={(e) => setNotas(e.target.value)} />
        <button type="submit" disabled={guardando || !carrito.length}>{guardando ? "Registrando venta..." : "Confirmar venta y generar comprobante"}</button>
      </form>}

      <div className="admin-ventas-lista">
        <h3 className="admin-lista-titulo">Comprobantes de venta</h3>
        {ventas.length === 0 && ventasAntiguas.length === 0 && <p className="admin-vacio">Todavía no hay ventas registradas.</p>}
        {ventas.map((v) => <button type="button" key={v.id} className="admin-comprobante-lista" onClick={() => abrirComprobante(v)}><span><strong>Comprobante {v.numero}</strong><small>{fechaLarga(v.creado_en)} · {(v.comprobantes_ventas_items || []).length} producto(s)</small></span><strong>{pesos(v.total)}</strong></button>)}
        {ventasAntiguas.length > 0 && <div className="admin-ventas-antiguas"><strong>Registros anteriores (sin comprobante)</strong>{ventasAntiguas.map((v) => <div className="admin-venta-item" key={`old-${v.id}`}><div><strong>{v.producto}</strong> × {v.cantidad}<p className="admin-venta-fecha">{v.fecha ? fechaLarga(v.fecha) : "Fecha no disponible"}</p></div><strong>{pesos(v.monto)}</strong></div>)}</div>}
      </div>

      {comprobante && <div className="admin-ticket-overlay" role="dialog" aria-modal="true" aria-label="Comprobante de venta"><div className="admin-ticket-acciones"><button type="button" onClick={imprimir}>Imprimir / Guardar PDF</button><button type="button" onClick={compartirWhatsApp}>Compartir por WhatsApp</button><button type="button" onClick={() => { setComprobante(null); }}>Cerrar</button></div><article className="admin-ticket" id="ticket-venta"><header><img src="/logo-candidos.png" alt="Candido's" onError={(e) => { e.currentTarget.style.display = "none"; }} /><h1>Candido's</h1><p>DISTRIBUIDORA MAYORISTA</p><b>Acompañamos el crecimiento de tu negocio.</b></header><hr /><div className="admin-ticket-datos"><span>Comprobante <strong>N° {comprobante.numero}</strong></span><span>Fecha: {fechaLarga(comprobante.creado_en)}</span><span>Cliente: {comprobante.cliente}</span>{comprobante.telefono && <span>Teléfono: {comprobante.telefono}</span>}</div><table><thead><tr><th>Producto</th><th>Cant.</th><th>Precio</th><th>Subtotal</th></tr></thead><tbody>{comprobante.productos.map((item, i) => <tr key={`${item.nombre}-${i}`}><td>{item.nombre}<small>{item.formato}</small></td><td>{item.cantidad}</td><td>{pesos(item.precio_unitario)}</td><td>{pesos(item.cantidad * item.precio_unitario)}</td></tr>)}</tbody></table><div className="admin-ticket-totales"><p><span>Subtotal</span><strong>{pesos(comprobante.subtotal)}</strong></p><p><span>Descuento</span><strong>{pesos(comprobante.descuento)}</strong></p><p className="final"><span>TOTAL</span><strong>{pesos(comprobante.total)}</strong></p><p><span>Forma de pago</span><strong>{comprobante.forma_pago}</strong></p><p><span>Abonado</span><strong>{pesos(comprobante.abonado)}</strong></p><p><span>Saldo pendiente</span><strong>{pesos(comprobante.saldo)}</strong></p></div>{comprobante.notas && <p className="admin-ticket-notas">Observaciones: {comprobante.notas}</p>}<footer><strong>¡Gracias por confiar en Candido's!</strong><p>Paraná, Entre Ríos</p><small>Comprobante interno. No válido como factura.</small></footer></article></div>}
    </div>
  );
}

export default AdminClienteDetalle;
