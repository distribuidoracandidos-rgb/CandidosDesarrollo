import "../styles/Home.css";
import CategoryCard from "../components/CategoryCard";
import ProductCard from "../components/ProductCard";
import ServiceCard from "../components/ServiceCard";
import ProductCarousel from "../components/ProductCarousel";
import BrandsCarousel from "../components/BrandsCarousel";
import TrustedBy from "../components/TrustedBy";
import TestimonialsSection from "../components/TestimonialsSection";
import StatsSection from "../components/StatsSection";
import Newsletter from "../components/Newsletter";
import Footer from "../components/Footer";
import Layout from "../components/Layout";
import HeroSlider from "../components/HeroSlider";
import Benefits from "../components/Benefits";
import ComoPedir from "../components/ComoPedir";
import { useProducts } from "../context/ProductsContext";

function Home() {
  const { productos, loading } = useProducts();

  // Categorías únicas
  const categorias = [...new Set(productos.map((p) => p.CATEGORIA))];

  // Para cada categoría, usamos la foto de un producto real de esa
  // categoría como fondo de la tarjeta (preferimos uno marcado como
  // destacado, si no hay, el primero que tenga foto cargada). Así queda
  // sincronizado solo con la base de datos, sin tener que elegir fotos
  // a mano ni tocar código cuando cambien los productos.
const fotoPorCategoria = {
  Cigarrillos: "tabaco2.jpg",
  Tabacos: "tabaco.jpg",
  Bebida: "bebida.jpg",
  Accesorios: "accesorio.jpg",
  Bazar: "termo.png",      // Cambialo cuando tengas una imagen de bazar
  Comestibles: "alf.jpg",
  Snack: "snack.jpg",
  SUBE: "sube.jpg",
};

const cantidadPorCategoria = {};
categorias.forEach((categoria) => {
  cantidadPorCategoria[categoria] = productos.filter(
    (p) => p.CATEGORIA === categoria
  ).length;
});


  const destacados = productos.filter((p) => p.DESTACADO === "SI");

  return (
    <Layout>

      <HeroSlider />

      <Benefits />

      <div className="servicios-fila">
        <ServiceCard />
      </div>

      <h2 id="categorias" className="titulo-seccion">Categorías</h2>

      <div className="categorias-grid">
        {loading && [1, 2, 3, 4].map((n) => <div key={n} className="esqueleto" />)}
        {categorias.map((categoria) => (
          <CategoryCard
            key={categoria}
            nombre={categoria}
            slug={categoria.toLowerCase()}
            foto={fotoPorCategoria[categoria]}
            cantidad={cantidadPorCategoria[categoria]}
          />
        ))}
      </div>

      <BrandsCarousel />

      <h2 className="titulo-seccion">Productos destacados</h2>

      {loading ? (
        <div className="productos-grid">{[1, 2, 3, 4].map((n) => <div key={n} className="esqueleto alto" />)}</div>
      ) : (
        <ProductCarousel>
          {destacados.map((producto) => (
          <ProductCard
            key={producto.ID}
            producto={producto}
          />
        ))}
        </ProductCarousel>
      )}

      <ComoPedir listo={!loading} />

      <TrustedBy />

      <TestimonialsSection />

      <StatsSection />

      <Newsletter />

      <Footer />

    </Layout>
  );
}

export default Home;
