declare global {
  interface Window {
    ymaps: any;
    currentRoute: any;
  }
  const ymaps: any;
}

export {};

export interface ApiResponse<T> {
  message: string;
  data?: T;
}

export type RoleCode = 'admin' | 'manager' | 'cook' | 'courier' | 'cashier' | 'client';

export interface LoginData {
  login: string;
  password: string;
}

export interface RegisterData {
  firstname: string;
  lastname: string;
  patronymic?: string;
  number: string;
  email: string;
  password: string;
}

export interface AuthUser {
  id: number;
  firstname: string;
  lastname: string;
  patronymic?: string | null;
  email: string;
  number: string;
  role: string;
  role_id: number;
}

export interface AuthResponse {
  message: string;
  token: string;
  user: AuthUser;
}

export interface PizzaPriceInput {
  pizza_size_id: number;
  price: number;
}

export interface WeightInput {
  count: string;
  pizza_size_id?: number | null;
}


export interface CreateProductData {
  name: string;
  description?: string | null;
  price?: number | null;
  on_sale: number;
  manufacture: number;
  image?: string | null;
  image_list?: string | null;
  category_id?: number;
  promotion_id?: number;
  pizza_prices?: PizzaPriceInput[];
  weights?: WeightInput[];
  critical_stock?: number | null;
  fk_unit?: number | null;
  composition?: {
    fk_product: number;
    count: number;
    fk_unit: number;
  }[];
}

export interface PizzaSize {
  pk_pizza_size: number;
  size_name: string;
  size: number;
}

export interface PizzaPrice {
  pk_pizza_price: number;
  fk_product: number;
  fk_pizza_size: number;
  price_by_size: number;
  pizzaSize?: PizzaSize;
}

export interface Category {
  pk_category: number;
  name: string;
}

export interface ProductWeight {
  pk_weight?: number;
  count: string;
  fk_pizza_size?: number | null;
  pizzaSize?: PizzaSize;
}

export interface Unit {
  pk_unit: number;
  name: string;
}

export interface Product {
  pk_product: number;
  name: string;
  description?: string | null;
  price: number | null;
  on_sale: number;
  manufacture: number;
  image: string | null;
  image_list: string | null;
  categories?: Category[];
  pizzaPrices?: PizzaPrice[];
  weights?: ProductWeight[];
  critical_stock?: number | null;
  fk_unit?: number | null;
  unit?: Unit | null;
}

export interface Role {
  pk_role: number;
  role_title: string;
}

export interface User {
  pk_user: number;
  firstname: string;
  lastname: string;
  patronymic?: string;
  number: string;
  email?: string;
  card?: string;
  address?: string;
  user_bonus: number;
  fk_role: number;
  role?: Role;
}

export interface CreateUserData {
  firstname: string;
  lastname: string;
  patronymic?: string;
  number: string;
  email?: string;
  password?: string;
  address?: string;
  fk_role?: number;
}

export interface BonusHistory {
  pk_bonus_history: number;
  fk_user: number;
  date: string;
  description: string;
  added_bonus: number;
  subtracted_bonus: number;
  balance: number;
}

export interface Condition {
  pk_condition: number;
  content: string;
}

export interface Promotion {
  pk_promotion: number;
  promocode?: string;
  start_date: string;
  end_date?: string;
  discount_percentage?: number;
  fk_condition?: number;
  is_active: number;
  condition?: Condition;
}

export interface CreatePromotionData {
  promocode?: string;
  start_date: string;
  end_date?: string;
  discount_percentage?: number;
  fk_condition?: number;
  is_active: number;
}

export interface OrderStatus {
  pk_order_status: number;
  status_name: string;
}

export interface DeliveryType {
  pk_delivery_type: number;
  type_name: string;
}

export interface Order {
  pk_order: number;
  total_price: number;
  original_price?: number;
  bonuses_used?: number;
  fk_delivery_type: number;
  fk_order_status: number;
  created_at: string;
  orderStatus?: OrderStatus;
  deliveryType?: DeliveryType;
  client_verification_code?: string;
  delivery_comment?: string;
  user?: User;
  items?: CartItem[];
}

export interface OrderFull {
  pk_order: number;
  total_price: number;
  original_price?: number;
  bonuses_used?: number;
  fk_delivery_type: number;
  fk_order_status: number;
  created_at: string;
  orderStatus?: OrderStatus;
  deliveryType?: DeliveryType;
  user?: User;
  items?: CartItem[];
  client_verification_code?: string;
  delivery_comment?: string;
}

export interface SiteSettings {
  pk_setting: number;
  bonus_percentage: number;
  city: string;
  address: string;
  map_latitude: number;
  map_longitude: number;
  delivery_fee: number;
  min_order_amount: number;
  phone: string;
  opening_time: string;
  closing_time: string;
}

export interface UpdateSiteSettingsData {
  bonus_percentage?: number;
  city?: string;
  address?: string;
  map_latitude?: number;
  map_longitude?: number;
  delivery_fee?: number;
  min_order_amount?: number;
  phone?: string;
  working_hours?: string;
}

export interface ProductImportResult {
  message: string;
  imported: number;
  errors?: string[];
}

export interface WorkshiftSchedule {
  fk_workshift: number;
  fk_user: number;
  user?: User;
}

export interface Workshift {
  pk_workshift: number;
  shift_start: string;
  shift_end?: string | null;
  active: number;
  schedules?: WorkshiftSchedule[];
}

export interface CreateWorkshiftData {
  shift_start: string;
  shift_end?: string;
  active?: number;
  user_ids?: number[];
}

export interface UpdateWorkshiftData {
  shift_start?: string;
  shift_end?: string;
  active?: number;
  user_ids?: number[];
}

export interface Schedule {
  fk_workshift: number;
  fk_user: number;
  user?: User;
}

export interface Activity {
  fk_workshift: number;
  fk_user: number;
  fk_order_status: number;
  fk_order: number;
  workshift?: Workshift;
  user?: { pk_user: number; firstname: string; lastname: string };
  orderStatus?: OrderStatus;
  order?: { pk_order: number; total_price: number; created_at: string; fk_order_status?: number };
}

export interface CreateActivityData {
  workshift_id: number;
  user_id: number;
  order_id: number;
  order_status_id: number;
}

export interface Provider {
  pk_provider: number;
  name: string;
  contact_phone?: string;
  email?: string;
}

export interface CreateProviderData {
  name: string;
  contact_phone?: string;
  email?: string;
}

export interface Shipment {
  pk_shipment: number;
  count: number;
  fk_product: number;
  fk_invoice: number;
  fk_unit: number;
  product?: Product;
  invoice?: Invoice;
}

export interface CreateShipmentData {
  count: number;
  fk_product: number;
  fk_invoice: number;
  fk_unit: number;
}

export interface Invoice {
  pk_invoice: number;

  fk_provider?: number;
  fk_providers?: number;

  date?: string;
  invoice_date?: string;

  status?: 'Заказанный' | 'Принят' | string;
  confirmed_at?: string | null;

  provider?: Provider;
  shipments?: Shipment[];
}

export interface CreateInvoiceData {
  fk_provider: number;
}

export interface CartItem {
  pk_cart: number;
  count: number;
  fk_user: number;
  fk_order: number;
  fk_product: number;
  fk_pizza_size?: number | null;
  item_price?: number;
  product?: Product;
  pizzaSize?: PizzaSize;
}
