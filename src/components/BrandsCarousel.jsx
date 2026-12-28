import "@fontsource/archivo-black/400.css";
import "@fontsource/bangers/400.css";
import "@fontsource/bebas-neue/400.css";
import "@fontsource/cinzel/700.css";
import "@fontsource/comfortaa/700.css";
import "@fontsource/exo-2/700.css";
import "@fontsource/fredoka/700.css";
import "@fontsource/lobster/400.css";
import "@fontsource/montserrat/800.css";
import "@fontsource/nunito/800.css";
import "@fontsource/oswald/700.css";
import "@fontsource/pacifico/400.css";
import "@fontsource/playfair-display/700.css";
import "@fontsource/poppins/700.css";
import "@fontsource/quicksand/700.css";
import "@fontsource/roboto-slab/700.css";
import "../styles/BrandsCarousel.css";

const MARCAS = [
  "Sarandi",
  "Chyru",
  "ReVirtual",
  "Claro",
  "Personal",
  "Movistar",
  "Espert",
  "Brownway",
  "CobroExpress",
  "Golden",
  "Fuegolandia",
  "Stanley",
  "DirecTV",
  "Panini",
  "OCB",
  "Rapipago",
  "Golozen",
  "Wolfram",
  "Payway",
  "Tabes SA",
  "Guaymallen",
  "Sube Nacion",
  "Fernet Branca",
  "Candela",
];

const ESTILOS = {
  "Sarandi": { fontFamily: "'Oswald', sans-serif", fontWeight: 700, textTransform: "uppercase" },
  "Chyru": { fontFamily: "'Fredoka', sans-serif", fontWeight: 700, textTransform: "none" },
  "ReVirtual": { fontFamily: "'Exo 2', sans-serif", fontWeight: 700, textTransform: "none" },
  "Claro": { fontFamily: "'Nunito', sans-serif", fontWeight: 800, textTransform: "none" },
  "Personal": { fontFamily: "'Quicksand', sans-serif", fontWeight: 700, textTransform: "lowercase" },
  "Movistar": { fontFamily: "'Comfortaa', sans-serif", fontWeight: 700, textTransform: "lowercase" },
  "Espert": { fontFamily: "'Montserrat', sans-serif", fontWeight: 800, textTransform: "uppercase" },
  "Brownway": { fontFamily: "'Bebas Neue', sans-serif", fontWeight: 400, textTransform: "uppercase" },
  "CobroExpress": { fontFamily: "'Exo 2', sans-serif", fontWeight: 700, textTransform: "none", fontStyle: "italic" },
  "Golden": { fontFamily: "'Playfair Display', sans-serif", fontWeight: 700, textTransform: "none", fontStyle: "italic" },
  "Fuegolandia": { fontFamily: "'Bangers', sans-serif", fontWeight: 400, textTransform: "uppercase" },
  "Stanley": { fontFamily: "'Archivo Black', sans-serif", fontWeight: 400, textTransform: "uppercase" },
  "DirecTV": { fontFamily: "'Montserrat', sans-serif", fontWeight: 800, textTransform: "uppercase" },
  "Panini": { fontFamily: "'Archivo Black', sans-serif", fontWeight: 400, textTransform: "uppercase", fontStyle: "italic" },
  "OCB": { fontFamily: "'Archivo Black', sans-serif", fontWeight: 400, textTransform: "uppercase" },
  "Rapipago": { fontFamily: "'Exo 2', sans-serif", fontWeight: 700, textTransform: "none", fontStyle: "italic" },
  "Golozen": { fontFamily: "'Fredoka', sans-serif", fontWeight: 700, textTransform: "none" },
  "Wolfram": { fontFamily: "'Oswald', sans-serif", fontWeight: 700, textTransform: "uppercase" },
  "Payway": { fontFamily: "'Poppins', sans-serif", fontWeight: 700, textTransform: "lowercase" },
  "Tabes SA": { fontFamily: "'Roboto Slab', sans-serif", fontWeight: 700, textTransform: "uppercase" },
  "Guaymallen": { fontFamily: "'Lobster', sans-serif", fontWeight: 400, textTransform: "none" },
  "Sube Nacion": { fontFamily: "'Montserrat', sans-serif", fontWeight: 800, textTransform: "uppercase" },
  "Fernet Branca": { fontFamily: "'Cinzel', sans-serif", fontWeight: 700, textTransform: "uppercase" },
  "Candela": { fontFamily: "'Pacifico', sans-serif", fontWeight: 400, textTransform: "none" },
};

function BrandsCarousel() {
  // Duplicamos la lista para que el marquee sea infinito y continuo.
  const marcas = [...MARCAS, ...MARCAS];

  return (
    <section id="marcas" className="marcas">
      <h2 className="titulo-seccion">Distribuimos las marcas líderes del mercado</h2>
      <p className="marcas-texto">
        Trabajamos con proveedores de primera línea para garantizarte calidad
        y variedad en cada pedido.
      </p>

      <div className="marcas-carrusel">
        <div className="marcas-track">
          {marcas.map((marca, i) => (
            <span key={`${marca}-${i}`} className="marca-item" style={ESTILOS[marca]}>
              {marca}
            </span>
          ))}
        </div>
      </div>
    </section>
  );
}

export default BrandsCarousel;
