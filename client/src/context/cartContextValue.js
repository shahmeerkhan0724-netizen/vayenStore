import { createContext } from 'react';

export const CartContext = createContext(null);

export const buildCartItemKey = (
  productId,
  selectedSize = '',
  selectedColor = ''
) => `${productId}__${selectedSize || ''}__${selectedColor || ''}`;
