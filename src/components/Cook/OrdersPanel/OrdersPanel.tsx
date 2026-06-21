import { useState, useEffect } from 'react';
import $api from '../../../api/clientAxios';
import { Loader2 } from 'lucide-react';
import OrderDetailCard from '../OrderDetail/OrderDetailCard';
import type { Order } from '../../../types/models';

const STATUS_COLORS: Record<number, string> = {
  1: '#9CA3AF',
  2: '#3B82F6',
  3: '#F97316',
  4: '#EAB308',
  5: '#22C55E',
  6: '#EF4444',
};

const OrdersPanel: React.FC = () => {
  const [orders, setOrders] = useState<Order[]>([]);
  const [selectedOrder, setSelectedOrder] = useState<Order | null>(null);
  const [loading, setLoading] = useState(true);

  const fetchOrders = async () => {
    try {
      const response = await $api.get('/orders');
      const allOrders: Order[] = response.data.orders;
      const activeOrders = allOrders.filter(
        (order) => order.fk_order_status === 2 || order.fk_order_status === 3
      );
      setOrders(activeOrders);
    } catch (err) {
      console.error('Ошибка загрузки заказов', err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchOrders();
    const interval = setInterval(fetchOrders, 10000);
    return () => clearInterval(interval);
  }, []);

  const handleSelectOrder = (order: Order) => {
    setSelectedOrder(order);
  };

  const handleBackToList = () => {
    setSelectedOrder(null);
    fetchOrders();
  };

  if (loading) {
    return (
      <div className="cook-loading">
        <Loader2 size={32} className="animate-spin" />
        <p>Загрузка заказов...</p>
      </div>
    );
  }

  if (selectedOrder) {
    return <OrderDetailCard order={selectedOrder} onBack={handleBackToList} />;
  }

  return (
    <div className="orders-panel">
      <h1>Заказы</h1>
      {orders.length === 0 ? (
        <p className="empty">Нет активных заказов</p>
      ) : (
        <div className="orders-grid">
          {orders.map((order) => (
            <article key={order.pk_order} className="order-card">
              <div className="order-card-header">
                <div
                  className="order-status-indicator"
                  style={{ backgroundColor: STATUS_COLORS[order.fk_order_status] }}
                />
                <h2>ЗАКАЗ №{order.pk_order}</h2>
              </div>
              <div className="order-card-items">
                {order.carts && order.carts.length > 0 ? (
                  order.carts.map((item, idx) => (
                    <p key={idx}>
                      {idx + 1}) {item.fk_product_product?.name || 'Продукт'}
                      {item.fk_pizza_size_pizza_size
                        ? ` (${item.fk_pizza_size_pizza_size.size_name}, ${item.fk_pizza_size_pizza_size.size} см)`
                        : item.fk_pizza_size
                        ? ` (${item.fk_pizza_size} см)`
                        : ''}
                    </p>
                  ))
                ) : (
                  <p>Нет позиций</p>
                )}
              </div>
              <button
                className="gradient-button"
                onClick={() => handleSelectOrder(order)}
              >
                Подробнее
              </button>
            </article>
          ))}
        </div>
      )}
    </div>
  );
};

export default OrdersPanel;