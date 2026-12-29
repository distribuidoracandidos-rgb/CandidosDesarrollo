import { useEffect, useRef } from "react";
import "../styles/ProductCarousel.css";

/** Destacados en movimiento continuo. Se frena mientras se lo usa y sigue solo. */
export default function ProductCarousel({ children }) {
  const ref = useRef(null);
  const items = [children].flat(2).filter(Boolean);
  const veces = items.length ? Math.max(1, Math.ceil(6 / items.length)) : 0;
  const tanda = Array.from({ length: veces }, () => items).flat();

  useEffect(() => {
    const pista = ref.current;
    if (!pista || !items.length || window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    let pos = pista.scrollLeft, antes = performance.now(), pausaHasta = 0, encima = false, cuadro;
    const pausar = () => (pausaHasta = performance.now() + 2500);
    const entrar = (e) => e.pointerType === "mouse" && (encima = true);
    const salir = () => (encima = false);
    function paso(ahora) {
      const dt = Math.min(50, ahora - antes);
      antes = ahora;
      const mitad = pista.firstElementChild.offsetWidth;
      if (encima || ahora < pausaHasta || document.querySelector(".ficha-fondo")) pos = pista.scrollLeft;
      else {
        pos = (pos + dt * 0.04) % mitad;
        pista.scrollLeft = pos;
      }
      cuadro = requestAnimationFrame(paso);
    }
    const eventos = [["pointerenter", entrar], ["pointerleave", salir], ["pointerdown", pausar], ["touchmove", pausar], ["wheel", pausar]];
    eventos.forEach(([n, f]) => pista.addEventListener(n, f, { passive: true }));
    cuadro = requestAnimationFrame(paso);
    return () => {
      cancelAnimationFrame(cuadro);
      eventos.forEach(([n, f]) => pista.removeEventListener(n, f));
    };
  }, [items.length]);

  return (
    <div className="carrusel-auto" ref={ref}>
      {[0, 1].map((copia) => (
        <div className="carrusel-tanda" key={copia} aria-hidden={copia === 1}>{tanda.map((hijo, i) => <div key={i}>{hijo}</div>)}</div>
      ))}
    </div>
  );
}
