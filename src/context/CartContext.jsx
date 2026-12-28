import { createContext, useContext, useState } from "react";

const CartContext = createContext();

export function CartProvider({ children }) {

  const [cart, setCart] = useState([]);
  const [mensaje, setMensaje] = useState("");
  const [ultimo, setUltimo] = useState({ foto: "", n: 0 });


  function addToCart(producto) {
    setMensaje("Producto agregado");
    setUltimo((u) => ({ foto: producto.FOTO, n: u.n + 1 }));

setTimeout(() => {
  setMensaje("");
}, 2000);

    setCart((prev) => {

      const existe = prev.find(
  (p) =>
    p.ID === producto.ID &&
    p.tipo === producto.tipo
);
      if (existe) {

        return prev.map((p) =>
          p.ID === producto.ID &&
p.tipo === producto.tipo
            ? {
                ...p,
                cantidad: p.cantidad + 1,
              }
            : p
        );

      }

      return [
        ...prev,
        {
          ...producto,
          cantidad: 1,
        },
      ];
    });
  }

  function increase(id, tipo) {

    setCart((prev) =>
      prev.map((p) =>
        p.ID === id && p.tipo === tipo
          ? {
              ...p,
              cantidad: p.cantidad + 1,
            }
          : p
      )
    );

  }

  function decrease(id, tipo) {

    setCart((prev) =>
      prev
        .map((p) =>
          p.ID === id && p.tipo === tipo
            ? {
                ...p,
                cantidad: p.cantidad - 1,
              }
            : p
        )
        .filter((p) => p.cantidad > 0)
    );

  }

  function removeFromCart(id, tipo) {
    setCart((prev) =>
      prev.filter((p) => !(p.ID === id && p.tipo === tipo))
    );
  }

const total = cart.reduce((acc, p) => {
  return acc + (Number(p.precio) * Number(p.cantidad));
}, 0);
console.log(cart);
console.log(total);

  return (
    <CartContext.Provider
      value={{
        cart,
        addToCart,
        increase,
        decrease,
        removeFromCart,
        total,
        mensaje,
        ultimo,
      }}
    >
      {children}
    </CartContext.Provider>
  );

}

export function useCart() {
  return useContext(CartContext);
}
