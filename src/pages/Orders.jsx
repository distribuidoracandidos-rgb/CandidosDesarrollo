import { useCallback, useEffect, useState } from "react";
import Layout from "../components/Layout";
import "../styles/Orders.css";
import { supabase } from "../services/supabaseClient";
import { FaChevronDown, FaChevronUp } from "react-icons/fa6";

function Orders() {
  const [pedidos, setPedidos] = useState([]);
  const [items, setItems] = useState([]);
  const [cargando, setCargando] = useState(true);
  const [error, setError] = useState("");
  const [abierto, setAbierto] = useState(null);

  const cargar = useCallback(async () => {
    setCargando(true);
    setError("");
    if (!supabase) {
      setError("No se pudo conectar con la base de datos. Revisá la configuración de Supabase.");
      setCargando(false);
      return;
    }

    const [pedidosResult, itemsResult] = await Promise.all([
      supabase.from("pedidos").select("*").order("creado_en", { ascending: false }),
      supabase.from("pedido_items").select("*"),
    ]);

    if (pedidosResult.error || itemsResult.error) {
      console.error("Error cargando pedidos:", pedidosResult.error || itemsResult.error);
      const detalle = pedidosResult.error?.message || itemsResult.error?.message || "Error desconocido";
      setError(`No se pudieron cargar los pedidos: ${detalle}. Verificá los permisos de lectura en Supabase.`);
      setCargando(false);
      return;
    }

    setPedidos(pedidosResult.data || []);
    setItems(itemsResult.data || []);
    setCargando(false);
  }, []);

  useEffect(() => { cargar(); }, [cargar]);

  return (
    <Layout>
      <h1 className="titulo-categoria">Pedidos recibidos</h1>

      {cargando ? (
        <p className="pedidos-vacio">Cargando pedidos...</p>
      ) : error ? (
        <div className="pedidos-vacio" role="alert">
          <p>{error}</p>
          <button type="button" onClick={cargar}>Volver a intentar</button>
        </div>
      ) : pedidos.length === 0 ? (
        <p className="pedidos-vacio">No hay pedidos registrados en la base de datos.</p>
      ) : (
        <div className="pedidos-lista">
          {pedidos.map((pedido) => {
            const itemsDelPedido = items.filter((i) => i.pedido_id === pedido.id);
            const estaAbierto = abierto === pedido.id;
            return (
              <div key={pedido.id} className="pedido-card">
                <button className="pedido-header" onClick={() => setAbierto(estaAbierto ? null : pedido.id)}>
                  <div className="pedido-header-info">
                    <strong>{pedido.creado_en ? new Date(pedido.creado_en).toLocaleString("es-AR") : "Fecha no disponible"}</strong>
                    <span className={`pedido-estado pedido-estado-${pedido.estado || "pendiente"}`}>{pedido.estado || "Pendiente"}</span>
                    {pedido.origen && <span className="pedido-origen">{pedido.origen}</span>}
                    {pedido.nombre && <span>{pedido.nombre}</span>}
                    {pedido.telefono && <span>{pedido.telefono}</span>}
                  </div>
                  <div className="pedido-header-total">
                    <strong>${Number(pedido.total || 0).toLocaleString("es-AR")}</strong>
                    {estaAbierto ? <FaChevronUp /> : <FaChevronDown />}
                  </div>
                </button>
                {estaAbierto && (
                  <div className="pedido-items">
                    {itemsDelPedido.length === 0 ? <p>Este pedido no tiene productos asociados.</p> : itemsDelPedido.map((item) => (
                      <div key={item.id} className="pedido-item">
                        <span>{item.producto_nombre || item.producto || "Producto"} {item.tipo && <em>({item.tipo})</em>} x{item.cantidad}</span>
                        <strong>${(Number(item.precio_unitario || 0) * Number(item.cantidad || 0)).toLocaleString("es-AR")}</strong>
                      </div>
                    ))}
                    {pedido.observaciones && <p>Observaciones: {pedido.observaciones}</p>}
                  </div>
                )}
              </div>
            );
          })}
        </div>
      )}
    </Layout>
  );
}

export default Orders;
