import React, { useState, useEffect } from 'react';
import type { Product, User, Order, OrderStatus } from '../../types';
import { productsApi, usersApi, ordersApi } from '../../api';
import { Link } from 'react-router-dom';
import './HomePage.css';

// ─── SVG Icons ───────────────────────────────────────────────
const IconStats = () => (
  <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
    <line x1="18" y1="20" x2="18" y2="10" /><line x1="12" y1="20" x2="12" y2="4" /><line x1="6" y1="20" x2="6" y2="14" />
  </svg>
);
const IconPackage = () => (
  <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
    <line x1="16.5" y1="9.4" x2="7.5" y2="4.21" /><path d="M21 16V8a2 2 0 0 0-1-1.73l-7-4a2 2 0 0 0-2 0l-7 4A2 2 0 0 0 3 8v8a2 2 0 0 0 1 1.73l7 4a2 2 0 0 0 2 0l7-4A2 2 0 0 0 21 16z" /><polyline points="3.27 6.96 12 12.01 20.73 6.96" /><line x1="12" y1="22.08" x2="12" y2="12" />
  </svg>
);
const IconReceipt = () => (
  <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
    <path d="M4 2v20l3-2 3 2 3-2 3 2 3-2 3 2V2L19 4 16 2 13 4 10 2 7 4Z" /><line x1="8" y1="10" x2="16" y2="10" /><line x1="8" y1="14" x2="13" y2="14" />
  </svg>
);
const IconActivity = () => (
  <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
    <polyline points="22 12 18 12 15 21 9 3 6 12 2 12" />
  </svg>
);
const IconAlert = () => (
  <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
    <circle cx="12" cy="12" r="10" />
    <line x1="12" y1="8" x2="12" y2="12" />
    <line x1="12" y1="16" x2="12.01" y2="16" />
  </svg>
);
const IconChef = () => (
  <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
    <path d="M6 13.87A4 4 0 0 1 7.41 6a5.11 5.11 0 0 1 1.05-1.54 5 5 0 0 1 7.08 0A5.11 5.11 0 0 1 16.59 6 4 4 0 0 1 18 13.87V21H6Z" /><line x1="6" y1="17" x2="18" y2="17" />
  </svg>
);
const IconPlus = () => (
  <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round"><line x1="12" y1="5" x2="12" y2="19" /><line x1="5" y1="12" x2="19" y2="12" /></svg>
);

// ─── Component ───────────────────────────────────────────────
export const HomePage: React.FC = () => {
  const [products, setProducts] = useState<Product[]>([]);
  const [users, setUsers] = useState<User[]>([]);
  const [orders, setOrders] = useState<Order[]>([]);
  const [statuses, setStatuses] = useState<OrderStatus[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    Promise.all([
      productsApi.getAll().catch(() => []),
      usersApi.getAll().catch(() => []),
      ordersApi.getAll().catch(() => []),
      ordersApi.getStatuses().catch(() => []),
    ]).then(([p, u, o, s]) => {
      setProducts(Array.isArray(p) ? p : []);
      setUsers(Array.isArray(u) ? u : []);
      setOrders(Array.isArray(o) ? o : []);
      setStatuses(Array.isArray(s) ? s : []);
      setLoading(false);
    });
  }, []);

  if (loading) {
    return <div className="hm-loading">Загружаем панель управления...</div>;
  }

  // === Вычисления ===
  const now = new Date();
  const todayStr = now.toDateString();

  const ordersToday = orders.filter(o => new Date(o.created_at).toDateString() === todayStr);
  const revenueToday = ordersToday.reduce((sum, o) => sum + Number(o.total_price || 0), 0);

  const newOrdersToday = ordersToday.filter(o => o.fk_order_status === 1).length;
  const inKitchen = orders.filter(o => [2, 3].includes(o.fk_order_status)).length;
  const readyForCourier = orders.filter(o => o.fk_order_status === 4).length;

  const recentOrders = [...orders]
    .sort((a, b) => new Date(b.created_at).getTime() - new Date(a.created_at).getTime())
    .slice(0, 6);

  // Топ товаров сегодня
  const productStats: Record<string, number> = {};
  ordersToday.forEach((o: any) => {
    if (o.items && Array.isArray(o.items)) {
      o.items.forEach((item: any) => {
        const name = item.product?.name || 'Товар';
        productStats[name] = (productStats[name] || 0) + (item.count || 1);
      });
    }
  });
  const topProducts = Object.entries(productStats)
    .sort(([, a], [, b]) => b - a)
    .slice(0, 5);

  // === ВНИМАНИЕ ===
  const attentionItems = [
    newOrdersToday > 0 && {
      title: "Новые заказы",
      desc: "Ждут распределения между поварами и курьерами",
      count: newOrdersToday,
      urgent: true,
      icon: <IconAlert />,
      link: "/admin/orders"
    },
    inKitchen >= 12 && {
      title: "Много заказов в работе",
      desc: "Проверь кухню — возможно нужна помощь",
      count: inKitchen,
      urgent: false,
      icon: <IconChef />,
      link: "/admin/orders"
    },
    orders.length > 0 && {
      title: "Активных заказов",
      desc: "Сейчас обрабатывается в системе",
      count: orders.filter(o => ![5].includes(o.fk_order_status)).length,
      urgent: false,
      icon: <IconReceipt />,
      link: "/admin/orders"
    }
  ].filter(Boolean) as any[];

  const getStatusName = (id: number) => {
    return statuses.find(s => s.pk_order_status === id)?.status_name || '—';
  };

  const statusColor = (id: number) => {
    const map: Record<number, string> = {
      1: 'hm-badge-yellow', 2: 'hm-badge-blue', 3: 'hm-badge-blue',
      4: 'hm-badge-green', 5: 'hm-badge-gray'
    };
    return map[id] || 'hm-badge-gray';
  };

  const greeting = () => {
    const hour = now.getHours();
    if (hour < 12) return "Доброе утро";
    if (hour < 18) return "Добрый день";
    return "Добрый вечер";
  };

  const formattedDate = now.toLocaleDateString('ru-RU', {
    weekday: 'long', day: 'numeric', month: 'long'
  });

  return (
    <div className="hm-page">

      {/* WELCOME — более профессиональный и вписывающийся текст */}
      <div className="hm-welcome">
        <div>
          <h1>{greeting()}, Администратор!</h1>
          <p className="hm-welcome__subtitle">
            Актуальное состояние заведения
          </p>
          <div className="hm-welcome__date">
            {formattedDate} • {now.toLocaleTimeString('ru-RU', { hour: '2-digit', minute: '2-digit' })}
          </div>
        </div>
        <div className="hm-system-status">
          <span className="hm-status-dot" /> Система онлайн
        </div>
      </div>

      {/* СЕЙЧАС В РАБОТЕ */}
      <div className="hm-live-strip">
        <div className="hm-live-item">
          <div className="hm-live-label">Новых сегодня</div>
          <div className="hm-live-value">{newOrdersToday}</div>
          <div className="hm-live-sub">заказов за день</div>
        </div>
        <div className="hm-live-item">
          <div className="hm-live-label">В приготовлении</div>
          <div className="hm-live-value">{inKitchen}</div>
          <div className="hm-live-sub">на кухне прямо сейчас</div>
        </div>
        <div className="hm-live-item">
          <div className="hm-live-label">Готовы к выдаче</div>
          <div className="hm-live-value">{readyForCourier}</div>
          <div className="hm-live-sub">ожидают курьера</div>
        </div>
        <div className="hm-live-item">
          <div className="hm-live-label">Выручка сегодня</div>
          <div className="hm-live-value">{revenueToday.toLocaleString()} ₽</div>
          <div className="hm-live-sub">{ordersToday.length} заказов</div>
        </div>
      </div>

      {/* ЧТО ТРЕБУЕТ ВНИМАНИЯ — изменили на более профессиональное */}
      {attentionItems.length > 0 && (
        <div className="hm-attention">
          <div className="hm-section-title">
            <IconAlert /> Что требует внимания
          </div>
          <div className="hm-attention-grid">
            {attentionItems.map((item, idx) => (
              <Link to={item.link} key={idx} className={`hm-alert ${item.urgent ? 'hm-alert--urgent' : ''}`}>
                <div className="hm-alert-icon">{item.icon}</div>
                <div className="hm-alert-content">
                  <div className="hm-alert-title">{item.title}</div>
                  <div className="hm-alert-desc">{item.desc}</div>
                  <div className="hm-alert-count">{item.count}</div>
                </div>
              </Link>
            ))}
          </div>
        </div>
      )}

      {/* БЫСТРЫЕ ДЕЙСТВИЯ */}
      <div className="hm-quick-actions">
        <div className="hm-section-title">Быстрые действия</div>
        <div className="hm-actions-grid">
          <Link to="/admin/orders" className="hm-action-card">
            <div className="hm-action-icon"><IconReceipt /></div>
            <div>
              <div className="hm-action-label">Заказы</div>
              <div className="hm-action-desc">Просмотр, статусы и детали заказов</div>
            </div>
          </Link>

          <Link to="/admin/products" className="hm-action-card">
            <div className="hm-action-icon"><IconPackage /></div>
            <div>
              <div className="hm-action-label">Добавить товар</div>
              <div className="hm-action-desc">В меню и обновить склад</div>
            </div>
          </Link>

          <Link to="/admin/shifts" className="hm-action-card">
            <div className="hm-action-icon"><IconChef /></div>
            <div>
              <div className="hm-action-label">Смены и персонал</div>
              <div className="hm-action-desc">Повара и курьеры сегодня</div>
            </div>
          </Link>

          <Link to="/admin/stats" className="hm-action-card">
            <div className="hm-action-icon"><IconStats /></div>
            <div>
              <div className="hm-action-label">Полная статистика</div>
              <div className="hm-action-desc">Аналитика и отчёты</div>
            </div>
          </Link>
        </div>
      </div>

      {/* НИЗ: ДВЕ КОЛОНКИ */}
      <div className="hm-bottom-grid">
        {/* Последние заказы */}
        <div className="hm-table-card">
          <div className="hm-table-header">
            <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
              <IconActivity /> Последние заказы
            </div>
            <Link to="/admin/orders" style={{ fontSize: 13, color: 'var(--accent)', fontWeight: 600 }}>Все заказы →</Link>
          </div>
          <table className="hm-table">
            <thead>
              <tr>
                <th>№</th>
                <th>Сумма</th>
                <th>Статус</th>
                <th>Время</th>
              </tr>
            </thead>
            <tbody>
              {recentOrders.length === 0 ? (
                <tr><td colSpan={4} style={{ textAlign: 'center', padding: 32, color: 'var(--text-secondary)' }}>Пока заказов нет</td></tr>
              ) : (
                recentOrders.map((o) => (
                  <tr key={o.pk_order}>
                    <td><strong>#{o.pk_order}</strong></td>
                    <td>{Number(o.total_price || 0).toLocaleString()} ₽</td>
                    <td>
                      <span className={`hm-badge ${statusColor(o.fk_order_status)}`}>
                        {getStatusName(o.fk_order_status)}
                      </span>
                    </td>
                    <td style={{ color: 'var(--text-secondary)', fontSize: 13, fontWeight: 500 }}>
                      {new Date(o.created_at).toLocaleTimeString('ru-RU', { hour: '2-digit', minute: '2-digit' })}
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>

        {/* Топ товаров сегодня */}
        <div className="hm-side-panel">
          <div className="hm-side-title">Популярно сегодня</div>
          {topProducts.length === 0 ? (
            <div style={{ color: 'var(--text-secondary)', fontSize: 13.5, padding: '24px 0', lineHeight: 1.4 }}>
              Пока недостаточно данных по продажам за сегодня
            </div>
          ) : (
            topProducts.map(([name, count], i) => (
              <div key={i} className="hm-top-product">
                <span className="hm-top-product-name">{name}</span>
                <span className="hm-top-product-stats">{count} шт.</span>
              </div>
            ))
          )}
          <div style={{ marginTop: 'auto', paddingTop: 14, borderTop: '1px solid var(--border-light)' }}>
            <Link to="/admin/stats" style={{ fontSize: 13.5, color: 'var(--accent)', fontWeight: 600 }}>
              Подробная аналитика →
            </Link>
          </div>
        </div>
      </div>

    </div>
  );
};
