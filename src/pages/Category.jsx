import { useState } from "react";
import { useParams, Link } from "react-router-dom";
import "../styles/Home.css";
import "../styles/Catalogo.css";
import Layout from "../components/Layout";
import ProductCard from "../components/ProductCard";
import ProductCarousel from "../components/ProductCarousel";
import SearchBar from "../components/SearchBar";
import { useProducts } from "../context/ProductsContext";
import { nombreVisible } from "../data/categoryDisplay";

const CAMPOS_PRECIO = [
  "Precio_Carton",
  "Precio_Caja",
  "Precio_Blister",
  "Precio_Pack",
  "Precio_Bulto",
  "Precio_Unidad",
  "Precio_Botella",
];

function precioMinimo(producto) {
  const precios = CAMPOS_PRECIO.map((campo) => Number(producto[campo]) || 0).filter(
    (p) => p > 0
  );
  return precios.length ? Math.min(...precios) : 0;
}

function haySinStock(producto) {
  const valor = producto.Stock ?? producto.STOCK;
  return valor !== undefined && ["no", "0", "false", "sin stock"].includes(String(valor).toLowerCase());
}

function Category() {
  const { nombre } = useParams();
  const { productos, loading } = useProducts();
  const [busqueda, setBusqueda] = useState("");
  const [orden, setOrden] = useState("");
  const [marca, setMarca] = useState("");
  const [minimo, setMinimo] = useState("");
  const [maximo, setMaximo] = useState("");
  const [soloStock, setSoloStock] = useState(false);

  if (loading) {
    return (
      <Layout>
        <h2>Cargando...</h2>
      </Layout>
    );
  }

  const deLaCategoria = productos.filter(
    (p) => p.CATEGORIA.toLowerCase() === nombre.toLowerCase()
  );

  const marcas = [...new Set(deLaCategoria.map((p) => p.Marca).filter(Boolean))];

  const texto = busqueda.trim().toLowerCase();

  let filtrados = texto
    ? deLaCategoria.filter((p) => {
        const producto = (p.Producto || "").toLowerCase();
        const marcaProducto = (p.Marca || "").toLowerCase();
        return producto.includes(texto) || marcaProducto.includes(texto);
      })
    : deLaCategoria;

  if (marca) {
    filtrados = filtrados.filter((p) => p.Marca === marca);
  }

  if (minimo) filtrados = filtrados.filter((p) => precioMinimo(p) >= Number(minimo));
  if (maximo) filtrados = filtrados.filter((p) => precioMinimo(p) && precioMinimo(p) <= Number(maximo));
  if (soloStock) filtrados = filtrados.filter((p) => !haySinStock(p));

  if (orden === "asc") {
    filtrados = [...filtrados].sort((a, b) => precioMinimo(a) - precioMinimo(b));
  } else if (orden === "desc") {
    filtrados = [...filtrados].sort((a, b) => precioMinimo(b) - precioMinimo(a));
  }

  return (
    <Layout>
      <nav className="migas">
        <Link to="/">Inicio</Link> › <span>{nombreVisible(nombre)}</span>
      </nav>

      <h1 className="titulo-categoria">{nombreVisible(nombre)}</h1>

      <SearchBar
        value={busqueda}
        onChange={setBusqueda}
        placeholder={`Buscar en ${nombreVisible(nombre)}...`}
      />

      <div className="filtros-categoria">
        <select value={orden} onChange={(e) => setOrden(e.target.value)}>
          <option value="">Ordenar por precio</option>
          <option value="asc">Menor a mayor</option>
          <option value="desc">Mayor a menor</option>
        </select>
      </div>

      <div className="catalogo">
        <aside className="filtros-lado">
          <strong>Filtrar</strong>
          {marcas.length > 1 && (
            <label>
              Marca
              <select value={marca} onChange={(e) => setMarca(e.target.value)}>
                <option value="">Todas las marcas</option>
                {marcas.map((m) => (
                  <option key={m} value={m}>{m}</option>
                ))}
              </select>
            </label>
          )}
          <label>
            Precio mínimo
            <input type="number" min="0" value={minimo} onChange={(e) => setMinimo(e.target.value)} />
          </label>
          <label>
            Precio máximo
            <input type="number" min="0" value={maximo} onChange={(e) => setMaximo(e.target.value)} />
          </label>
          <label className="check">
            <input type="checkbox" checked={soloStock} onChange={(e) => setSoloStock(e.target.checked)} />
            Solo con stock
          </label>
        </aside>

      {filtrados.length === 0 ? (
        <p className="sin-resultados">
          No encontramos productos que coincidan con tu búsqueda.
        </p>
      ) : (
        <ProductCarousel className={filtrados.length <= 4 ? "pocas-tarjetas" : ""}>
          {filtrados.map((producto) => (
            <ProductCard key={producto.ID} producto={producto} />
          ))}
        </ProductCarousel>
      )}
      </div>
    </Layout>
  );
}

export default Category;
