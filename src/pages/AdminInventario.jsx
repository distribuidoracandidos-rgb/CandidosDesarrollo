
import { useCallback, useEffect, useMemo, useState } from "react";
import { Link } from "react-router-dom";
import { supabase } from "../services/supabaseClient";
import AdminHeader from "../components/AdminHeader";
import { useProducts } from "../context/ProductsContext";
import "../styles/AdminGestion.css";

const pesos = n =>
  `$ ${Number(n || 0).toLocaleString("es-AR", { maximumFractionDigits: 0 })}`;

const formularioInicial = {
  producto: "",
  formato: "Unidad",
  cantidad: "",
  stock_minimo: "5",
  costo_unitario: "",
  notas: ""
};

export default function AdminInventario() {
  const { productos = [] } = useProducts() || {};

  const [productoElegido, setProductoElegido] = useState(null);
  const [stock, setStock] = useState([]);
  const [movs, setMovs] = useState([]);
  const [cargando, setCargando] = useState(true);
  const [guardando, setGuardando] = useState(false);
  const [error, setError] = useState("");
  const [mostrar, setMostrar] = useState(false);
  const [tipo, setTipo] = useState("compra");
  const [editando, setEditando] = useState(null);
  const [form, setForm] = useState(formularioInicial);

  const cargar = useCallback(async () => {
    setCargando(true);
    setError("");

    const [s, m] = await Promise.all([
      supabase.from("inventario_productos")
        .select("*")
        .order("producto", { ascending: true }),
      supabase.from("inventario_movimientos")
        .select("*")
        .order("creado_en", { ascending: false })
        .limit(100)
    ]);

    if (s.error || m.error) {
      setError(s.error?.message || m.error?.message || "No se pudo cargar el inventario.");
    }

    setStock(s.data || []);

    const movimientos = m.data || [];
    const anuladas = new Set(
      movimientos
        .filter(x => x.tipo === "anulacion_compra")
        .map(x => (x.notas || "").replace("Anulación de compra ", ""))
    );

    setMovs(
      movimientos
        .filter(x => {
          if (x.tipo === "anulacion_compra") return false;
          if (x.tipo === "compra" && anuladas.has(x.id)) return false;
          return true;
        })
        .slice(0, 30)
    );

    setCargando(false);
  }, []);

  useEffect(() => {
    cargar();
  }, [cargar]);

  const formatosCatalogo = productoElegido
    ? [
        { nombre: "Cartón", precio: productoElegido.Precio_Carton },
        { nombre: "Caja", precio: productoElegido.Precio_Caja },
        { nombre: "Pack", precio: productoElegido.Precio_Pack },
        { nombre: "Blister", precio: productoElegido.Precio_Blister },
        { nombre: "Bulto", precio: productoElegido.Precio_Bulto },
        { nombre: "Unidad", precio: productoElegido.Precio_Unidad },
        { nombre: "Botella", precio: productoElegido.Precio_Botella }
      ].filter(x => Number(x.precio) > 0)
    : [];

  const sugerencias = form.producto.trim().length >= 2
    ? productos
        .filter(p =>
          (p.Producto || "").toLowerCase().includes(form.producto.toLowerCase())
        )
        .slice(0, 8)
    : [];

  function elegirProducto(p) {
    setProductoElegido(p);

    const formatos = [
      { nombre: "Cartón", precio: p.Precio_Carton },
      { nombre: "Caja", precio: p.Precio_Caja },
      { nombre: "Pack", precio: p.Precio_Pack },
      { nombre: "Blister", precio: p.Precio_Blister },
      { nombre: "Bulto", precio: p.Precio_Bulto },
      { nombre: "Unidad", precio: p.Precio_Unidad },
      { nombre: "Botella", precio: p.Precio_Botella }
    ].filter(x => Number(x.precio) > 0);

    setForm(f => ({
      ...f,
      producto: p.Producto || "",
      formato: formatos[0]?.nombre || "Unidad"
    }));
  }

  const alertas = useMemo(
    () => stock.filter(x => Number(x.stock_actual) <= Number(x.stock_minimo)),
    [stock]
  );

  async function guardar(e) {
    e.preventDefault();
    setError("");

    const nombre = form.producto.trim();
    const formato = form.formato.trim() || "Unidad";
    const cantidad = Number(form.cantidad);
    const costo = Number(form.costo_unitario);

    if (!nombre) {
      setError("Seleccioná o ingresá un producto.");
      return;
    }

    if (!Number.isFinite(cantidad) || cantidad <= 0) {
      setError("La cantidad debe ser mayor a cero.");
      return;
    }

    if (!Number.isFinite(costo) || costo <= 0) {
      setError("El costo unitario es obligatorio y debe ser mayor a cero.");
      return;
    }

    setGuardando(true);

    try {
      let item = stock.find(
        x =>
          x.producto.toLowerCase() === nombre.toLowerCase() &&
          x.formato.toLowerCase() === formato.toLowerCase()
      );

      if (!item && !editando) {
        const { data, error: errorInsert } = await supabase
          .from("inventario_productos")
          .insert({
            producto: nombre,
            formato,
            stock_actual: 0,
            stock_minimo: Number(form.stock_minimo) || 0
          })
          .select()
          .single();

        if (errorInsert) throw errorInsert;
        item = data;
      }

      if (!item) {
        throw new Error("No se encontró el producto de inventario.");
      }

      if (editando) {
        const { error: rpcError } = await supabase.rpc(
          "editar_compra_inventario",
          {
            p_movimiento_id: editando.id,
            p_inventario_producto_id: item.id,
            p_cantidad: cantidad,
            p_costo_unitario: costo,
            p_notas: form.notas.trim() || null
          }
        );

        if (rpcError) throw rpcError;
      } else {
        const { error: insertError } = await supabase
          .from("inventario_movimientos")
          .insert({
            inventario_producto_id: item.id,
            tipo,
            cantidad,
            costo_unitario: costo,
            notas: form.notas.trim() || null
          });

        if (insertError) throw insertError;
      }

      setForm(formularioInicial);
      setMostrar(false);
      setProductoElegido(null);
      setEditando(null);
      await cargar();
    } catch (err) {
      setError(err.message || "No se pudo guardar el movimiento.");
    } finally {
      setGuardando(false);
    }
  }

  function prepararEdicion(m) {
    const p = productos.find(
      x => (x.Producto || "").toLowerCase() === (m.producto_nombre || "").toLowerCase()
    );

    setEditando(m);
    setTipo("compra");
    setProductoElegido(p || null);

    setForm({
      producto: m.producto_nombre || "",
      formato: m.formato || "Unidad",
      cantidad: String(m.cantidad),
      stock_minimo: "5",
      costo_unitario: m.costo_unitario == null ? "" : String(m.costo_unitario),
      notas: m.notas || ""
    });

    setMostrar(true);
    window.scrollTo({ top: 0, behavior: "smooth" });
  }

  async function eliminarCompra(m) {
    const confirmar = window.confirm(
      `¿Anular esta compra de ${m.producto_nombre} (${m.cantidad} ${m.formato})?`
    );

    if (!confirmar) return;

    setError("");

    const { error: rpcError } = await supabase.rpc(
      "anular_compra_inventario",
      { p_movimiento_id: m.id }
    );

    if (rpcError) {
      setError(rpcError.message);
      return;
    }

    await cargar();
  }

  async function actualizarMinimo(item) {
    const valor = window.prompt(
      `Stock mínimo para ${item.producto} · ${item.formato}`,
      String(item.stock_minimo)
    );

    if (valor === null) return;

    const numero = Number(valor);

    if (!Number.isFinite(numero) || numero < 0) {
      setError("El stock mínimo debe ser cero o mayor.");
      return;
    }

    const { error: updateError } = await supabase
      .from("inventario_productos")
      .update({ stock_minimo: numero })
      .eq("id", item.id);

    if (updateError) setError(updateError.message);
    else await cargar();
  }

  function cancelarFormulario() {
    setMostrar(false);
    setEditando(null);
    setProductoElegido(null);
    setForm(formularioInicial);
    setError("");
  }

  return (
    <div className="admin-gestion-page">
      <AdminHeader titulo="Inventario y stock" />

      <main className="admin-gestion-content">
        <div className="admin-gestion-intro">
          <div>
            <Link to="/admin" className="admin-gestion-back">← Panel general</Link>
            <span className="admin-gestion-eyebrow">CONTROL DE MERCADERÍA</span>
            <h2>Inventario</h2>
            <p>
              Las compras ingresan mercadería y actualizan el costo promedio.
              Las ventas descuentan el stock disponible automáticamente.
            </p>
          </div>

          <div className="admin-gestion-total">
            <strong>{stock.length}</strong>
            <small>productos / formatos</small>
          </div>
        </div>

        <div className="admin-stock-summary">
          <article>
            <span>Referencias cargadas</span>
            <strong>{stock.length}</strong>
          </article>
          <article>
            <span>Con stock bajo</span>
            <strong className={alertas.length ? "warning" : ""}>{alertas.length}</strong>
          </article>
          <article>
            <span>Unidades registradas</span>
            <strong>
              {stock.reduce((a, x) => a + Number(x.stock_actual || 0), 0)
                .toLocaleString("es-AR")}
            </strong>
          </article>
        </div>

        {alertas.length > 0 && (
          <section className="admin-stock-alert">
            <strong>Revisar reposición</strong>
            <p>Estos productos llegaron al stock mínimo o están por debajo.</p>
            <div>
              {alertas.map(x => (
                <span key={x.id}>
                  {x.producto} · {x.formato}: <b>{x.stock_actual}</b> (mín. {x.stock_minimo})
                </span>
              ))}
            </div>
          </section>
        )}

        <div className="admin-gestion-toolbar">
          <strong>Stock actual</strong>
          <div>
            <button
              type="button"
              onClick={() => {
                if (mostrar) cancelarFormulario();
                else {
                  setTipo("compra");
                  setMostrar(true);
                }
              }}
            >
              {mostrar ? "Cerrar" : "+ Registrar compra"}
            </button>
            <button
              type="button"
              onClick={() => {
                if (mostrar) cancelarFormulario();
                else {
                  setTipo("ajuste_entrada");
                  setMostrar(true);
                }
              }}
            >
              + Ajuste de entrada
            </button>
          </div>
        </div>

        {mostrar && (
          <form className="admin-stock-form" onSubmit={guardar}>
            <div className="admin-stock-form-title">
              <strong>
                {editando
                  ? "Editar compra"
                  : tipo === "compra"
                    ? "Ingreso por compra"
                    : "Ajuste de entrada"}
              </strong>
              <small>
                El costo real es obligatorio para valorizar correctamente el inventario.
              </small>
            </div>

            <label className="admin-stock-product-field">
              Producto del catálogo
              <input
                value={form.producto}
                onChange={e => {
                  setForm({ ...form, producto: e.target.value });
                  setProductoElegido(null);
                }}
                placeholder="Escribí para buscar, por ejemplo Master..."
                autoComplete="off"
                required
              />

              {sugerencias.length > 0 && !productoElegido && (
                <div className="admin-stock-suggestions">
                  {sugerencias.map((p, i) => (
                    <button
                      type="button"
                      key={`${p.Producto}-${i}`}
                      onClick={() => elegirProducto(p)}
                    >
                      <strong>{p.Producto}</strong>
                      <small>{p.Marca || "Catálogo Candido's"} · {p.Presentacion || "Sin presentación indicada"}</small>
                    </button>
                  ))}
                </div>
              )}

              {productoElegido && (
                <small className="admin-stock-catalog-hint">
                  Producto vinculado al catálogo. Los precios son referencias de venta.
                </small>
              )}
            </label>

            <div className="admin-stock-form-grid">
              <label>
                Presentación
                {productoElegido && formatosCatalogo.length > 0 ? (
                  <select
                    value={form.formato}
                    onChange={e => setForm({ ...form, formato: e.target.value })}
                  >
                    {formatosCatalogo.map(f => (
                      <option key={f.nombre} value={f.nombre}>
                        {f.nombre} · venta {pesos(f.precio)}
                      </option>
                    ))}
                  </select>
                ) : (
                  <input
                    value={form.formato}
                    onChange={e => setForm({ ...form, formato: e.target.value })}
                    placeholder="Caja, cartón, unidad..."
                    required
                  />
                )}
              </label>

              <label>
                Cantidad ingresada
                <input
                  type="number"
                  min="0.001"
                  step="0.001"
                  value={form.cantidad}
                  onChange={e => setForm({ ...form, cantidad: e.target.value })}
                  required
                />
              </label>

              <label>
                Stock mínimo
                <input
                  type="number"
                  min="0"
                  step="1"
                  value={form.stock_minimo}
                  onChange={e => setForm({ ...form, stock_minimo: e.target.value })}
                />
              </label>

              <label>
                Costo unitario *
                <input
                  type="number"
                  min="0.01"
                  step="0.0001"
                  value={form.costo_unitario}
                  onChange={e => setForm({ ...form, costo_unitario: e.target.value })}
                  placeholder="Costo real por unidad"
                  required
                />
              </label>
            </div>

            <label>
              Observaciones
              <input
                value={form.notas}
                onChange={e => setForm({ ...form, notas: e.target.value })}
                placeholder="Proveedor, factura, etc."
              />
            </label>

            <button type="submit" disabled={guardando}>
              {guardando
                ? "Guardando..."
                : editando
                  ? "Guardar cambios"
                  : "Guardar ingreso"}
            </button>

            <button type="button" onClick={cancelarFormulario} disabled={guardando}>
              Cancelar
            </button>
          </form>
        )}

        {error && <p className="admin-gestion-error">{error}</p>}

        {cargando ? (
          <p className="admin-gestion-empty">Cargando inventario...</p>
        ) : !stock.length ? (
          <p className="admin-gestion-empty">
            Todavía no cargaste mercadería. Registrá la primera compra para comenzar.
          </p>
        ) : (
          <div className="admin-stock-table-wrap">
            <table className="admin-stock-table">
              <thead>
                <tr>
                  <th>Producto</th>
                  <th>Presentación</th>
                  <th>Disponible</th>
                  <th>Costo promedio</th>
                  <th>Valor del stock</th>
                  <th>Stock mínimo</th>
                  <th>Estado</th>
                  <th></th>
                </tr>
              </thead>
              <tbody>
                {stock.map(x => {
                  const bajo = Number(x.stock_actual) <= Number(x.stock_minimo);

                  return (
                    <tr key={x.id}>
                      <td><strong>{x.producto}</strong></td>
                      <td>{x.formato}</td>
                      <td className="stock-number">
                        {Number(x.stock_actual).toLocaleString("es-AR")}
                      </td>
                      <td>
                        {Number(x.costo_promedio) > 0
                          ? pesos(x.costo_promedio)
                          : "Sin datos"}
                      </td>
                      <td>
                        {Number(x.valor_stock) > 0
                          ? pesos(x.valor_stock)
                          : "—"}
                      </td>
                      <td>{x.stock_minimo}</td>
                      <td>
                        <span className={`admin-status ${bajo ? "is-pending" : "is-done"}`}>
                          {bajo ? "Reponer" : "Disponible"}
                        </span>
                      </td>
                      <td>
                        <button
                          type="button"
                          className="admin-stock-edit"
                          onClick={() => actualizarMinimo(x)}
                        >
                          Editar mínimo
                        </button>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}

        <section className="admin-stock-movements">
          <h3>Últimos movimientos</h3>

          {!movs.length ? (
            <p>Los movimientos aparecerán cuando registres compras o ventas.</p>
          ) : (
            movs.map(m => (
              <div key={m.id}>
                <span>
                  <b>
                    {m.tipo === "compra"
                      ? "Compra"
                      : m.tipo === "venta"
                        ? "Venta"
                        : m.tipo === "reversion_venta"
                          ? "Reversión de venta"
                          : "Ajuste"}
                  </b>
                  {" · "}{m.producto_nombre || "Producto"} · {m.formato || "Unidad"}
                </span>

                <strong className={m.tipo === "venta" ? "negative" : "positive"}>
                  {m.tipo === "venta" ? "−" : "+"}{m.cantidad}
                </strong>

                <small>{new Date(m.creado_en).toLocaleString("es-AR")}</small>

                {m.tipo === "compra" && (
                  <span className="admin-stock-movement-actions">
                    <button type="button" onClick={() => prepararEdicion(m)}>Editar</button>
                    <button type="button" onClick={() => eliminarCompra(m)}>Anular</button>
                  </span>
                )}
              </div>
            ))
          )}
        </section>

        <p className="admin-stock-note">
          Las ventas sin stock se registran y quedan pendientes de asignación de costo.
          Las compras posteriores cubren primero esas cantidades pendientes.
          Los costos históricos no se modifican.
        </p>
      </main>
    </div>
  );
}
