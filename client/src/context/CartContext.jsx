import { useCallback, useEffect, useMemo, useState } from 'react';
import toast from 'react-hot-toast';
import { CartContext, buildCartItemKey } from './cartContextValue';
import { getEffectivePrice } from '../utils/formatters';

const CART_STORAGE_KEY = 'vayen_store_cart_v1';

const loadInitialCart = () => {
  try {
    const raw = localStorage.getItem(CART_STORAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
};

export function CartProvider({ children }) {
  const [items, setItems] = useState(loadInitialCart);

  useEffect(() => {
    try {
      localStorage.setItem(CART_STORAGE_KEY, JSON.stringify(items));
    } catch {
      // Ignore storage quota errors
    }
  }, [items]);

  const addToCart = useCallback(
    (product, quantity = 1, { selectedSize = '', selectedColor = '' } = {}) => {
      if (!product?._id) return false;

      if (!product.isAvailable || product.stock <= 0) {
        toast.error('This product is currently out of stock');
        return false;
      }

      const sizes = product.variations?.sizes || [];
      const colors = product.variations?.colors || [];

      if (sizes.length > 0 && !selectedSize) {
        toast.error('Please select a size');
        return false;
      }
      if (colors.length > 0 && !selectedColor) {
        toast.error('Please select a color');
        return false;
      }

      const key = buildCartItemKey(product._id, selectedSize, selectedColor);
      const qtyToAdd = Math.max(1, Math.floor(Number(quantity) || 1));

      let exceededStock = false;
      setItems((prev) => {
        const existingIndex = prev.findIndex((item) => item.key === key);
        if (existingIndex !== -1) {
          const existing = prev[existingIndex];
          const nextQty = existing.quantity + qtyToAdd;
          if (nextQty > product.stock) {
            exceededStock = true;
            return prev;
          }
          return prev.map((item, idx) =>
            idx === existingIndex
              ? {
                  ...item,
                  quantity: nextQty,
                  stock: product.stock,
                  unitPrice: getEffectivePrice(product),
                  regularPrice: product.price,
                }
              : item
          );
        }

        if (qtyToAdd > product.stock) {
          exceededStock = true;
          return prev;
        }

        return [
          ...prev,
          {
            key,
            productId: product._id,
            slug: product.slug,
            name: product.name,
            image: product.images?.[0]?.url || '',
            unitPrice: getEffectivePrice(product),
            regularPrice: product.price,
            stock: product.stock,
            selectedSize,
            selectedColor,
            quantity: qtyToAdd,
          },
        ];
      });

      if (exceededStock) {
        toast.error(`Only ${product.stock} unit(s) available in stock`);
        return false;
      }

      toast.success(`${product.name} added to bag`);
      return true;
    },
    []
  );

  const updateQuantity = useCallback((key, nextQuantity) => {
    const qty = Math.floor(Number(nextQuantity) || 0);
    if (qty <= 0) {
      setItems((prev) => prev.filter((item) => item.key !== key));
      return;
    }

    setItems((prev) =>
      prev.map((item) => {
        if (item.key !== key) return item;
        if (item.stock && qty > item.stock) {
          toast.error(`Maximum ${item.stock} available in stock`);
          return { ...item, quantity: item.stock };
        }
        return { ...item, quantity: qty };
      })
    );
  }, []);

  const removeFromCart = useCallback((key) => {
    setItems((prev) => prev.filter((item) => item.key !== key));
  }, []);

  const clearCart = useCallback(() => {
    setItems([]);
  }, []);

  const summary = useMemo(() => {
    const itemCount = items.reduce((sum, item) => sum + item.quantity, 0);
    const subtotal = items.reduce(
      (sum, item) => sum + item.unitPrice * item.quantity,
      0
    );
    const freeThreshold = Number(
      import.meta.env.VITE_FREE_SHIPPING_THRESHOLD ?? 100
    );
    const flatFee = Number(import.meta.env.VITE_FLAT_SHIPPING_FEE ?? 10);
    const estimatedShipping =
      subtotal <= 0 || subtotal >= freeThreshold ? 0 : Math.max(0, flatFee);
    const estimatedTotal = subtotal + estimatedShipping;

    return {
      itemCount,
      subtotal,
      estimatedShipping,
      estimatedTotal,
      freeThreshold,
    };
  }, [items]);

  return (
    <CartContext.Provider
      value={{
        items,
        ...summary,
        addToCart,
        updateQuantity,
        removeFromCart,
        clearCart,
      }}
    >
      {children}
    </CartContext.Provider>
  );
}
