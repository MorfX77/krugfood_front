import React, { useRef, useState, useEffect } from 'react';
import { useCart } from '../../../context/CartContext';
import { X, Minus, Plus, Trash2, Loader2, Coins } from 'lucide-react';
import $api from '../../../api/clientAxios';
import { parseExcludedIngredients } from '../../../utils/parsers';
import './CartModal.css';

export const CartModal = () => {
  const {
    isCartOpen,
    closeCart,
    cart,
    updateQuantity,
    removeFromCart,
    cartTotal,
    isLoading,
    loadCartFromAPI
  } = useCart();
  const [isCreatingOrder, setIsCreatingOrder] = useState(false);
  const [updatingItemId, setUpdatingItemId] = useState<number | null>(null);
  const [deliveryType, setDeliveryType] = useState('1');
  const [userBonuses, setUserBonuses] = useState(0);
  const [useBonuses, setUseBonuses] = useState(false);
  const [bonusesToUse, setBonusesToUse] = useState(0);
  const [isLoadingBonuses, setIsLoadingBonuses] = useState(false);
  const [paymentMethod, setPaymentMethod] = useState('1');
  const [comment, setComment] = useState('');
  const [ingredientsMap, setIngredientsMap] = useState<Map<number, string>>(new Map());
  const sidebarRef = useRef<HTMLDivElement>(null);
  const [toast, setToast] = useState<{ message: string; visible: boolean }>({ message: '', visible: false });
  const [siteSettings, setSiteSettings] = useState<{ delivery_fee: number; min_order_amount: number; opening_time: string; closing_time: string } | null>(null);

  const showToast = (message: string) => {
    setToast({ message, visible: true });
    setTimeout(() => {
      setToast(prev => ({ ...prev, visible: false }));
    }, 3000);
  };

  useEffect(() => {
    if (isCartOpen) {
      loadUserBonuses();
      loadIngredients();
      loadSiteSettings();
    }
  }, [isCartOpen]);

  const loadSiteSettings = async () => {
    try {
      const response = await $api.get('/site-settings');
      setSiteSettings({
        delivery_fee: Number(response.data.delivery_fee) ?? 200,
        min_order_amount: response.data.min_order_amount ?? 500,
        opening_time: response.data.opening_time ?? '10:00',
        closing_time: response.data.closing_time ?? '22:00',
      });
    } catch (e) {
      console.error('Ошибка загрузки настроек', e);
      setSiteSettings({
        delivery_fee: 200,
        min_order_amount: 500,
        opening_time: '10:00',
        closing_time: '22:00'
      });
    }
  };

  const checkRestaurantOpen = (): boolean => {
    if (!siteSettings?.opening_time || !siteSettings?.closing_time) return true;
    const now = new Date();
    const currentMinutes = now.getHours() * 60 + now.getMinutes();
    const [openHour, openMin] = siteSettings.opening_time.split(':').map(Number);
    const [closeHour, closeMin] = siteSettings.closing_time.split(':').map(Number);
    const openMinutes = openHour * 60 + openMin;
    let closeMinutes = closeHour * 60 + closeMin;
    if (closeMinutes < openMinutes) closeMinutes += 24 * 60;
    let currentAdjusted = currentMinutes;
    if (currentAdjusted < openMinutes) currentAdjusted += 24 * 60;
    return currentAdjusted >= openMinutes && currentAdjusted <= closeMinutes;
  };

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

  const loadUserBonuses = async () => {
    setIsLoadingBonuses(true);
    try {
      const response = await $api.get('/profile');
      setUserBonuses(response.data.user.user_bonus || 0);
    } catch (error) {
      console.error('Ошибка загрузки бонусов:', error);
    } finally {
      setIsLoadingBonuses(false);
    }
  };

  const handleOverlayClick = (e: React.MouseEvent<HTMLDivElement>) => {
    if (sidebarRef.current && !sidebarRef.current.contains(e.target as Node)) closeCart();
  };

  const handleIncreaseQuantity = async (cartItemId: number, currentQuantity: number) => {
    setUpdatingItemId(cartItemId);
    try {
      await updateQuantity(cartItemId, currentQuantity + 1);
    } finally {
      setUpdatingItemId(null);
    }
  };

  const handleDecreaseQuantity = async (cartItemId: number, currentQuantity: number) => {
    if (currentQuantity <= 1) {
      await removeFromCart(cartItemId);
      return;
    }
    setUpdatingItemId(cartItemId);
    try {
      await updateQuantity(cartItemId, currentQuantity - 1);
    } finally {
      setUpdatingItemId(null);
    }
  };

  const handleCreateOrder = async () => {
    if (cart.length === 0) return;
    if (!checkRestaurantOpen()) {
      showToast(`Пиццерия сейчас закрыта. Время работы: ${siteSettings?.opening_time} – ${siteSettings?.closing_time}`);
      return;
    }
    setIsCreatingOrder(true);
    try {
      const actualBonuses = useBonuses ? Math.min(bonusesToUse, maxBonusesToUse) : 0;
      const response = await $api.post('/orders', {
        fk_delivery_type: Number(deliveryType),
        use_bonuses: actualBonuses,
        comment: comment
      });
      const orderData = response.data;
      let message = `Заказ успешно оформлен! Номер заказа: ${orderData.order_id}`;
      if (orderData.bonuses_used > 0) message += `\nСписано бонусов: ${orderData.bonuses_used}`;
      if (orderData.bonus_earned > 0) message += `\nНачислено бонусов: ${orderData.bonus_earned}`;
      showToast(message);
      await loadCartFromAPI();
      await loadUserBonuses();
      setComment('');
      closeCart();
    } catch (error: any) {
      const errorMessage = error.response?.data?.message || 'Ошибка при оформлении заказа';
      showToast(errorMessage);
    } finally {
      setIsCreatingOrder(false);
    }
  };

  const deliveryCost = (() => {
    if (deliveryType !== '2') return 0;
    if (!siteSettings) return 200;
    if (cartTotal >= siteSettings.min_order_amount) return 0;
    return Math.round(siteSettings.delivery_fee);
  })();
  const totalWithDelivery = cartTotal + deliveryCost;
  const MAX_BONUS_PERCENT = 0.3;
  const maxBonusesToUse = Math.min(userBonuses, Math.floor(totalWithDelivery * MAX_BONUS_PERCENT));
  const handleBonusesToggle = () => {
    if (!useBonuses) setBonusesToUse(maxBonusesToUse);
    setUseBonuses(!useBonuses);
  };
  const totalAfterBonuses = useBonuses ? Math.max(0, totalWithDelivery - bonusesToUse) : totalWithDelivery;
  const getProductSizeDisplay = (item: any) => {
    if (item.product.categoryName === 'Пиццы' && item.product.fk_pizza_size) {
      const sizeMap: Record<number, string> = { 1: '25 см', 2: '30 см', 3: '35 см' };
      return ` (${sizeMap[item.product.fk_pizza_size] || ''})`;
    }
    return '';
  };
  return (
    <>
      <div className={`cart-overlay ${isCartOpen ? 'open' : ''}`} onClick={handleOverlayClick}></div>
      <div className={`cart-sidebar ${isCartOpen ? 'open' : ''}`} ref={sidebarRef}>
        <div className="cart-header">
          <h2>Корзина</h2>
          <button className="close-btn" onClick={closeCart} disabled={isCreatingOrder}>
            <X size={24} />
          </button>
        </div>
        {toast.visible && (
          <div className="toast-notification">
            {toast.message}
          </div>
        )}
        <div className="cart-items">
          {isLoading ? (
            <div className="loader-container">
              <Loader2 size={32} className="animate-spin" color="#FF8811" />
            </div>
          ) : cart.length === 0 ? (
            <div className="empty-cart">
              <div className="empty-cart-icon">🛒</div>
              <h3 className="empty-cart-title">Корзина пуста</h3>
              <p className="empty-cart-text">Добавьте товары из меню</p>
            </div>
          ) : (
            cart.map((item) => {
              const fullName = item.product_name || item.product.name;
              let baseName = fullName;
              let toppingsList: string[] = [];
              if (fullName.includes(' + ')) {
                const parts = fullName.split(' + ');
                baseName = parts[0];
                toppingsList = parts.slice(1).join(', ').split(', ').filter(Boolean);
              }
              const excluded = parseExcludedIngredients(item.excluded_ingredients);
              return (
                <div key={item.cartItemId} className="cart-item">
                  <img src={item.product.image || 'https://via.placeholder.com/80'} alt={baseName} className="cart-item-image" />
                  <div className="cart-item-details">
                    <div className="cart-item-title">{baseName}{getProductSizeDisplay(item)}</div>
                    {toppingsList.length > 0 && (
                      <div className="toppings-list" style={{ color: '#10b981', fontSize: '0.9rem' }}>Добавки: {toppingsList.join(', ')}</div>
                    )}
                    {excluded.length > 0 && (
                      <div className="excluded-list" style={{ color: 'red', fontSize: '0.9rem' }}>
                        Исключено: {excluded.map(id => ingredientsMap.get(id) || id).join(', ')}
                      </div>
                    )}
                    <div className="cart-item-price">{item.product.price} ₽</div>
                    <div className="cart-item-controls">
                      <button className="qty-btn" onClick={() => handleDecreaseQuantity(item.cartItemId!, item.quantity)} disabled={updatingItemId === item.cartItemId || isCreatingOrder}>
                        {updatingItemId === item.cartItemId ? <Loader2 size={14} className="animate-spin" /> : <Minus size={14} />}
                      </button>
                      <span className="quantity-display">{item.quantity}</span>
                      <button className="qty-btn" onClick={() => handleIncreaseQuantity(item.cartItemId!, item.quantity)} disabled={updatingItemId === item.cartItemId || isCreatingOrder}>
                        {updatingItemId === item.cartItemId ? <Loader2 size={14} className="animate-spin" /> : <Plus size={14} />}
                      </button>
                      <button className="qty-btn delete-btn" onClick={() => item.cartItemId && removeFromCart(item.cartItemId)} disabled={updatingItemId === item.cartItemId || isCreatingOrder}>
                        <Trash2 size={14} />
                      </button>
                    </div>
                    <div className="item-total">Итого: {item.product.price * item.quantity} ₽</div>
                  </div>
                </div>
              );
            })
          )}
        </div>
        {cart.length > 0 && !isLoading && (
          <div className="cart-footer">
            <div className="bonus-card">
              <div className="bonus-header">
                <div className="bonus-label">
                  <Coins size={20} color="#FF8811" />
                  <span>Ваши бонусы:</span>
                </div>
                {isLoadingBonuses ? <Loader2 size={16} className="animate-spin" /> : <span className="bonus-count" style={{ color: '#ff8811', fontWeight: '700' }}>{userBonuses} ₽</span>}
              </div>
              {userBonuses > 0 && (
                <label className={`bonus-checkbox-label ${useBonuses ? 'active' : 'inactive'}`}>
                  <input type="checkbox" checked={useBonuses} onChange={handleBonusesToggle} disabled={isCreatingOrder} className={`bonus-checkbox ${useBonuses ? 'active' : 'inactive'}`} />
                  <div className="bonus-info">
                    <div className={`bonus-title ${useBonuses ? 'active' : ''}`}>Использовать бонусы (до 30% от суммы)</div>
                    <div className="bonus-max-hint">Максимум можно списать: {maxBonusesToUse} ₽</div>
                    {useBonuses && (
                      <div className="bonus-controls">
                        <input type="range" min="0" max={maxBonusesToUse} value={bonusesToUse} onChange={(e) => setBonusesToUse(Number(e.target.value))} className="bonus-slider" disabled={isCreatingOrder} />
                        <input type="number" value={bonusesToUse} onChange={(e) => { let value = Number(e.target.value); if (isNaN(value)) value = 0; value = Math.min(value, maxBonusesToUse); setBonusesToUse(value); }} className="bonus-input" disabled={isCreatingOrder} />
                        <span className="bonus-currency">₽</span>
                      </div>
                    )}
                  </div>
                </label>
              )}
            </div>
            <div className="delivery-payment-row">
              <div className="delivery-section">
                <label className="delivery-title">Способ получения:</label>
                <div className="options-group">
                  <label className={`option-card ${deliveryType === '1' ? 'selected' : 'unselected'}`}>
                    <input type="radio" value="1" checked={deliveryType === '1'} onChange={(e) => setDeliveryType(e.target.value)} className={`radio-custom ${deliveryType === '1' ? 'selected' : 'unselected'}`} disabled={isCreatingOrder} name="delivery_type" />
                    <div>
                      <div className="option-text">Самовывоз</div>
                    </div>
                  </label>
                  <label className={`option-card ${deliveryType === '2' ? 'selected' : 'unselected'}`}>
                    <input type="radio" value="2" checked={deliveryType === '2'} onChange={(e) => setDeliveryType(e.target.value)} className={`radio-custom ${deliveryType === '2' ? 'selected' : 'unselected'}`} disabled={isCreatingOrder} name="delivery_type" />
                    <div>
                      <div className="option-text">Доставка</div>
                      <div className="option-subtext">
                        {deliveryCost > 0 ? `+ ${deliveryCost} ₽` : (cartTotal >= (siteSettings?.min_order_amount || 500) ? 'Бесплатно' : `+ ${siteSettings?.delivery_fee || 200} ₽`)}
                      </div>
                    </div>
                  </label>
                </div>
              </div>
              <div className="payment-section">
                <label className="delivery-title">Способ оплаты:</label>
                <div className="options-group">
                  <label className={`option-card ${paymentMethod === '1' ? 'selected' : 'unselected'}`}>
                    <input type="radio" value="1" checked={paymentMethod === '1'} onChange={(e) => setPaymentMethod(e.target.value)} className={`radio-custom ${paymentMethod === '1' ? 'selected' : 'unselected'}`} name="payment_method" />
                    <div className="option-text">Наличными</div>
                  </label>
                  <label className={`option-card ${paymentMethod === '2' ? 'selected' : 'unselected'}`}>
                    <input type="radio" value="2" checked={paymentMethod === '2'} onChange={(e) => setPaymentMethod(e.target.value)} className={`radio-custom ${paymentMethod === '2' ? 'selected' : 'unselected'}`} name="payment_method" />
                    <div className="option-text">Картой</div>
                  </label>
                </div>
              </div>
            </div>
            <div className="comment-section">
              <label className="comment-label">Комментарий к заказу</label>
              <textarea value={comment} onChange={e => setComment(e.target.value)} placeholder="Укажите пожелания, время доставки, домофон..." rows={3} className="comment-textarea" disabled={isCreatingOrder} />
            </div>
            <div className="cart-totals">
              <div className="totals-row">
                <span>Товары:</span>
                <span>{cartTotal} ₽</span>
              </div>
              {deliveryType === '2' && deliveryCost > 0 && (
                <div className="totals-row">
                  <span style={{ color: '#ff8811' }}>Доставка:</span>
                  <span style={{ color: '#ff8811' }}>{deliveryCost} ₽</span>
                </div>
              )}
              {deliveryType === '2' && deliveryCost === 0 && cartTotal >= (siteSettings?.min_order_amount || 500) && (
                <div className="totals-row delivery-free">
                  <span style={{ color: '#ff8811' }}>Доставка:</span>
                  <span style={{ color: '#ff8811' }}>Бесплатно</span>
                </div>
              )}
              {useBonuses && bonusesToUse > 0 && (
                <div className="totals-row delivery-free">
                  <span style={{ color: '#10b981' }}>Списано бонусов:</span>
                  <span style={{ color: '#10b981' }}>- {bonusesToUse} ₽</span>
                </div>
              )}
              <div className="cart-total">
                <span>Итого:</span>
                <span className="cart-total-amount">{totalAfterBonuses} ₽</span>
              </div>
            </div>
            <button className="checkout-btn" onClick={handleCreateOrder} disabled={isCreatingOrder || isLoading || cart.length === 0}>
              {isCreatingOrder ? <><Loader2 size={20} className="animate-spin" />Оформление...</> : 'Оформить заказ'}
            </button>
            <div className="terms-text">Нажимая кнопку, вы соглашаетесь с условиями заказа</div>
          </div>
        )}
      </div>
    </>
  );
};