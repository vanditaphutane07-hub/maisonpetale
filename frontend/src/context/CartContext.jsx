import { createContext, useContext, useEffect, useState } from 'react';
import { apiFetch } from '../api';
import { useAuth } from './AuthContext';

const CartContext = createContext(null);

const EMPTY_CART = {
  items: [],
  subtotal: 0,
  itemCount: 0,
  hasInvalidItems: false
};

export function CartProvider({ children }) {
  const { token } = useAuth();
  const [cart, setCart] = useState(EMPTY_CART);
  const [loading, setLoading] = useState(false);

  const fetchCart = async () => {
    if (!token) {
      setCart(EMPTY_CART);
      return;
    }
    setLoading(true);
    try {
      const data = await apiFetch('/api/cart');
      setCart({
        items: data.items || [],
        subtotal: data.subtotal || 0,
        itemCount: data.itemCount || 0,
        hasInvalidItems: Boolean(data.hasInvalidItems)
      });
    } catch {
      // Errors handled by apiFetch / callers
    } finally {
      setLoading(false);
    }
  };

  const clearCartState = () => {
    setCart(EMPTY_CART);
  };

  useEffect(() => {
    if (token) {
      fetchCart();
    } else {
      setCart(EMPTY_CART);
    }
  }, [token]);

  return (
    <CartContext.Provider
      value={{
        cart,
        items: cart.items,
        subtotal: cart.subtotal,
        itemCount: cart.itemCount,
        hasInvalidItems: cart.hasInvalidItems,
        loading,
        fetchCart,
        setCart,
        clearCartState
      }}
    >
      {children}
    </CartContext.Provider>
  );
}

export function useCart() {
  return useContext(CartContext);
}
