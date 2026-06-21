import { useState, useEffect } from 'react';
import $api from '../../../api/clientAxios';
import { Loader2, ChefHat } from 'lucide-react';
import type { Order, CartItem } from '../../../types/models';

const parseExcludedIngredients = (value: unknown): number[] => {
    if (!value) return [];
    if (Array.isArray(value)) return value;
    if (typeof value === 'string') {
        let trimmed = value.trim();
        if (trimmed.startsWith('[') && trimmed.endsWith(']')) {
            try {
                const parsed = JSON.parse(trimmed);
                if (Array.isArray(parsed)) return parsed;
            } catch (e) {
                const match = trimmed.match(/\[(.*)\]/);
                if (match) {
                    const numbers = match[1].split(',').map(s => parseInt(s.trim(), 10)).filter(n => !isNaN(n));
                    if (numbers.length) return numbers;
                }
            }
        }
        const numbers = trimmed.split(',').map(s => parseInt(s.trim(), 10)).filter(n => !isNaN(n));
        if (numbers.length) return numbers;
    }
    return [];
};

interface GroupedItem {
  productId: number;
  productName: string;
  baseName: string;
  toppings: string[];
  sizeId: number | null;
  sizeName?: string;
  totalCount: number;
  totalPrice: number;
  items: CartItem[];
  excludedIngredients: number[];
}

interface OrderDetailCardProps {
  order: Order;
  onBack: () => void;
}

const OrderDetailCard: React.FC<OrderDetailCardProps> = ({ order, onBack }) => {
  const [updating, setUpdating] = useState(false);
  const [currentStatus, setCurrentStatus] = useState(order.fk_order_status);
  const [error, setError] = useState('');
  const [selectedGroupKey, setSelectedGroupKey] = useState<string | null>(null);
  const [recipeLoading, setRecipeLoading] = useState(false);
  const [recipeIngredients, setRecipeIngredients] = useState<any[]>([]);
  const [recipeError, setRecipeError] = useState('');
  const [ingredientsMap, setIngredientsMap] = useState<Map<number, string>>(new Map());

  useEffect(() => {
    loadIngredients();
  }, []);

  const loadIngredients = async () => {
    try {
      const response = await $api.get('/products?manufacture=1');
      let products = response.data;
      if (!Array.isArray(products) && products.products) products = products.products;
      if (Array.isArray(products)) {
        const map = new Map<number, string>();
        products.forEach((p: any) => map.set(p.pk_product, p.name));
        setIngredientsMap(map);
      }
    } catch (e) { console.error(e); }
  };

  const handleChangeStatus = async (newStatus: number) => {
    setUpdating(true);
    setError('');
    try {
      await $api.patch(`/orders/${order.pk_order}`, { status: newStatus });
      setCurrentStatus(newStatus);
    } catch (err: any) {
      const msg = err.response?.data?.message || err.message || 'Ошибка изменения статуса';
      setError(msg);
    } finally {
      setUpdating(false);
    }
  };

  const loadRecipe = async (e: React.MouseEvent, item: GroupedItem) => {
    e.stopPropagation();
    const key = `${item.productId}_${item.sizeId || 'no_size'}_${item.toppings.join(',')}`;
    setSelectedGroupKey(key);
    setRecipeLoading(true);
    setRecipeError('');
    try {
      const response = await $api.get(`/products/${item.productId}/recipe`, { params: { size: item.sizeId } });
      setRecipeIngredients(response.data.recipe || []);
      if ((response.data.recipe || []).length === 0) setRecipeError('Рецепт не найден');
    } catch (err: any) {
      console.error('Ошибка загрузки рецепта:', err);
      setRecipeError(err.response?.data?.message || 'Ошибка загрузки рецепта');
      setRecipeIngredients([]);
    } finally {
      setRecipeLoading(false);
    }
  };

  const parseToppings = (fullName: string): { baseName: string; toppings: string[] } => {
    if (fullName.includes(' + ')) {
      const [base, ...rest] = fullName.split(' + ');
      const toppingsStr = rest.join(' + ');
      const toppingsList = toppingsStr.split(', ').map(t => t.trim()).filter(Boolean);
      return { baseName: base, toppings: toppingsList };
    }
    return { baseName: fullName, toppings: [] };
  };

  const groupedItems: GroupedItem[] = [];
  const map = new Map<string, GroupedItem>();

  order.carts?.forEach(cartItem => {
    const product = cartItem.fk_product_product;
    const productId = cartItem.fk_product;
    const sizeId = cartItem.fk_pizza_size;
    const sizeName = cartItem.fk_pizza_size_pizza_size ? `${cartItem.fk_pizza_size_pizza_size.size_name} (${cartItem.fk_pizza_size_pizza_size.size} см)` : undefined;
    const fullName = cartItem.product_name || product?.name || 'Продукт';
    const { baseName, toppings } = parseToppings(fullName);
    const key = `${productId}_${sizeId || 'no_size'}_${toppings.join(',')}`;
    
    const excluded = parseExcludedIngredients(cartItem.excluded_ingredients);
    
    if (map.has(key)) {
      const existing = map.get(key)!;
      existing.totalCount += cartItem.count;
      existing.totalPrice += Number(cartItem.item_price) * cartItem.count;
      existing.items.push(cartItem);
      existing.excludedIngredients = [...new Set([...existing.excludedIngredients, ...excluded])];
    } else {
      map.set(key, {
        productId,
        productName: fullName,
        baseName,
        toppings,
        sizeId: sizeId || null,
        sizeName,
        totalCount: cartItem.count,
        totalPrice: Number(cartItem.item_price) * cartItem.count,
        items: [cartItem],
        excludedIngredients: excluded
      });
    }
  });
  groupedItems.push(...map.values());

  return (
    <div className="order-detail">
      <div className="detail-header">
        <h1>ЗАКАЗ №{order.pk_order}</h1>
        <button className="back-btn" onClick={onBack}>← Вернуться к списку заказов</button>
      </div>
      <div className="detail-info">
        <p>Статус: <span style={{ fontWeight: 600, color: '#333' }}>{order.fk_order_status_order_status?.status_name || currentStatus}</span></p>
        <p>Способ получения: {order.fk_delivery_type === 1 ? 'Самовывоз' : 'Доставка'}</p>
        <p>Сумма: {order.total_price} ₽</p>
        {order.client_verification_code && (
          <p style={{ marginTop: '0.5rem', background: '#FFE3CF', padding: '0.5rem 1rem', borderRadius: '2rem', display: 'inline-block' }}>
            🔑 Код получения: <strong>{order.client_verification_code}</strong>
          </p>
        )}
      </div>
      <div className="detail-actions">
        {currentStatus === 2 && (
          <button className="gradient-button-status" onClick={() => handleChangeStatus(3)} disabled={updating}>
            {updating ? <Loader2 size={18} className="animate-spin" /> : 'Готовится'}
          </button>
        )}
        {currentStatus === 3 && (
          <button className="gradient-button-status" onClick={() => handleChangeStatus(7)} disabled={updating}>
            {updating ? <Loader2 size={18} className="animate-spin" /> : 'Готов'}
          </button>
        )}
        {error && <p className="error-message">{error}</p>}
      </div>
      <div className="order-items">
        {groupedItems.length > 0 ? (
          groupedItems.map((group, idx) => {
            const key = `${group.productId}_${group.sizeId || 'no_size'}_${group.toppings.join(',')}`;
            const excludedList = Array.isArray(group.excludedIngredients) ? group.excludedIngredients : [];
            return (
              <div key={idx} className="grouped-item">
                <div className="item-main">
                  <div className="item-number">{idx + 1}</div>
                  <div className="item-content">
                    <h3>{group.baseName}</h3>
                    {group.sizeName && <p>Размер: {group.sizeName}</p>}
                    <p>Количество: {group.totalCount} шт.</p>
                    <p>Цена: {group.totalPrice} ₽</p>
                  </div>
                  <button className="recipe-btn" onClick={(e) => loadRecipe(e, group)} title="Показать рецепт" type="button"><ChefHat size={18} /></button>
                </div>
                {excludedList.length > 0 && (
                  <div className="excluded-ingredients" style={{ fontSize: '0.85rem', color: '#EF4444', marginTop: '0.5rem', padding: '0.5rem', background: '#FEF2F2', borderRadius: '0.75rem' }}>
                    ⚠️ Исключено: {excludedList.map(id => ingredientsMap.get(id) || id).join(', ')}
                  </div>
                )}
                {selectedGroupKey === key && (
                  <div className={`recipe-popup ${selectedGroupKey === key ? 'show' : ''}`}>
                    {recipeLoading ? <Loader2 size={18} className="animate-spin" /> : (
                      <>
                        {recipeIngredients.length > 0 && (
                          <div className="recipe-ingredients-list">
                            <h4 style={{ marginBottom: '0.5rem', color: '#2F2F2F' }}>Состав:</h4>
                            <ul>{recipeIngredients.map((ing, i) => <li key={i}>{ing.ingredient?.name || ing.ingredient_name} — {ing.count} {ing.unit?.name || 'ед.'}</li>)}</ul>
                          </div>
                        )}
                        {group.toppings.length > 0 && (
                          <>
                            <hr style={{ margin: '1rem 0', borderColor: '#E5E7EB' }} />
                            <div className="toppings-list"><h4 style={{ marginBottom: '0.5rem', color: '#2F2F2F' }}>Добавки:</h4><ul>{group.toppings.map((t, i) => <li key={i}>{t}</li>)}</ul></div>
                          </>
                        )}
                        {recipeIngredients.length === 0 && group.toppings.length === 0 && <p>{recipeError || 'Нет данных о составе'}</p>}
                      </>
                    )}
                  </div>
                )}
              </div>
            );
          })
        ) : <p>Нет товаров в заказе</p>}
      </div>
    </div>
  );
};

export default OrderDetailCard;