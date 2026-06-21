import React, { useState, useEffect } from 'react';

import type { Order, OrderStatus, Product, User } from '../../types';
import { ordersApi, productsApi, usersApi } from '../../api';
import { api } from '../../api/axios';
import { useFeedback } from '../../components/shared/feedback/FeedbackProvider';

import './Stats.css';

interface TopProduct {
  name: string;
  count: number;
  revenue: number;
}

// ─── SVG Icons ───────────────────────────────────────────────

const IconStats = () => (
  <svg width="28" height="28" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
    <line x1="18" y1="20" x2="18" y2="10" />
    <line x1="12" y1="20" x2="12" y2="4" />
    <line x1="6" y1="20" x2="6" y2="14" />
  </svg>
);

const IconMoney = () => (
  <svg width="56" height="56" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round">
    <path d="M6 11h8a4 4 0 0 0 0-8H9v18" />
    <path d="M6 15h8" />
  </svg>
);

const IconReceipt = () => (
  <svg width="56" height="56" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round">
    <path d="M4 2v20l3-2 3 2 3-2 3 2 3-2 3 2V2L19 4 16 2 13 4 10 2 7 4Z" />
    <line x1="8" y1="10" x2="16" y2="10" />
    <line x1="8" y1="14" x2="13" y2="14" />
  </svg>
);

const IconCheckCircle = () => (
  <svg width="56" height="56" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round">
    <path d="M22 11.08V12a10 10 0 1 1-5.93-9.14" />
    <polyline points="22 4 12 14.01 9 11.01" />
  </svg>
);

const IconGift = () => (
  <svg width="56" height="56" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round">
    <polyline points="20 12 20 22 4 22 4 12" />
    <rect x="2" y="7" width="20" height="5" />
    <line x1="12" y1="22" x2="12" y2="7" />
    <path d="M12 7H7.5a2.5 2.5 0 0 1 0-5C11 2 12 7 12 7z" />
    <path d="M12 7h4.5a2.5 2.5 0 0 0 0-5C13 2 12 7 12 7z" />
  </svg>
);

const IconTrendUp = () => (
  <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
    <polyline points="23 6 13.5 15.5 8.5 10.5 1 18" />
    <polyline points="17 6 23 6 23 12" />
  </svg>
);

const IconPieChart = () => (
  <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
    <path d="M21.21 15.89A10 10 0 1 1 8 2.83" />
    <path d="M22 12A10 10 0 0 0 12 2v10z" />
  </svg>
);

const IconTopBadge = () => (
  <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
    <circle cx="12" cy="8" r="7" />
    <polyline points="8.21 13.89 7 23 12 20 17 23 15.79 13.88" />
  </svg>
);

const IconClock = () => (
  <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
    <circle cx="12" cy="12" r="10" />
    <polyline points="12 6 12 12 16 14" />
  </svg>
);

const IconShoppingBag = () => (
  <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
    <path d="M6 2L3 6v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2V6l-3-4z" />
    <line x1="3" y1="6" x2="21" y2="6" />
    <path d="M16 10a4 4 0 0 1-8 0" />
  </svg>
);

const IconPackage = () => (
  <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
    <line x1="16.5" y1="9.4" x2="7.5" y2="4.21" />
    <path d="M21 16V8a2 2 0 0 0-1-1.73l-7-4a2 2 0 0 0-2 0l-7 4A2 2 0 0 0 3 8v8a2 2 0 0 0 1 1.73l7 4a2 2 0 0 0 2 0l7-4A2 2 0 0 0 21 16z" />
    <polyline points="3.27 6.96 12 12.01 20.73 6.96" />
    <line x1="12" y1="22.08" x2="12" y2="12" />
  </svg>
);

const IconUsers = () => (
  <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
    <path d="M17 21v-2a4 4 0 0 0-4-4H5a4 4 0 0 0-4 4v2" />
    <circle cx="9" cy="7" r="4" />
    <path d="M23 21v-2a4 4 0 0 0-3-3.87" />
    <path d="M16 3.13a4 4 0 0 1 0 7.75" />
  </svg>
);

const IconUserPlus = () => (
  <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
    <path d="M16 21v-2a4 4 0 0 0-4-4H5a4 4 0 0 0-4 4v2" />
    <circle cx="8.5" cy="7" r="4" />
    <line x1="20" y1="8" x2="20" y2="14" />
    <line x1="23" y1="11" x2="17" y2="11" />
  </svg>
);

const IconStar = () => (
  <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
    <polygon points="12 2 15.09 8.26 22 9.27 17 14.14 18.18 21.02 12 17.77 5.82 21.02 7 14.14 2 9.27 8.91 8.26 12 2" />
  </svg>
);

const IconActivity = () => (
  <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
    <polyline points="22 12 18 12 15 21 9 3 6 12 2 12" />
  </svg>
);

const IconDownload = () => (
  <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
    <path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4" />
    <polyline points="7 10 12 15 17 10" />
    <line x1="12" y1="15" x2="12" y2="3" />
  </svg>
);

export const StatsPage: React.FC = () => {
  const { toast } = useFeedback();

  const [orders, setOrders] = useState<Order[]>([]);
  const [statuses, setStatuses] = useState<OrderStatus[]>([]);
  const [products, setProducts] = useState<Product[]>([]);
  const [users, setUsers] = useState<User[]>([]);
  const [loading, setLoading] = useState(true);
  const [period, setPeriod] = useState<'week' | 'month' | 'all'>('week');

  const [exportStart, setExportStart] = useState('');
  const [exportEnd, setExportEnd] = useState('');

  useEffect(() => {
    Promise.all([
      ordersApi.getAll().catch(() => []),
      ordersApi.getStatuses().catch(() => []),
      productsApi.getAll().catch(() => []),
      usersApi.getAll().catch(() => []),
    ]).then(([o, s, p, u]) => {
      setOrders(Array.isArray(o) ? o : []);
      setStatuses(Array.isArray(s) ? s : []);
      setProducts(Array.isArray(p) ? p : []);
      setUsers(Array.isArray(u) ? u : []);
      setLoading(false);
    });
  }, []);

  const handleExport = async () => {
    if (!exportStart || !exportEnd) {
      toast.warning('Пожалуйста, выберите период дат для выгрузки');
      return;
    }

    try {
      const response = await api.get('/stats/export', {
        params: { startDate: exportStart, endDate: exportEnd },
        responseType: 'blob',
      });

      const url = window.URL.createObjectURL(new Blob([response.data]));
      const link = document.createElement('a');

      link.href = url;
      link.setAttribute('download', `stats_${exportStart}_${exportEnd}.xlsx`);
      document.body.appendChild(link);
      link.click();
      link.remove();

      window.URL.revokeObjectURL(url);

      toast.success('Файл Excel успешно выгружен');
    } catch (err: any) {
      console.error('Export error:', err);
      toast.error(
        err.response?.data?.message ||
          'Ошибка при выгрузке файла. Проверьте права доступа.'
      );
    }
  };

  if (loading) {
    return (
      <div className="st-loading">
        <div className="st-loading__spinner" />
        <p>Загрузка статистики...</p>
      </div>
    );
  }

  const now = new Date();

  const filteredOrders = orders.filter((o) => {
    if (period === 'all') return true;

    const orderDate = new Date(o.created_at);
    const diffDays = (now.getTime() - orderDate.getTime()) / (1000 * 60 * 60 * 24);

    if (period === 'week') return diffDays <= 7;
    if (period === 'month') return diffDays <= 30;
    return true;
  });

  const totalRevenue = filteredOrders.reduce((s, o) => s + Number(o.total_price), 0);
  const totalBonuses = filteredOrders.reduce((s, o) => s + (o.bonuses_used || 0), 0);
  const avgOrder = filteredOrders.length ? Math.round(totalRevenue / filteredOrders.length) : 0;
  const maxOrder = filteredOrders.length
    ? Math.max(...filteredOrders.map((o) => Number(o.total_price)))
    : 0;

  const completedOrders = filteredOrders.filter((o) => o.fk_order_status === 4).length;
  const conversionRate = filteredOrders.length
    ? Math.round((completedOrders / filteredOrders.length) * 100)
    : 0;

  const byStatus = statuses.map((s) => ({
    id: s.pk_order_status,
    name: s.status_name,
    count: filteredOrders.filter((o) => o.fk_order_status === s.pk_order_status).length,
    color: getStatusColor(s.pk_order_status),
  }));

  const byDay: Record<string, number> = {};
  const ordersByDay: Record<string, number> = {};

  filteredOrders.forEach((o) => {
    const day = new Date(o.created_at).toLocaleDateString('ru-RU', {
      day: '2-digit',
      month: '2-digit',
    });
    byDay[day] = (byDay[day] || 0) + Number(o.total_price);
    ordersByDay[day] = (ordersByDay[day] || 0) + 1;
  });

  const dayEntries = Object.entries(byDay).slice(-7);
  const maxDayRev = Math.max(...dayEntries.map(([, v]) => v), 1);

  const productStats: Record<string, { count: number; revenue: number }> = {};

  filteredOrders.forEach((o: any) => {
    if (o.items && Array.isArray(o.items)) {
      o.items.forEach((item: any) => {
        const name = item.product?.name || 'Удаленный товар';
        const count = item.count || 1;
        const price = item.item_price ?? item.product?.price ?? 0;

        if (!productStats[name]) {
          productStats[name] = { count: 0, revenue: 0 };
        }

        productStats[name].count += count;
        productStats[name].revenue += count * price;
      });
    }
  });

  const topProducts: TopProduct[] = Object.entries(productStats)
    .map(([name, stats]) => ({
      name,
      count: stats.count,
      revenue: stats.revenue,
    }))
    .sort((a, b) => b.count - a.count)
    .slice(0, 5);

  const byHour: Record<number, number> = {};
  filteredOrders.forEach((o) => {
    const hour = new Date(o.created_at).getHours();
    byHour[hour] = (byHour[hour] || 0) + 1;
  });

  const peakHour = Object.entries(byHour).sort(([, a], [, b]) => b - a)[0];

  const activeProducts = products.filter((p) => p.on_sale === 1).length;
  const totalUserBonuses = users.reduce((s, u) => s + (u.user_bonus || 0), 0);

  const newUsersThisWeek = users.filter((u) => {
    const created = new Date((u as any).created_at || 0);
    return (now.getTime() - created.getTime()) / (1000 * 60 * 60 * 24) <= 7;
  }).length;

  function getStatusColor(id: number): string {
    const colors: Record<number, string> = {
      1: '#F59E0B',
      2: '#3B82F6',
      3: '#8B5CF6',
      4: '#10B981',
      5: '#EF4444',
    };
    return colors[id] || '#6B7280';
  }

  function formatMoney(val: number): string {
    if (val >= 1_000_000) return `${(val / 1_000_000).toFixed(1).replace('.0', '')}М ₽`;
    if (val >= 1_000) return `${(val / 1_000).toFixed(1).replace('.0', '')}К ₽`;
    return `${val.toLocaleString()} ₽`;
  }

  return (
    <div className="st-page">
      <div className="st-header">
        <div>
          <h1>
            <span style={{ display: 'inline-flex', color: '#6366f1' }}>
              <IconStats />
            </span>
            Статистика
          </h1>
          <p className="st-header__subtitle">
            Аналитика заказов, продуктов и пользователей
          </p>
        </div>

        <div style={{ display: 'flex', gap: '20px', alignItems: 'center', flexWrap: 'wrap' }}>
          <div className="st-export-bar">
            <input
              type="date"
              className="st-date-input"
              value={exportStart}
              onChange={(e) => setExportStart(e.target.value)}
            />
            <span className="st-export-sep">→</span>
            <input
              type="date"
              className="st-date-input"
              value={exportEnd}
              onChange={(e) => setExportEnd(e.target.value)}
            />
            <button className="st-export-btn" onClick={handleExport}>
              <IconDownload /> Excel
            </button>
          </div>

          <div className="st-period-toggle">
            <button
              className={`st-period-btn ${period === 'week' ? 'st-period-btn--active' : ''}`}
              onClick={() => setPeriod('week')}
            >
              Неделя
            </button>
            <button
              className={`st-period-btn ${period === 'month' ? 'st-period-btn--active' : ''}`}
              onClick={() => setPeriod('month')}
            >
              Месяц
            </button>
            <button
              className={`st-period-btn ${period === 'all' ? 'st-period-btn--active' : ''}`}
              onClick={() => setPeriod('all')}
            >
              Всё время
            </button>
          </div>
        </div>
      </div>

      <div className="st-main-cards">
        <div className="st-metric st-metric--blue">
          <span className="st-metric__accent" />
          <span className="st-metric__watermark"><IconMoney /></span>
          <span className="st-metric__label">Общая выручка</span>
          <span className="st-metric__value">{formatMoney(totalRevenue)}</span>
          <span className="st-metric__badge">{filteredOrders.length} заказов</span>
        </div>

        <div className="st-metric st-metric--green">
          <span className="st-metric__accent" />
          <span className="st-metric__watermark"><IconReceipt /></span>
          <span className="st-metric__label">Средний чек</span>
          <span className="st-metric__value">{avgOrder.toLocaleString()} ₽</span>
          <span className="st-metric__badge">Макс: {maxOrder.toLocaleString()} ₽</span>
        </div>

        <div className="st-metric st-metric--purple">
          <span className="st-metric__accent" />
          <span className="st-metric__watermark"><IconCheckCircle /></span>
          <span className="st-metric__label">Выполнено</span>
          <span className="st-metric__value">{conversionRate}%</span>
          <span className="st-metric__badge">{completedOrders} из {filteredOrders.length}</span>
        </div>

        <div className="st-metric st-metric--orange">
          <span className="st-metric__accent" />
          <span className="st-metric__watermark"><IconGift /></span>
          <span className="st-metric__label">Бонусов списано</span>
          <span className="st-metric__value">{totalBonuses.toLocaleString()}</span>
          <span className="st-metric__badge">≈ {Math.round(totalBonuses * 0.1).toLocaleString()} ₽</span>
        </div>
      </div>

      <div className="st-charts-grid">
        <div className="st-chart">
          <div className="st-chart__header">
            <h3 className="st-chart__title"><IconTrendUp /> Выручка по дням</h3>
            <span className="st-chart__total">{totalRevenue.toLocaleString()} ₽</span>
          </div>
          <div className="st-chart__body">
            <div className="ch-bar-chart">
              {dayEntries.map(([day, rev], i) => (
                <div className="ch-bar-col" key={i}>
                  <div className="ch-bar-val">{(rev / 1000).toFixed(0)}K</div>
                  <div className="ch-bar-track">
                    <div
                      className="ch-bar-fill"
                      style={{ height: `${(rev / maxDayRev) * 100}%` }}
                    />
                  </div>
                  <div className="ch-bar-day">{day}</div>
                  <div className="ch-bar-count">{ordersByDay[day]} зак.</div>
                </div>
              ))}
            </div>
          </div>
        </div>

        <div className="st-chart">
          <div className="st-chart__header">
            <h3 className="st-chart__title"><IconPieChart /> Заказы по статусам</h3>
            <span className="st-chart__total">{filteredOrders.length} всего</span>
          </div>
          <div className="st-chart__body">
            <div className="ch-donut-wrap">
              <div className="ch-donut">
                <svg viewBox="0 0 100 100">
                  {byStatus.reduce(
                    (acc, status, i) => {
                      const percentage = (status.count / filteredOrders.length) * 100 || 0;
                      const prevPercentage = acc.offset;
                      acc.offset += percentage;

                      acc.elements.push(
                        <circle
                          key={i}
                          cx="50"
                          cy="50"
                          r="40"
                          fill="none"
                          stroke={status.color}
                          strokeWidth="12"
                          strokeDasharray={`${percentage * 2.51} ${251 - percentage * 2.51}`}
                          strokeDashoffset={-prevPercentage * 2.51 + 62.75}
                          className="ch-donut__seg"
                        />
                      );

                      return acc;
                    },
                    { offset: 0, elements: [] as React.ReactNode[] }
                  ).elements}
                </svg>
                <div className="ch-donut__center">
                  <span className="ch-donut__num">{filteredOrders.length}</span>
                  <span className="ch-donut__lbl">заказов</span>
                </div>
              </div>

              <div className="ch-donut-legend">
                {byStatus.map((status, i) => (
                  <div className="ch-donut-legend__item" key={i}>
                    <span className="ch-donut-legend__dot" style={{ background: status.color }} />
                    <span className="ch-donut-legend__name">{status.name}</span>
                    <span className="ch-donut-legend__val">{status.count}</span>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </div>
      </div>

      <div className="st-charts-grid">
        <div className="st-chart">
          <div className="st-chart__header">
            <h3 className="st-chart__title"><IconTopBadge /> Топ продуктов</h3>
            <span className="st-chart__subtitle">По количеству заказов</span>
          </div>
          <div className="st-chart__body">
            <div className="ch-products-list">
              {topProducts.length === 0 ? (
                <div style={{ textAlign: 'center', padding: '20px', color: '#6b7280' }}>
                  Нет данных о заказанных товарах
                </div>
              ) : (
                topProducts.map((product, i) => (
                  <div className="ch-product-row" key={i}>
                    <div className="ch-product-rank">#{i + 1}</div>
                    <div className="ch-product-info">
                      <span className="ch-product-name">{product.name}</span>
                      <span className="ch-product-stats">
                        {product.count} шт. · {product.revenue.toLocaleString()} ₽
                      </span>
                    </div>
                    <div className="ch-product-bar-wrap">
                      <div
                        className="ch-product-bar"
                        style={{
                          width: `${(product.count / Math.max(topProducts[0]?.count || 1, 1)) * 100}%`,
                        }}
                      />
                    </div>
                  </div>
                ))
              )}
            </div>
          </div>
        </div>

        <div className="st-chart">
          <div className="st-chart__header">
            <h3 className="st-chart__title"><IconClock /> Пиковые часы</h3>
            <span className="st-chart__subtitle">
              Пик: {peakHour ? `${peakHour[0]}:00` : '—'}
            </span>
          </div>
          <div className="st-chart__body">
            <div className="ch-hours-chart">
              {[10, 11, 12, 13, 14, 15, 16, 17, 18, 19, 20, 21, 22].map((hour) => {
                const count = byHour[hour] || 0;
                const maxHourCount = Math.max(...Object.values(byHour), 1);
                const isPeak = peakHour && parseInt(peakHour[0]) === hour;

                return (
                  <div className={`ch-hour-col ${isPeak ? 'ch-hour-col--peak' : ''}`} key={hour}>
                    <div
                      className="ch-hour-fill"
                      style={{ height: `${(count / maxHourCount) * 100}%` }}
                    />
                    <span className="ch-hour-label">{hour}</span>
                  </div>
                );
              })}
            </div>
          </div>
        </div>
      </div>

      <div className="st-secondary-cards">
        <div className="st-mini">
          <span className="st-mini__icon"><IconShoppingBag /></span>
          <div className="st-mini__info">
            <span className="st-mini__value">{activeProducts}</span>
            <span className="st-mini__label">На продаже</span>
          </div>
        </div>
        <div className="st-mini">
          <span className="st-mini__icon"><IconPackage /></span>
          <div className="st-mini__info">
            <span className="st-mini__value">{products.length}</span>
            <span className="st-mini__label">Всего товаров</span>
          </div>
        </div>
        <div className="st-mini">
          <span className="st-mini__icon"><IconUsers /></span>
          <div className="st-mini__info">
            <span className="st-mini__value">{users.length}</span>
            <span className="st-mini__label">Пользователей</span>
          </div>
        </div>
        <div className="st-mini">
          <span className="st-mini__icon"><IconUserPlus /></span>
          <div className="st-mini__info">
            <span className="st-mini__value">+{newUsersThisWeek}</span>
            <span className="st-mini__label">За неделю</span>
          </div>
        </div>
        <div className="st-mini">
          <span className="st-mini__icon"><IconStar /></span>
          <div className="st-mini__info">
            <span className="st-mini__value">{totalUserBonuses.toLocaleString()}</span>
            <span className="st-mini__label">Бонусов на счетах</span>
          </div>
        </div>
        <div className="st-mini">
          <span className="st-mini__icon"><IconActivity /></span>
          <div className="st-mini__info">
            <span className="st-mini__value">{Math.round(totalRevenue / 7).toLocaleString()} ₽</span>
            <span className="st-mini__label">Ср. в день</span>
          </div>
        </div>
      </div>
    </div>
  );
};