import { Link, useLocation } from "react-router-dom";
import BolsaSvg from "./BolsaSvg";
import { useCart } from "../context/CartContext";
import "../styles/Bolsa.css";

function Bolsa() {
  const { cart, total, ultimo, mensaje } = useCart();
  const { pathname } = useLocation();
  const cantidad = cart.reduce((acc, p) => acc + p.cantidad, 0);
  if (!cantidad || pathname === "/carrito") return null;

  return (
    <Link to="/carrito" className="bolsa" aria-label={`Ver pedido: ${cantidad} productos`}>
      {mensaje && <img key={`f${ultimo.n}`} className="bolsa-cae" src={`/imagenes/productos/${ultimo.foto}`} alt="" />}
      <div key={ultimo.n} className="bolsa-dibujo">
        <BolsaSvg />
        <b>{cantidad}</b>
      </div>
      <span>${total.toLocaleString("es-AR")}</span>
    </Link>
  );
}

export default Bolsa;
