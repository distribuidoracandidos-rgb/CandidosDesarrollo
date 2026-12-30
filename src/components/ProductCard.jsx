import { useCart } from "../context/CartContext";
import "../styles/ProductCard.css";
import { useState } from "react";
import { createPortal } from "react-dom";
import "../styles/Ficha.css";
import { FaWhatsapp, FaCircleCheck, FaCircleXmark } from "react-icons/fa6";

function ProductCard({ producto }) {
  const { addToCart } = useCart();
  const [elegido, setElegido] = useState("");
  const [cuantos, setCuantos] = useState(1);
  const [agregado, setAgregado] = useState("");
  const [mostrarModal, setMostrarModal] = useState(false);

  const formatos = [
    { nombre: "Cartón", precio: producto.Precio_Carton },
    { nombre: "Caja", precio: producto.Precio_Caja },
    { nombre: "Pack", precio: producto.Precio_Pack },
    { nombre: "Blister", precio: producto.Precio_Blister },
    { nombre: "Bulto", precio: producto.Precio_Bulto },
    { nombre: "Unidad", precio: producto.Precio_Unidad },
    { nombre: "Botella", precio: producto.Precio_Botella },
  ];

  const conPrecio = formatos.filter((f) => Number(f.precio) > 0);

  const nombreProducto = (producto.Producto || "").toLowerCase();

  const esCargaVirtualSube =
    nombreProducto.includes("carga") && nombreProducto.includes("sube");
  const esPosnetPayway =
    nombreProducto.includes("posnet") || nombreProducto.includes("payway");
  const esContactoDirecto = esCargaVirtualSube || esPosnetPayway;

  const stockRaw = producto.Stock ?? producto.STOCK;
  const sinStock =
    stockRaw !== undefined &&
    ["no", "0", "false", "sin stock"].includes(String(stockRaw).toLowerCase());

  const esDestacado = producto.DESTACADO === "SI";
  const esNuevo = producto.NUEVO === "SI";

  const actual = conPrecio.find((f) => f.nombre === elegido) || conPrecio[0];

  function agregar(f) {
    addToCart({ ...producto, tipo: f.nombre, precio: Number(f.precio) });
    setAgregado(f.nombre);
    setTimeout(() => setAgregado(""), 1000);
  }

  return (
    <>
      <div className="producto-card" onClick={() => setMostrarModal(true)}>
        {(esDestacado || esNuevo || sinStock) && (
          <div className="producto-etiquetas">
            {esNuevo && <span className="etiqueta etiqueta-nuevo">Nuevo</span>}
            {esDestacado && <span className="etiqueta etiqueta-destacado">Destacado</span>}
          </div>
        )}

        <div className="producto-imagen">
          <img
            src={`/imagenes/productos/${producto.FOTO}`}
            alt={producto.Producto}
            loading="lazy"
            decoding="async"
          />
        </div>

        <span className="marca">{producto.Marca}</span>

        <h3>{producto.Producto}</h3>

        <p className="presentacion">{producto.Presentacion}</p>

        <div className={`producto-stock ${sinStock ? "sin-stock" : "en-stock"}`}>
          {sinStock ? <FaCircleXmark /> : <FaCircleCheck />}
          {sinStock ? "Sin stock" : "En stock"}
        </div>

        {conPrecio.length > 0 && (
          <div className="precios">
            {conPrecio.map((f) => (
              <div key={f.nombre} className="precio-item">
                <span>{f.nombre}</span>
                <strong>${Number(f.precio).toLocaleString("es-AR")}</strong>
              </div>
            ))}
          </div>
        )}

        <div className="botones-producto">
          {!sinStock &&
            conPrecio.map((f) => (
              <button
                key={f.nombre}
                className={agregado === f.nombre ? "agregado" : ""}
                onClick={(e) => {
                  e.stopPropagation();
                  agregar(f);
                }}
              >
                {agregado === f.nombre ? "✔ Agregado" : `+ ${f.nombre}`}
              </button>
            ))}

          {esContactoDirecto && (
            <a
              onClick={(e) => e.stopPropagation()}
              className="boton-contactar"
              href={`https://wa.me/5493434162242?text=${encodeURIComponent(`Hola Candido's, me interesa el servicio de ${producto.Producto}. ¿Me cuentan más?`)}`}
              target="_blank"
              rel="noopener noreferrer"
            >
              <FaWhatsapp /> ¡Contáctanos!
            </a>
          )}
        </div>
      </div>

      {mostrarModal &&
        createPortal(
          <div className="ficha-fondo" onClick={() => setMostrarModal(false)}>
            <aside className="ficha" role="dialog" aria-label={producto.Producto} onClick={(e) => e.stopPropagation()}>
              <button className="ficha-cerrar" onClick={() => setMostrarModal(false)} aria-label="Cerrar">✕</button>
              <div className="ficha-foto">
                <img src={`/imagenes/productos/${producto.FOTO}`} alt={producto.Producto} />
              </div>
              <span className="marca">{producto.Marca}</span>
              <h2>{producto.Producto}</h2>
              <p>{producto.Presentacion}</p>
              {producto.OBSERVACIONES && <p>{producto.OBSERVACIONES}</p>}
              <div className={`producto-stock ${sinStock ? "sin-stock" : "en-stock"}`}>
                {sinStock ? <FaCircleXmark /> : <FaCircleCheck />}
                {sinStock ? "Sin stock" : "En stock"}
              </div>
              {actual && (
                <>
                  <strong className="ficha-precio">${Number(actual.precio).toLocaleString("es-AR")}</strong>
                  <div className="ficha-chips">
                    {conPrecio.map((f) => (
                      <button key={f.nombre} className={f === actual ? "activo" : ""} onClick={() => setElegido(f.nombre)}>
                        {f.nombre}
                      </button>
                    ))}
                  </div>
                  {!sinStock && (
                    <div className="ficha-compra">
                      <button onClick={() => setCuantos(Math.max(1, cuantos - 1))} aria-label="Restar">−</button>
                      <span>{cuantos}</span>
                      <button onClick={() => setCuantos(cuantos + 1)} aria-label="Sumar">+</button>
                      <button
                        className="ficha-agregar"
                        onClick={() => {
                          for (let i = 0; i < cuantos; i++) agregar(actual);
                          setCuantos(1);
                        }}
                      >
                        {agregado === actual.nombre ? "✔ Agregado" : "Agregar al pedido"}
                      </button>
                    </div>
                  )}
                </>
              )}
              <div className="ficha-envio">
                Envío gratis en Paraná, lun a vie de 9 a 16 hs
                <br />
                Transferencia, o descuentos en compras mayoristas en efectivo
              </div>
              <a
                className="ficha-whatsapp"
                href={`https://wa.me/5493434162242?text=${encodeURIComponent(
                  conPrecio.length
                    ? `Hola Candido's, quiero consultar por ${producto.Producto}.`
                    : `Hola Candido's, me interesa el servicio de ${producto.Producto}. ¿Me cuentan más?`
                )}`}
                target="_blank"
                rel="noopener noreferrer"
              >
                <FaWhatsapp /> {conPrecio.length ? "Consultar por WhatsApp" : "Consultar este servicio"}
              </a>
            </aside>
          </div>,
          document.body
        )}
    </>
  );
}

export default ProductCard;
