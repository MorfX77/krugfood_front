import { createContext, useContext, useState, useEffect, useRef } from 'react';
import type { ReactNode } from 'react';
import type { Product } from '../types/models';
import { parseExcludedIngredients } from '../utils/parsers';
import $api from '../api/clientAxios';

export interface CartItem {
  product: Product;
  quantity: number;
  cartItemId?: number;
  uniqueKey?: string;
  toppings?: string[];
  product_name?: string;
  excluded_ingredients?: number[];
}

interface CartContextType {
  cart: CartItem[];
  isCartOpen: boolean;
  addToCart: (product: Product, shouldOpenCart?: boolean, excludedIngredients?: number[]) => Promise<void>;
  removeFromCart: (cartItemId: number) => Promise<void>;
  updateQuantity: (cartItemId: number, newQuantity: number) => Promise<void>;
  openCart: () => void;
  closeCart: () => void;
  cartTotal: number;
  itemsCount: number;
  loadCartFromAPI: () => Promise<void>;
  isLoading: boolean;
}

const CartContext = createContext<CartContextType | undefined>(undefined);

interface PriceCacheType {
  [productId: number]: {
    [sizeId: number]: number;
  };
}

export const CartProvider = ({ children }: { children: ReactNode }) => {
  const [cart, setCart] = useState<CartItem[]>([]);
  const [isCartOpen, setIsCartOpen] = useState(false);
  const [isLoading, setIsLoading] = useState(false);
  const [weightCache, setWeightCache] = useState<Record<number, Record<number, number>>>({});
  const [priceCache, setPriceCache] = useState<PriceCacheType>({});
  const cartItemDetailsRef = useRef<Record<number, { productId: number; sizeId: number | null; toppings?: string[]; excluded?: number[] }>>({});

  const openCart = () => setIsCartOpen(true);
  const closeCart = () => setIsCartOpen(false);

  const loadProductPrices = async (productId: number) => {
    if (priceCache[productId]) return priceCache[productId];
    try {
      const response = await $api.get(`/pizza-prices/product/${productId}`);
      const prices: Record<number, number> = {};
      if (response.data.prices && Array.isArray(response.data.prices)) {
        response.data.prices.forEach((priceItem: any) => {
          const sizeId = priceItem.fk_pizza_size;
          const priceValue = parseInt(priceItem.price_by_size, 10);
          if (!isNaN(priceValue)) {
            prices[sizeId] = priceValue;
          }
        });
      }
      setPriceCache(prev => ({ ...prev, [productId]: prices }));
      return prices;
    } catch (error) {
      console.error(`Ошибка загрузки цен для продукта ${productId}:`, error);
      return {};
    }
  };

  const loadProductWeights = async (productId: number) => {
    if (weightCache[productId]) return weightCache[productId];
    try {
      const response = await $api.get(`/weights/product/${productId}`);
      const weights = response.data.weights || [];
      const productWeights: Record<number, number> = {};
      weights.forEach((w: any) => {
        if (w.fk_pizza_size) {
          productWeights[w.fk_pizza_size] = Number(w.count);
        }
      });
      setWeightCache(prev => ({ ...prev, [productId]: productWeights }));
      return productWeights;
    } catch (error) {
      console.error(`Ошибка загрузки весов для продукта ${productId}:`, error);
      return {};
    }
  };

  const loadCartFromAPI = async () => {
    setIsLoading(true);
    try {
      const response = await $api.get('/carts');
      const cartItems = response.data.carts || [];
      if (cartItems.length === 0) {
        setCart([]);
        setIsLoading(false);
        return;
      }
      const productIds = [...new Set(cartItems.map((item: any) => Number(item.fk_product_product?.pk_product || item.fk_product)))];
      for (const productId of productIds) {
        await loadProductWeights(productId);
        await loadProductPrices(productId);
      }
        const formattedCart = await Promise.all(cartItems.map(async (item: any) => {
        const product = item.fk_product_product;
        const productId = product?.pk_product || item.fk_product;
        const cartId = item.pk_cart;
        const sizeId = item.fk_pizza_size || null;
        const itemDetails = cartItemDetailsRef.current[cartId];
        const toppings = itemDetails?.toppings || [];
        let excluded: number[] = parseExcludedIngredients(item.excluded_ingredients);
        if (item.excluded_ingredients) {
          if (Array.isArray(item.excluded_ingredients)) {
            excluded = item.excluded_ingredients;
          } else if (typeof item.excluded_ingredients === 'string') {
            try { excluded = JSON.parse(item.excluded_ingredients); } catch(e) { excluded = []; }
          }
        }
        return {
          cartItemId: cartId,
          product: {
            id: productId,
            pk_product: product?.pk_product,
            name: product?.name || 'Продукт',
            price: Number(item.item_price) || 0,
            description: product?.description || '',
            image: product?.image,
            on_sale: product?.on_sale || false,
            weight: product?.weight,
            categoryName: product?.categoryName,
            fk_pizza_size: sizeId
          },
          quantity: item.count,
          toppings: toppings,
          uniqueKey: sizeId ? `${productId}_${sizeId}_${toppings.sort().join('_')}_${excluded.sort().join('_')}` : `${productId}`,
          product_name: item.product_name,
          excluded_ingredients: excluded,
        };
      }));
      setCart(formattedCart);
    } catch (error) {
      console.error('Ошибка загрузки корзины:', error);
      setCart([]);
    } finally {
      setIsLoading(false);
    }
  };

  const addToCart = async (product: Product, shouldOpenCart: boolean = false, excludedIngredients: number[] = []) => {
    try {
      let finalPrice = product.price;
      let toppingsList: string[] = [];
      let baseName = product.name;
      if (product.name.includes(' + ')) {
        const parts = product.name.split(' + ');
        baseName = parts[0];
        toppingsList = parts.slice(1).join(', ').split(', ');
      }
      if (product.categoryName === 'Пиццы' && product.fk_pizza_size && !(product as any)._finalPrice) {
        const prices = await loadProductPrices(product.id);
        const priceForSize = prices[product.fk_pizza_size];
        if (priceForSize) finalPrice = priceForSize;
      }
      const productKey = `${product.id}_${product.fk_pizza_size || ''}_${toppingsList.sort().join('_')}_${excludedIngredients.sort().join('_')}`;
      const existingItem = cart.find(item => {
        const itemToppings = (item as any).toppings || [];
        const itemExcluded = (item as any).excluded_ingredients || [];
        const itemKey = `${item.product.id}_${item.product.fk_pizza_size || ''}_${itemToppings.sort().join('_')}_${itemExcluded.sort().join('_')}`;
        return itemKey === productKey;
      });
      if (existingItem && existingItem.cartItemId) {
        await updateQuantity(existingItem.cartItemId, existingItem.quantity + 1);
      } else {
        const response = await $api.post('/carts', {
          fk_product: product.id,
          quantity: 1,
          item_price: finalPrice,
          fk_pizza_size: product.fk_pizza_size,
          product_name: product.name,
          excluded_ingredients: JSON.stringify(excludedIngredients)
        });
        const newItemId = response.data.newItem?.pk_cart;
        if (newItemId) {
          cartItemDetailsRef.current[newItemId] = {
            productId: product.id,
            sizeId: product.fk_pizza_size || null,
            toppings: toppingsList,
            excluded: excludedIngredients
          };
        }
        await loadCartFromAPI();
      }
      if (shouldOpenCart) openCart();
    } catch (error: any) {
      console.error('Ошибка добавления в корзину:', error);
      const errorMessage = error.response?.data?.message || 'Ошибка добавления в корзину';
      alert(errorMessage);
    }
  };

  const removeFromCart = async (cartItemId: number) => {
    try {
      await $api.delete(`/carts/${cartItemId}`);
      delete cartItemDetailsRef.current[cartItemId];
      await loadCartFromAPI();
    } catch (error) {
      console.error('Ошибка удаления из корзины:', error);
      alert('Ошибка при удалении товара из корзины');
    }
  };

  const updateQuantity = async (cartItemId: number, newQuantity: number) => {
    if (newQuantity < 1) {
      await removeFromCart(cartItemId);
      return;
    }
    try {
      await $api.patch(`/carts/${cartItemId}`, { quantity: newQuantity });
      setCart(prev => prev.map(item =>
        item.cartItemId === cartItemId ? { ...item, quantity: newQuantity } : item
      ));
    } catch (error: any) {
      console.error('Ошибка обновления количества:', error);
      await loadCartFromAPI();
      alert('Ошибка при обновлении количества');
    }
  };

  const cartTotal = cart.reduce((sum, item) => sum + (Number(item.product.price) * item.quantity), 0);
  const itemsCount = cart.reduce((sum, item) => sum + item.quantity, 0);

  useEffect(() => {
    const savedCartDetails = localStorage.getItem('cartItemDetails');
    if (savedCartDetails) {
      try {
        const parsed = JSON.parse(savedCartDetails);
        cartItemDetailsRef.current = parsed;
      } catch (e) { console.error(e); }
    }
    loadCartFromAPI();
  }, []);

  useEffect(() => {
    localStorage.setItem('cartItemDetails', JSON.stringify(cartItemDetailsRef.current));
  }, [cart]);

  return (
    <CartContext.Provider value={{ cart, isCartOpen, addToCart, removeFromCart, updateQuantity, openCart, closeCart, cartTotal, itemsCount, loadCartFromAPI, isLoading }}>
      {children}
    </CartContext.Provider>
  );
};

export const useCart = () => {
  const context = useContext(CartContext);
  if (!context) throw new Error('useCart must be used within a CartProvider');
  return context;
};