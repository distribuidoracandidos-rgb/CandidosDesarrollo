import { FaWhatsapp } from "react-icons/fa6";
import "../styles/Newsletter.css";

function Newsletter() {
  return (
    <section className="newsletter">
      <div className="newsletter-texto">
        <FaWhatsapp className="newsletter-icono" />
        <div>
          <strong>Recibí nuestras novedades y promociones</strong>
          <p>Sumate a nuestra comunidad de WhatsApp.</p>
        </div>
      </div>

      <div className="newsletter-acciones">
        <a
          className="newsletter-canal"
          href="https://chat.whatsapp.com/LILels3923uCH4UYlcbI3j"
          target="_blank"
          rel="noopener noreferrer"
        >
          <FaWhatsapp /> Unirme a la comunidad
        </a>
      </div>
    </section>
  );
}

export default Newsletter;
