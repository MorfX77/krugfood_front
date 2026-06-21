import { useState, useEffect } from 'react';
import { Header } from '../../components/Index/Header/Header';
import { Footer } from '../../components/Index/Footer/Footer';
import { CartModal } from '../../components/Index/Cart/CartModal';
import { useAuth } from '../../context/AuthContext';
import { useCart } from '../../context/CartContext';
import { Loader2, Package, ChevronRight, Calendar, Truck, Store, Clock, CheckCircle, XCircle, RefreshCw, Key } from 'lucide-react';
import $api from '../../api/clientAxios';
import type { Order, OrderItem, Product } from '../../types/models';

interface ExtendedOrder extends Omit<Order, 'items'> {
    pk_order: number;
    total_price: number;
    fk_delivery_type: number;
    fk_order_status: number;
    created_at: string;
    items?: ExtendedOrderItem[];
    delivery_type_name?: string;
    order_status_name?: string;
    bonuses_used: number;
    original_price: number;
    client_verification_code?: string;
}

interface ExtendedOrderItem extends OrderItem {
    product_id: number;
    product_name: string;
    count: number;
    price: number;
    size?: number | null;
    image?: string | null;
    excluded_ingredients?: number[];
}

const parseExcludedIngredients = (value: unknown): number[] => {
    if (!value) return [];
    if (Array.isArray(value)) return value;
    if (typeof value === 'string') {
        try {
            const parsed = JSON.parse(value);
            if (Array.isArray(parsed)) return parsed;
        } catch (e) { }
        const match = value.match(/\[(.*?)\]/);
        if (match) {
            const inner = match[1];
            const items = inner.split(',').map(s => parseInt(s.trim(), 10)).filter(n => !isNaN(n));
            return items;
        }
    }
    return [];
};

const OrderHistory = () => {
    const { user } = useAuth();
    const { addToCart, openCart } = useCart();
    const [orders, setOrders] = useState<ExtendedOrder[]>([]);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState<string | null>(null);
    const [expandedOrder, setExpandedOrder] = useState<number | null>(null);
    const [repeatingOrder, setRepeatingOrder] = useState<number | null>(null);
    const [toast, setToast] = useState<{ message: string; visible: boolean }>({ message: '', visible: false });
    const [ingredientsMap, setIngredientsMap] = useState<Map<number, string>>(new Map());

    const showToast = (message: string) => {
        setToast({ message, visible: true });
        setTimeout(() => setToast(prev => ({ ...prev, visible: false })), 3000);
    };

    useEffect(() => {
        loadOrders();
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

    const loadOrders = async () => {
        try {
            setLoading(true);
            const response = await $api.get('/orders');
            let ordersData = [];
            if (Array.isArray(response.data)) ordersData = response.data;
            else if (response.data.orders && Array.isArray(response.data.orders)) ordersData = response.data.orders;
            const formattedOrders = ordersData.map((order: any) => {
                let delivery_type_name = 'Самовывоз';
                if (order.fk_delivery_type === 2) delivery_type_name = 'Доставка';
                let order_status_name = 'В обработке';
                if (order.fk_order_status === 2) order_status_name = 'Принят';
                else if (order.fk_order_status === 3) order_status_name = 'Готовим';
                else if (order.fk_order_status === 4) order_status_name = 'Доставляем';
                else if (order.fk_order_status === 5) order_status_name = 'Готов';
                else if (order.fk_order_status === 6) order_status_name = 'Отменён';
                else if (order.fk_order_status === 7) order_status_name = 'Готов к выдаче';
                return {
                    pk_order: order.pk_order,
                    total_price: Number(order.total_price),
                    fk_delivery_type: order.fk_delivery_type,
                    fk_order_status: order.fk_order_status,
                    created_at: order.created_at,
                    client_verification_code: order.client_verification_code,
                    items: order.carts?.map((item: any) => ({
                        product_id: item.fk_product,
                        product_name: item.product_name || item.fk_product_product?.name || 'Товар',
                        count: item.count,
                        price: Number(item.item_price),
                        size: item.fk_pizza_size,
                        image: item.fk_product_product?.image,
                        excluded_ingredients: parseExcludedIngredients(item.excluded_ingredients)
                    })) || [],
                    delivery_type_name,
                    order_status_name,
                    bonuses_used: Number(order.bonuses_used) || 0,
                    original_price: order.original_price ? Number(order.original_price) : undefined
                };
            });
            setOrders(formattedOrders);
        } catch (error) {
            console.error('Ошибка загрузки заказов:', error);
            setError('Не удалось загрузить историю заказов');
        } finally {
            setLoading(false);
        }
    };

    const handleRepeatOrder = async (order: ExtendedOrder) => {
        if (!order.items || order.items.length === 0) return;
        setRepeatingOrder(order.pk_order);
        try {
            let addedCount = 0;
            for (const item of order.items) {
                const productResponse = await $api.get(`/products/${item.product_id}`);
                const productData = productResponse.data;
                const categoryName = productData.categoryName || (productData.name.includes('Пицца') ? 'Пиццы' : 'Другое');
                let finalPrice = item.price;
                if (categoryName === 'Пиццы' && item.size) {
                    try {
                        const priceResponse = await $api.get(`/pizza-prices/product/${item.product_id}`);
                        const prices = priceResponse.data.prices || [];
                        const priceForSize = prices.find((p: any) => p.fk_pizza_size === item.size);
                        if (priceForSize) finalPrice = Number(priceForSize.price_by_size);
                    } catch (error) { }
                }
                const productToAdd: Product = {
                    id: productData.pk_product || productData.id,
                    pk_product: productData.pk_product,
                    name: productData.name,
                    price: finalPrice,
                    description: productData.description || '',
                    on_sale: productData.on_sale || false,
                    image: productData.image,
                    categoryName: categoryName,
                    fk_category: productData.fk_category ?? null,
                    fk_pizza_size: item.size || null,
                    weight: productData.weight || null
                };
                for (let i = 0; i < item.count; i++) {
                    await addToCart(productToAdd, false);
                    addedCount++;
                    await new Promise(resolve => setTimeout(resolve, 50));
                }
            }
            showToast(`Заказ №${order.pk_order} повторен! ${addedCount} товаров добавлено в корзину`);
            openCart();
        } catch (error) {
            console.error('Ошибка при повторе заказа:', error);
            showToast('Не удалось повторить заказ');
        } finally {
            setRepeatingOrder(null);
        }
    };

    const formatDate = (dateString?: string) => {
        if (!dateString) return 'Дата неизвестна';
        const date = new Date(dateString);
        return date.toLocaleDateString('ru-RU', { day: 'numeric', month: 'long', year: 'numeric', hour: '2-digit', minute: '2-digit' });
    };

    const getStatusIcon = (status: number) => {
        switch (status) {
            case 1: return <Clock size={18} />;
            case 2: return <CheckCircle size={18} />;
            case 3: return <RefreshCw size={18} className="spin" />;
            case 4: return <Truck size={18} />;
            case 5: return <CheckCircle size={18} />;
            case 6: return <XCircle size={18} />;
            case 7: return <CheckCircle size={18} />;
            default: return <Clock size={18} />;
        }
    };

    const getStatusColor = (status: number) => {
        switch (status) {
            case 1: return '#FF6700';
            case 2: return '#10B981';
            case 3: return '#3B82F6';
            case 4: return '#8B5CF6';
            case 5: return '#10B981';
            case 6: return '#EF4444';
            case 7: return '#10B981';
            default: return '#6B7280';
        }
    };

    const getDeliveryIcon = (type: number) => type === 1 ? <Store size={18} /> : <Truck size={18} />;
    const toggleExpand = (orderId: number) => setExpandedOrder(expandedOrder === orderId ? null : orderId);
    const getSizeDisplay = (size?: number | null) => {
        if (!size) return '';
        const sizeMap: Record<number, string> = { 1: '25 см', 2: '30 см', 3: '35 см' };
        return ` (${sizeMap[size] || ''})`;
    };
    const getStatusText = (status: number): string => {
        switch (status) {
            case 1: return 'В обработке';
            case 2: return 'Принят';
            case 3: return 'Готовим';
            case 4: return 'Доставляем';
            case 5: return 'Готов';
            case 6: return 'Отменён';
            case 7: return 'Готов к выдаче';
            default: return 'Неизвестно';
        }
    };

    if (loading) {
        return (
            <div className="order-history-page">
                <Header />
                <div className="loading-container">
                    <Loader2 size={50} className="animate-spin" color="#FF6700" />
                    <p>Загрузка истории заказов...</p>
                </div>
                <Footer />
                <CartModal />
            </div>
        );
    }

    if (error) {
        return (
            <div className="order-history-page">
                <Header />
                <div className="error-container">
                    <p className="error-message">{error}</p>
                    <button className="retry-btn gradient-btn" onClick={loadOrders}>Попробовать снова</button>
                </div>
                <Footer />
                <CartModal />
            </div>
        );
    }

    return (
        <div className="order-history-page">
            <Header />
            {toast.visible && <div className="toast-notification">{toast.message}</div>}
            <main className="order-history-main">
                <div className="container">
                    <h1 className="order-history-title">История заказов</h1>
                    {orders.length === 0 ? (
                        <div className="empty-state">
                            <div className="empty-state-icon"><Package size={64} /></div>
                            <h3>У вас пока нет заказов</h3>
                            <p>Сделайте первый заказ в нашем меню!</p>
                            <button className="to-menu-btn gradient-btn" onClick={() => window.location.href = '/'}>Перейти в меню</button>
                        </div>
                    ) : (
                        <div className="orders-list">
                            {orders.map((order) => (
                                <div key={order.pk_order} className="order-card">
                                    <div className="order-card-header" onClick={() => toggleExpand(order.pk_order)}>
                                        <div className="order-main-info">
                                            <div className="order-number"><Package size={20} /><span>Заказ #{order.pk_order}</span></div>
                                            <div className="order-date"><Calendar size={16} /><span>{formatDate(order.created_at)}</span></div>
                                        </div>
                                        <div className="order-status-info">
                                            <div className="order-status" style={{ color: getStatusColor(order.fk_order_status) }}>
                                                {getStatusIcon(order.fk_order_status)}<span>{getStatusText(order.fk_order_status)}</span>
                                            </div>
                                            <div className="order-delivery">{getDeliveryIcon(order.fk_delivery_type)}<span>{order.delivery_type_name}</span></div>
                                            <div className="order-total-price">
                                                {order.bonuses_used > 0 ? (
                                                    <>
                                                        <span className="original-price">{order.original_price ?? order.total_price} ₽</span>
                                                        <span className="final-price">{order.total_price} ₽</span>
                                                    </>
                                                ) : <span className="final-price">{order.total_price} ₽</span>}
                                            </div>
                                            <ChevronRight size={20} className={`expand-icon ${expandedOrder === order.pk_order ? 'expanded' : ''}`} />
                                        </div>
                                    </div>
                                    {expandedOrder === order.pk_order && (
                                        <div className="order-details">
                                            {order.client_verification_code && (
                                                <div className="verification-code-block" style={{ background: 'linear-gradient(135deg, #FFE3CF 0%, #FFF5EB 100%)', padding: '1rem', borderRadius: '1rem', marginBottom: '1.5rem', border: '1px solid #FF6700', display: 'flex', alignItems: 'center', gap: '0.75rem'}}>
                                                    <Key size={24} color="#FF6700" />
                                                    <div>
                                                        <div style={{ fontSize: '1rem', color: '#6B7280' }}>Код для получения заказа:</div>
                                                        <div style={{ fontSize: '1.5rem', fontWeight: '800', color: '#FF6700', letterSpacing: '4px' }}>
                                                            {order.client_verification_code}
                                                        </div>
                                                    </div>
                                                </div>
                                            )}

                                            <div className="order-items">
                                                <h4>Состав заказа:</h4>
                                                {order.items?.map((item, idx) => {
                                                    const fullName = item.product_name || '';
                                                    let baseName = fullName;
                                                    let toppingsList: string[] = [];
                                                    if (fullName.includes(' + ')) {
                                                        const parts = fullName.split(' + ');
                                                        baseName = parts[0];
                                                        toppingsList = parts.slice(1).join(', ').split(', ').filter(Boolean);
                                                    }
                                                    const excluded = item.excluded_ingredients || [];
                                                    const safeExcluded = Array.isArray(excluded) ? excluded : [];
                                                    return (
                                                        <div key={idx} className="order-item">
                                                            <div className="order-item-image"><img src={item.image || 'https://via.placeholder.com/60'} alt={baseName} /></div>
                                                            <div className="order-item-info">
                                                                <div className="order-item-name">
                                                                    {baseName}
                                                                    {item.size && <span className="item-size">{getSizeDisplay(item.size)}</span>}
                                                                </div>
                                                                <div className="order-item-price">{item.price} ₽ × {item.count}</div>
                                                                {toppingsList.length > 0 && (
                                                                    <div style={{ fontSize: '0.85rem', color: '#FF6700', marginTop: '0.25rem' }}>
                                                                        Добавки: {toppingsList.join(', ')}
                                                                    </div>
                                                                )}
                                                                {safeExcluded.length > 0 && (
                                                                    <div className="excluded-info" style={{ fontSize: '0.8rem', color: '#EF4444' }}>
                                                                        Исключено: {safeExcluded.map(id => ingredientsMap.get(id) || id).join(', ')}
                                                                    </div>
                                                                )}
                                                            </div>
                                                            <div className="order-item-total">{item.price * item.count} ₽</div>
                                                        </div>
                                                    );
                                                })}
                                            </div>
                                            {order.bonuses_used > 0 && (
                                                <div className="order-bonuses-info">
                                                    <p><span>Списано бонусов:</span><span className="bonus-spent">{order.bonuses_used} ₽</span></p>
                                                    <p><span>Сумма без бонусов:</span><span>{order.original_price ?? order.total_price} ₽</span></p>
                                                </div>
                                            )}
                                            <div className="order-actions">
                                                <button className="repeat-order-btn" onClick={() => handleRepeatOrder(order)} disabled={repeatingOrder === order.pk_order}>
                                                    {repeatingOrder === order.pk_order ? <><Loader2 size={16} className="animate-spin" />Повторяем...</> : 'Повторить заказ'}
                                                </button>
                                            </div>
                                        </div>
                                    )}
                                </div>
                            ))}
                        </div>
                    )}
                </div>
            </main>
            <Footer />
            <CartModal />
        </div>
    );
};

export default OrderHistory;