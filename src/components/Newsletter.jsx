import { FaWhatsapp } from "react-icons/fa6";
import "../styles/Newsletter.css";

const ENLACE_COMUNIDAD = "https://chat.whatsapp.com/LILels3923uCH4UYlcbI3j";

function Newsletter() {
  return (
    <section className="newsletter" aria-labelledby="newsletter-titulo">
      <div className="newsletter-texto">
        <span className="newsletter-icono-wrap"><FaWhatsapp className="newsletter-icono" /></span>
        <div>
          <strong id="newsletter-titulo">Recibí nuestras promociones y novedades</strong>
          <p>Sumate a la comunidad de ventas de Candido’s en WhatsApp.</p>
        </div>
      </div>
      <a className="newsletter-canal" href={ENLACE_COMUNIDAD} target="_blank" rel="noopener noreferrer">
        <FaWhatsapp /> Unirme a la comunidad
      </a>
    </section>
  );
}

export default Newsletter;
