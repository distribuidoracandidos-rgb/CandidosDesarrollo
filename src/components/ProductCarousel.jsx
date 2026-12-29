import { useRef } from "react";
import { FaChevronLeft, FaChevronRight } from "react-icons/fa6";

/** Carrusel horizontal reutilizable para destacados y categorías. */
export default function ProductCarousel({ children, className = "" }) {
  const trackRef = useRef(null);

  function desplazar(direccion) {
    const track = trackRef.current;
    if (!track) return;
    const tarjeta = track.querySelector(".producto-card");
    const distancia = tarjeta ? tarjeta.getBoundingClientRect().width + 20 : track.clientWidth * 0.8;
    track.scrollBy({ left: direccion * distancia, behavior: "smooth" });
  }

  return (
    <div className={`productos-carrusel ${className}`}>
      <button className="carrusel-control anterior" type="button" aria-label="Ver productos anteriores" onClick={() => desplazar(-1)}>
        <FaChevronLeft />
      </button>
      <div className="productos-grid" ref={trackRef}>
        {children}
      </div>
      <button className="carrusel-control siguiente" type="button" aria-label="Ver más productos" onClick={() => desplazar(1)}>
        <FaChevronRight />
      </button>
    </div>
  );
}
