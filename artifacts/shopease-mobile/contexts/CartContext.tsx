import React, { createContext, useContext, useState, useCallback } from "react";

type CartContextValue = {
  itemCount: number;
  bumpCount: (n: number) => void;
  setCount: (n: number) => void;
};

const CartContext = createContext<CartContextValue | null>(null);

export function CartProvider({ children }: { children: React.ReactNode }) {
  const [itemCount, setItemCount] = useState(0);

  const bumpCount = useCallback((n: number) => {
    setItemCount((prev) => prev + n);
  }, []);

  const setCount = useCallback((n: number) => {
    setItemCount(n);
  }, []);

  return (
    <CartContext.Provider value={{ itemCount, bumpCount, setCount }}>
      {children}
    </CartContext.Provider>
  );
}

export function useCart() {
  const ctx = useContext(CartContext);
  if (!ctx) throw new Error("useCart must be used inside CartProvider");
  return ctx;
}
