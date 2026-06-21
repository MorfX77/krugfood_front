export interface Product {
  id: number;
  pk_product: number;
  name: string;
  price: number;
  description: string;
  on_sale: boolean;
  manufacture?: boolean;
  image: string | null;
  image_list?: string | null;
  fk_category: number | null;
  categoryName: string;
  fk_pizza_size: number | null;
  weight: number | null;
  base_weight?: number | null;
  _finalPrice?: boolean;
  fk_unit?: number | null;
  critical_stock?: number;
}

export interface Weight {
  pk_weight: number;
  count: string;
  fk_product: number;
  fk_pizza_size: number;
}

export interface PizzaPrice {
  pk_pizza_price: number;
  price_by_size: number;
  fk_product: number;
  fk_pizza_size: number;
  fk_pizza_size_pizza_size?: PizzaSize;
  fk_product_product?: Product;
}

export interface PizzaSize {
  id: number;
  pk_pizza_size?: number;
  size_name: string;
  size: number;
}

export interface Category {
  id: number | null;
  pk_category?: number;
  name: string;
  products?: Product[];
}

export interface Condition {
  id: number;
  pk_condition?: number;
  content: string;
}

export interface Promotion {
  id: number;
  pk_promotion?: number;
  promocode: string;
  discount_percentage: number;
  start_date: string;
  end_date: string | null;
  fk_condition: number | null;
  condition_content?: string | null;
  is_active: number;
  isActive?: boolean;
}

export interface RecipeIngredient {
  id: number;
  pk_structure?: number;
  count: number;
  fk_unit: number;
  fk_pizza: number;
  fk_product: number;
  ingredient_name?: string;
  unit_name?: string;
}

export interface Unit {
  id: number;
  pk_unit?: number;
  name: string;
}

export interface OrderStatus {
  pk_order_status: number;
  status_name: string;
}

export interface CartItem {
  pk_cart: number;
  count: number;
  fk_user: number;
  fk_order: number | null;
  fk_product: number;
  fk_product_product?: Product;
  selected_size?: number | null;
  item_price?: number;
  fk_pizza_size?: number | null;
  fk_pizza_size_pizza_size?: PizzaSize;
  product_name?: string;
  excluded_ingredients?: string | number[];
}

export interface OrderItem {
  id: number;
  pk_cart?: number;
  count: number;
  fk_user: number;
  fk_order: number;
  fk_product: number;
  product_name?: string;
  product_price?: number;
  product_weight?: number;
  selected_size?: number | null;
}

export interface User {
  id: number;
  pk_user?: number;
  firstname: string;
  lastname: string;
  patronymic?: string | null;
  number: string;
  email?: string | null;
  card?: string | null;
  password?: string;
  address?: string | null;
  user_bonus: number;
  fk_role: number;
  role_name?: string;
}

export interface Role {
  id: number;
  pk_role?: number;
  role_title: string;
}

export interface Review {
  pk_review: number;
  rating: number;
  review_text: string;
  created_at: string;
  fk_user: number;
  user_name?: string;
}

export const SELLABLE_CATEGORIES = ['Пиццы', 'Напитки', 'Закуски', 'Комбо', 'Добавки'];

export const PIZZA_SIZE_CONFIG: Record<number, { size: number; weight: number; multiplier: number }> = {
  1: { size: 25, weight: 450, multiplier: 0.8 },
  2: { size: 30, weight: 550, multiplier: 1.0 },
  3: { size: 35, weight: 650, multiplier: 1.2 }
};

export const DEFAULT_WEIGHTS: Record<string, number> = {
  'Пиццы': 550,
  'Напитки': 500,
  'Закуски': 150,
  'Комбо': 1000,
  'Добавки': 50
};

//@ts-ignore
import pepperoniImage from '../images/Пепперони.svg';

export const DEFAULT_IMAGES: Record<string, string> = {
  'Пиццы': pepperoniImage,
  'Напитки': 'https://images.unsplash.com/photo-1544145945-f90425340c7e?auto=format&fit=crop&q=80&w=600',
  'Закуски': 'https://images.unsplash.com/photo-1546069901-ba9599a7e63c?auto=format&fit=crop&q=80&w=600',
  'Комбо': 'https://images.unsplash.com/photo-1565299624946-b28f40a0ae38?auto=format&fit=crop&q=80&w=600',
  'Добавки': 'https://images.unsplash.com/photo-1571091655789-405eb7a3a3a8?auto=format&fit=crop&q=80&w=600'
};

export const getPizzaWeightBySizeId = (sizeId?: number | null): number => {
  if (!sizeId) return DEFAULT_WEIGHTS['Пиццы'];
  return PIZZA_SIZE_CONFIG[sizeId]?.weight || DEFAULT_WEIGHTS['Пиццы'];
};

export const getPizzaWeightString = (sizeId?: number | null): string => `${getPizzaWeightBySizeId(sizeId)}г`;
export const getPizzaPriceMultiplier = (sizeId?: number | null): number => {
  if (!sizeId) return 1.0;
  const multipliers: Record<number, number> = { 1: 0.8, 2: 1.0, 3: 1.2 };
  return multipliers[sizeId] || 1.0;
};
export const getPizzaSizeInCm = (sizeId?: number | null): number => {
  if (!sizeId) return 30;
  return PIZZA_SIZE_CONFIG[sizeId]?.size || 30;
};
export const getDefaultWeight = (categoryName: string): number => DEFAULT_WEIGHTS[categoryName] || 500;
export const getWeightString = (weight?: number | null, categoryName?: string): string => {
  if (weight) {
    if (categoryName === 'Напитки') return `${weight / 1000}л`;
    return `${weight}г`;
  }
  const defaultWeight = getDefaultWeight(categoryName || '');
  if (categoryName === 'Напитки') return `${defaultWeight / 1000}л`;
  return `${defaultWeight}г`;
};
export const getDefaultImage = (categoryName?: string): string => DEFAULT_IMAGES[categoryName || 'Пиццы'];
export const parseImageList = (product: Product): string[] => {
  if (!product.image_list) return [];
  try {
    const parsed = JSON.parse(product.image_list);
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return product.image_list.split(',').map(img => img.trim()).filter(Boolean);
  }
};
export const getAllProductImages = (product: Product): string[] => {
  const images: string[] = [];
  if (product.image) images.push(product.image);
  images.push(...parseImageList(product));
  return images;
};
export const calculateProductWeight = (product: Product, selectedSizeId?: number | null): string => {
  if (product.categoryName === 'Пиццы' && selectedSizeId) return getPizzaWeightString(selectedSizeId);
  if (product.categoryName === 'Пиццы') return getPizzaWeightString(product.fk_pizza_size || 2);
  return getWeightString(product.weight, product.categoryName);
};
export const calculateProductPrice = (product: Product, selectedSizeId?: number | null): number => {
  const basePrice = typeof product.price === 'string' ? parseFloat(product.price) : product.price;
  if (product.categoryName === 'Пиццы' && selectedSizeId) return Math.round(basePrice * getPizzaPriceMultiplier(selectedSizeId));
  return basePrice;
};

export interface UserProfile {
  pk_user: number;
  firstname: string;
  lastname: string;
  patronymic?: string | null;
  email?: string | null;
  number: string;
  address?: string | null;
  card?: string | null;
  user_bonus: number;
  fk_role: number;
  role_name?: string;
}

export interface FavoriteDish {
  product_id: number;
  product_name: string;
  times_ordered: number;
  last_ordered: string;
  image?: string;
  price?: number;
  favorite_size?: number | null;
}

export interface BonusTransaction {
  pk_bonus_history?: number;
  date: string;
  description: string;
  added_bonus: number;
  subtracted_bonus: number;
  balance: number;
}

export interface Order {
  pk_order: number;
  total_price: number;
  original_price?: number;
  bonuses_used: number;
  fk_delivery_type: number;
  fk_order_status: number;
  created_at: string;
  carts?: CartItem[];
  items?: { product_name?: string; count: number; price: number }[];
  fk_order_status_order_status?: OrderStatus;
  client_verification_code?: string;
}

export interface StorageItem {
  pk_storage: number;
  quantity_in_stock: number;
  quantity_display?: string;
  quantity_in_stock_kg?: number;
  expiration_date: string;
  fk_product: number;
  fk_unit: number;
  fk_product_product?: Product;
  fk_unit_unit?: Unit;
  product?: Product;
}