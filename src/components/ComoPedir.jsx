import { useRef } from "react";
import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import { useGSAP } from "@gsap/react";
import BolsaSvg from "./BolsaSvg";
import "../styles/ComoPedir.css";

gsap.registerPlugin(useGSAP, ScrollTrigger);

const PASOS = [
  ["Armá tu carrito", "Sumá cajas, packs o unidades."],
  ["Mandalo por WhatsApp", "Revisás el pedido y lo enviás."],
  ["Pagá tu cuenta", "Transferencia, o efectivo con 10% de descuento."],
  ["¡Llegó tu pedido!", "Hasta 3 días en Paraná y alrededores."],
];

function ComoPedir({ listo }) {
  const ref = useRef(null);

  useGSAP(
    () => {
      const mm = gsap.matchMedia();
      mm.add("(prefers-reduced-motion: no-preference) and (min-height: 520px)", () => {
        const q = (s) => ref.current.querySelector(s);
        const camino = q(".camino"), base = q(".base"), avance = q(".avance"), bolsa = q(".camino-bolsa");
        const estado = { p: 0 };
        let largo = 0;
        ref.current.classList.add("animado");

        function pintar() {
          const d = largo * estado.p;
          const pos = base.getPointAtLength(d);
          const sig = base.getPointAtLength(Math.min(largo, d + 8));
          const ant = base.getPointAtLength(Math.max(0, d - 8));
          gsap.set(bolsa, { x: pos.x, y: pos.y });
          gsap.set(bolsa.firstElementChild, { rotate: Math.atan2(sig.y - ant.y, sig.x - ant.x) * 25, transformOrigin: "50% 100%" });
          avance.style.strokeDasharray = `${d} ${largo}`;
          avance.style.opacity = estado.p ? 1 : 0;
          const paso = Math.round(estado.p * 3);
          q(".dia span").textContent = paso;
          ref.current.querySelectorAll("li").forEach((li, i) => li.classList.toggle("activo", i === paso));
        }

        function trazar() {
          const w = camino.offsetWidth;
          const k = camino.offsetHeight / 215;
          const curva = `M0 ${165 * k} C ${w * 0.2} ${80 * k} ${w * 0.34} ${100 * k} ${w * 0.5} ${160 * k} S ${w * 0.82} ${240 * k} ${w} ${140 * k}`;
          base.setAttribute("d", curva);
          avance.setAttribute("d", curva);
          largo = base.getTotalLength();
          pintar();
        }

        trazar();
        ScrollTrigger.addEventListener("refreshInit", trazar);
        const alto = () => document.querySelector(".header")?.offsetHeight || 0;

        gsap
          .timeline({
            defaults: { ease: "none", duration: 3 },
            scrollTrigger: { trigger: ref.current, start: () => `top ${alto()}px`, end: "+=2200", scrub: 1, pin: true, invalidateOnRefresh: true },
          })
          .to(estado, { p: 1, onUpdate: pintar });

        return () => {
          ScrollTrigger.removeEventListener("refreshInit", trazar);
          ref.current?.classList.remove("animado");
        };
      });
    },
    { scope: ref, dependencies: [listo], revertOnUpdate: true }
  );

  return (
    <div>
      <section className="como-pedir" ref={ref}>
        <h2>Pedir es fácil</h2>
        <div className="dia">Día <span>0</span></div>
        <div className="camino">
          <svg className="ruta">
            <path className="base" />
            <path className="avance" />
          </svg>
          <div className="camino-bolsa"><BolsaSvg /></div>
        </div>
        <div className="pasos">
          <ol>
            {PASOS.map(([titulo, texto], i) => (
              <li key={titulo}>
                <b>{i + 1}</b>
                <h3>{titulo}</h3>
                <p>{texto}</p>
              </li>
            ))}
          </ol>
        </div>
        <a href="#categorias" className="hero-boton">Armar mi pedido</a>
      </section>
    </div>
  );
}

export default ComoPedir;
