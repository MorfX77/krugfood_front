import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import type { OrderFull, OrderStatus, Workshift, User } from '../../types';
import { courierApi } from '../../api/courier.api';
import './CourierPage.css';
import { CourierMap } from '../../components/CourierMap/CourierMap';

/* ═══════════════════════════════════════════
   Типы
   ═══════════════════════════════════════════ */
type MainTab = 'orders' | 'profile';
type View = 'list' | 'detail';
type Tab = 'available' | 'delivering' | 'done';

/* ═══════════════════════════════════════════
   Константы
   ═══════════════════════════════════════════ */
const STATUS_COLORS: Record<string, string> = {
  'В обработке': '#9CA3AF',
  'Принят': '#F59E0B',
  'Готовим': '#3B82F6',
  'Готов': '#8B5CF6',
  'Доставляем': '#F97316',
  'Доставлен': '#10B981',
};

const getStatusColor = (name?: string): string => {
  if (!name) return '#6B7280';
  return STATUS_COLORS[name] || '#6B7280';
};

const formatDate = (d: string) =>
  new Date(d).toLocaleDateString('ru-RU', {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
  });

const formatTime = (d: string) =>
  new Date(d).toLocaleTimeString('ru-RU', {
    hour: '2-digit',
    minute: '2-digit',
  });

const getOrderAddress = (order: OrderFull | null): string => {
  return order?.user?.address?.trim() || 'Адрес не указан';
};

const getOrderPhone = (order: OrderFull | null): string => {
  return order?.user?.number?.trim() || '';
};

/* ═══════════════════════════════════════════
   Компонент
   ═══════════════════════════════════════════ */
export const CourierPage: React.FC = () => {
  const [mainTab, setMainTab] = useState<MainTab>('orders');
  const [view, setView] = useState<View>('list');
  const [activeTab, setActiveTab] = useState<Tab>('available');

  const [availableOrders, setAvailableOrders] = useState<OrderFull[]>([]);
  const [myOrders, setMyOrders] = useState<OrderFull[]>([]);
  const [statuses, setStatuses] = useState<OrderStatus[]>([]);
  const [activeShift, setActiveShift] = useState<Workshift | null>(null);

  const [selectedOrder, setSelectedOrder] = useState<OrderFull | null>(null);
  const [loading, setLoading] = useState(true);
  const [updating, setUpdating] = useState(false);

  const [notification, setNotification] = useState<{ title: string; text: string } | null>(null);
  const [error, setError] = useState<string | null>(null);

  const [verifyCode, setVerifyCode] = useState('');

  const mapObj = useRef<any>(null);
  const [etaMinutes, setEtaMinutes] = useState<number | null>(null);

  const currentUser: User | null = useMemo(() => {
    try {
      const raw = localStorage.getItem('user');
      return raw ? JSON.parse(raw) : null;
    } catch {
      return null;
    }
  }, []);

  const courierId = useMemo(() => {
    if (!currentUser) return null;
    return (currentUser as any).pk_user || (currentUser as any).id || null;
  }, [currentUser]);

  const showNotification = useCallback((title: string, text: string) => {
    setNotification({ title, text });
    window.setTimeout(() => setNotification(null), 3500);
  }, []);

  const fetchData = useCallback(async () => {
    if (!courierId) return;

    setLoading(true);
    setError(null);

    try {
      const [available, mine, statusData] = await Promise.all([
        courierApi.getAvailableOrders(),
        courierApi.getMyActiveOrders(courierId),
        courierApi.getOrderStatuses(),
      ]);

      setAvailableOrders(available);
      setMyOrders(mine);
      setStatuses(statusData);
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Ошибка загрузки';
      setError(msg);
      console.error('fetchData error:', err);
    } finally {
      setLoading(false);
    }

    try {
      const shifts = await courierApi.getMyShifts();
      setActiveShift(shifts.length > 0 ? shifts[0] : null);
    } catch {
      setActiveShift(null);
    }
  }, [courierId]);

  useEffect(() => {
    fetchData();
    const id = window.setInterval(fetchData, 15_000);
    return () => window.clearInterval(id);
  }, [fetchData]);

  const newOrders = useMemo(
    () =>
      [...availableOrders]
        .filter((o) => o.fk_order_status === 3 || o.fk_order_status === 7)
        .sort((a, b) => new Date(b.created_at).getTime() - new Date(a.created_at).getTime()),
    [availableOrders]
  );

  const newOrdersFallback = useMemo(() => {
    if (newOrders.length > 0) return newOrders;

    return myOrders
      .filter((o) => o.fk_order_status === 3)
      .sort((a, b) => new Date(b.created_at).getTime() - new Date(a.created_at).getTime());
  }, [newOrders, myOrders]);

  const deliveringOrders = useMemo(
    () =>
      myOrders
        .filter((o) => o.fk_order_status === 4)
        .sort((a, b) => new Date(b.created_at).getTime() - new Date(a.created_at).getTime()),
    [myOrders]
  );

  const doneOrders = useMemo(
    () =>
      myOrders
        .filter((o) => o.fk_order_status === 5)
        .sort((a, b) => new Date(b.created_at).getTime() - new Date(a.created_at).getTime()),
    [myOrders]
  );

  const displayOrders: OrderFull[] =
    activeTab === 'available'
      ? newOrdersFallback
      : activeTab === 'delivering'
      ? deliveringOrders
      : doneOrders;

  const handleTakeOrder = async (orderId: number) => {
    setUpdating(true);
    try {
      await courierApi.takeOrder(orderId);
      await fetchData();
      showNotification('Успешно', `Заказ #${orderId} взят в работу`);
      setView('list');
      setActiveTab('delivering');
    } catch {
      setError('Ошибка. Возможно заказ уже забрали.');
    } finally {
      setUpdating(false);
    }
  };

  const handleFinishOrder = async (orderId: number) => {
    if (!verifyCode) {
      setError('Пожалуйста, введите код подтверждения от клиента');
      return;
    }

    setUpdating(true);
    try {
      await courierApi.verifyCode(orderId, verifyCode);
      await fetchData();
      showNotification('Доставлено', `Заказ #${orderId} успешно доставлен`);
      setView('list');
      setActiveTab('done');
      setVerifyCode('');
    } catch (err: any) {
      setError(err.response?.data?.message || 'Ошибка при подтверждении заказа');
    } finally {
      setUpdating(false);
    }
  };

  const handleLogout = () => {
    localStorage.removeItem('user');
    localStorage.removeItem('token');
    window.location.reload();
  };

  const openOrder = (order: OrderFull) => {
    setSelectedOrder(order);
    setView('detail');
  };

  const goBack = () => {
    setView('list');
    setSelectedOrder(null);
    setEtaMinutes(null);

    if (mapObj.current) {
      mapObj.current.destroy();
      mapObj.current = null;
    }
  };

  const timelineSteps = useMemo(() => {
    const wanted = new Set(['Готов', 'Доставляем', 'Доставлен']);
    return [...statuses]
      .filter((s) => wanted.has(s.status_name))
      .sort((a, b) => Number(a.pk_order_status) - Number(b.pk_order_status));
  }, [statuses]);

  if (loading) {
    return (
      <div className="cp">
        <div className="cp__loading">
          <div className="cp__spinner" />
          <p className="cp__text">Загрузка заказов…</p>
        </div>
      </div>
    );
  }

  return (
    <div className="cp">
      {notification && (
        <div className="cp-toast" role="status" aria-live="polite">
          <div className="cp-toast__icon">✓</div>
          <div className="cp-toast__content">
            <strong className="cp-toast__title">{notification.title}</strong>
            <span className="cp-toast__text">{notification.text}</span>
          </div>
        </div>
      )}

      {error && (
        <div className="cp-toast cp-toast--error" role="alert">
          <div className="cp-toast__icon">✕</div>
          <div className="cp-toast__content">
            <strong className="cp-toast__title">Ошибка</strong>
            <span className="cp-toast__text">{error}</span>
          </div>
          <button className="cp-toast__close" onClick={() => setError(null)} aria-label="Закрыть">
            ✕
          </button>
        </div>
      )}

      {mainTab === 'profile' && view === 'list' && (
        <div className="cp-profile">
          <header className="cp-header">
            <h1 className="cp-header__title">Профиль</h1>
          </header>

          <div className="cp-profile__card">
            <div className="cp-avatar cp-avatar--lg">
              {(currentUser?.firstname?.charAt(0) || '').toUpperCase()}
              {(currentUser?.lastname?.charAt(0) || '').toUpperCase()}
            </div>

            <h2 className="cp-profile__name">
              {currentUser?.firstname} {currentUser?.lastname}
            </h2>
            <p className="cp-profile__role">Курьер доставки</p>

            <div className="cp-info-group">
              <div className="cp-info-row">
                <span className="cp-info-row__label">Телефон</span>
                <span className="cp-info-row__value">{(currentUser as any)?.number || 'Не указан'}</span>
              </div>
              <div className="cp-info-row">
                <span className="cp-info-row__label">Статус смены</span>
                <span
                  className="cp-info-row__value"
                  style={{ color: activeShift ? 'var(--cp-success)' : 'var(--cp-danger)' }}
                >
                  {activeShift ? 'На смене' : 'Смена закрыта'}
                </span>
              </div>
            </div>

            <button className="cp-btn cp-btn--danger" onClick={handleLogout}>
              Выйти из аккаунта
            </button>
          </div>
        </div>
      )}

      {mainTab === 'orders' && view === 'list' && (
        <>
          <header className="cp-header">
            <div className="cp-header__row">
              <div>
                <h1 className="cp-header__title">Заказы</h1>
                <p className="cp-header__subtitle">
                  {currentUser ? `${currentUser.firstname} ${currentUser.lastname}` : 'Доставщик'}
                </p>
              </div>

              <div className="cp-header__actions">
                {activeShift && (
                  <div className="cp-badge cp-badge--success">
                    <span className="cp-badge__dot" />
                    На смене
                  </div>
                )}

                <button
                  className="cp-icon-btn"
                  onClick={fetchData}
                  disabled={loading}
                  aria-label="Обновить"
                >
                  ↻
                </button>
              </div>
            </div>

            <div className="cp-tabs">
              <button
                className={`cp-tab ${activeTab === 'available' ? 'cp-tab--active' : ''}`}
                onClick={() => setActiveTab('available')}
              >
                Новые
                <span className="cp-tab__count">{newOrdersFallback.length}</span>
              </button>

              <button
                className={`cp-tab ${activeTab === 'delivering' ? 'cp-tab--active' : ''}`}
                onClick={() => setActiveTab('delivering')}
              >
                В пути
                <span className="cp-tab__count">{deliveringOrders.length}</span>
              </button>

              <button
                className={`cp-tab ${activeTab === 'done' ? 'cp-tab--active' : ''}`}
                onClick={() => setActiveTab('done')}
              >
                Выполнены
                <span className="cp-tab__count">{doneOrders.length}</span>
              </button>
            </div>
          </header>

          <div className="cp-orders">
            {displayOrders.length === 0 ? (
              <div className="cp-empty">
                <span className="cp-empty__icon">
                  {activeTab === 'available' ? '📭' : activeTab === 'delivering' ? '🚚' : '✅'}
                </span>
                <p className="cp-empty__title">
                  {activeTab === 'available' && 'Нет новых заказов'}
                  {activeTab === 'delivering' && 'Нет заказов в пути'}
                  {activeTab === 'done' && 'Нет завершённых заказов'}
                </p>
                <p className="cp-empty__subtitle">
                  {activeTab === 'available' && 'Новые заказы появятся автоматически'}
                  {activeTab === 'delivering' && 'Возьмите заказ из вкладки «Новые»'}
                  {activeTab === 'done' && 'Выполненные заказы появятся здесь'}
                </p>
              </div>
            ) : (
              displayOrders.map((order) => {
                const statusColor = getStatusColor(order.orderStatus?.status_name);

                return (
                  <div
                    key={order.pk_order}
                    className="cp-card"
                    onClick={() => openOrder(order)}
                  >
                    <div className="cp-card__header">
                      <span className="cp-card__id">#{order.pk_order}</span>
                      <span
                        className="cp-status"
                        style={{
                          backgroundColor: `${statusColor}15`,
                          color: statusColor,
                          borderColor: `${statusColor}30`,
                        }}
                      >
                        {order.orderStatus?.status_name || '—'}
                      </span>
                    </div>

                    <div className="cp-card__body">
                      <div className="cp-card__row">
                        <span className="cp-card__icon">📍</span>
                        <span className="cp-card__text">{getOrderAddress(order)}</span>
                      </div>

                      <div className="cp-card__row">
                        <span className="cp-card__icon">🕐</span>
                        <span className="cp-card__text">
                          {formatDate(order.created_at)}, {formatTime(order.created_at)}
                        </span>
                      </div>
                    </div>

                    <div className="cp-card__footer">
                      <span className="cp-card__price">{order.total_price} ₽</span>
                      <span className="cp-card__meta">{order.items?.length ?? 0} поз.</span>
                    </div>
                  </div>
                );
              })
            )}
          </div>
        </>
      )}

      {view === 'detail' && selectedOrder && (
        <div className="cp-detail">
          <header className="cp-detail__header">
            <button className="cp-back-btn" onClick={goBack} aria-label="Назад">
              ←
            </button>

            <h2 className="cp-detail__title">
              {selectedOrder.fk_order_status === 4
                ? 'Навигатор доставки'
                : `Заказ #${selectedOrder.pk_order}`}
            </h2>

            <span
              className="cp-status"
              style={{
                backgroundColor: `${getStatusColor(selectedOrder.orderStatus?.status_name)}15`,
                color: getStatusColor(selectedOrder.orderStatus?.status_name),
                borderColor: `${getStatusColor(selectedOrder.orderStatus?.status_name)}30`,
              }}
            >
              {selectedOrder.orderStatus?.status_name || '—'}
            </span>
          </header>

          {selectedOrder.fk_order_status === 4 ? (
            <div className="cp-delivery">
              <div className="cp-map">
                <CourierMap
                  address={getOrderAddress(selectedOrder)}
                  onEtaChange={setEtaMinutes}
                />
              </div>

              <div className="cp-sheet cp-sheet--updated">
                <div className="cp-sheet__header">
                  <div className="cp-sheet__order-info">
                    <h3 className="cp-sheet__order-title">Заказ #{selectedOrder.pk_order}</h3>
                    <span className="cp-sheet__order-price">{selectedOrder.total_price} ₽</span>
                  </div>

                  <div className="cp-sheet__order-meta">
                    <span className="cp-sheet__order-items">
                      {selectedOrder.items?.length ?? 0} позиций
                    </span>
                    <span className="cp-sheet__order-time">
                      {formatTime(selectedOrder.created_at)}
                    </span>
                  </div>
                </div>

                <div className="cp-eta cp-eta--updated">
                  <div className="cp-eta__content">
                    <span className="cp-eta__label">Прибытие через</span>
                    <h2 className="cp-eta__time">
                      {etaMinutes !== null ? `${etaMinutes} мин` : '15–20 мин'}
                    </h2>
                  </div>
                </div>

                <div className="cp-delivery__courier cp-delivery__courier--updated">
                  <div className="cp-avatar cp-avatar--sm">
                    {(currentUser?.firstname?.charAt(0) || '').toUpperCase()}
                    {(currentUser?.lastname?.charAt(0) || '').toUpperCase()}
                  </div>

                  <div className="cp-delivery__courier-info">
                    <strong className="cp-delivery__courier-name">
                      {currentUser?.firstname} {currentUser?.lastname}
                    </strong>
                    <span className="cp-delivery__courier-role">Ваш курьер</span>
                  </div>

                  <div className="cp-delivery__courier-contact">
                    <a
                      href={`tel:${(currentUser as any)?.number || ''}`}
                      className="cp-delivery__courier-phone"
                    >
                      📞 Позвонить
                    </a>
                  </div>
                </div>

                <div className="cp-route cp-route--updated">
                  <div className="cp-route__points">
                    <div className="cp-route__point cp-route__point--start">
                      <div className="cp-route__point-icon">🏢</div>
                      <div className="cp-route__point-info">
                        <span className="cp-route__point-title">Ресторан</span>
                        <span className="cp-route__point-subtitle">Точка выдачи</span>
                      </div>
                    </div>

                    <div className="cp-route__line-container">
                      <div className="cp-route__line" />
                      <div className="cp-route__distance">
                        {etaMinutes !== null && <span>{Math.round(etaMinutes * 0.8)} км</span>}
                      </div>
                    </div>

                    <div className="cp-route__point cp-route__point--end">
                      <div className="cp-route__point-icon">🏠</div>
                      <div className="cp-route__point-info">
                        <span className="cp-route__point-title">Адрес клиента</span>
                        <span className="cp-route__point-subtitle">
                          {getOrderAddress(selectedOrder)}
                        </span>
                      </div>
                    </div>
                  </div>
                </div>

                <div className="cp-sheet__section">
                  <h3 className="cp-section-title">Состав заказа</h3>
                  <div className="cp-order-items">
                    {selectedOrder.items?.map((item) => (
                      <div key={item.pk_cart} className="cp-order-item">
                        <div className="cp-order-item__info">
                          <span className="cp-order-item__name">
                            {item.product?.name || 'Товар'}
                            {(item as any).pizzaSize?.size_name && (
                              <span className="cp-order-item__size">
                                , {(item as any).pizzaSize.size_name}
                              </span>
                            )}
                          </span>
                          <span className="cp-order-item__qty">×{item.count}</span>
                        </div>
                        <span className="cp-order-item__price">
                          {(item.item_price ?? item.product?.price ?? 0) * item.count} ₽
                        </span>
                      </div>
                    ))}
                  </div>
                </div>

                {selectedOrder.delivery_comment && (
                  <div className="cp-sheet__comment">
                    <h3 className="cp-section-title">Комментарий к доставке</h3>
                    <p className="cp-comment-text">💬 {selectedOrder.delivery_comment}</p>
                  </div>
                )}

                <div className="cp-verification-block">
                  <label className="cp-verification-label">Код подтверждения клиента</label>
                  <div className="cp-verification-input-group">
                    <input
                      type="text"
                      className="cp-verification-input"
                      placeholder="Введите код (напр. 1234)"
                      value={verifyCode}
                      onChange={(e) => setVerifyCode(e.target.value)}
                      maxLength={6}
                    />
                    <button
                      className="cp-btn cp-btn--primary cp-btn--full cp-btn--large"
                      onClick={() => handleFinishOrder(selectedOrder.pk_order)}
                      disabled={updating}
                    >
                      {updating ? (
                        <>
                          <span className="cp__spinner cp__spinner--btn" />
                          Проверка...
                        </>
                      ) : (
                        'Подтвердить доставку ✓'
                      )}
                    </button>
                  </div>
                </div>
              </div>
            </div>
          ) : (
            <div className="cp-detail__body">
              <section className="cp-section">
                <h3 className="cp-section__title">Детали заказа</h3>

                <div className="cp-detail-grid">
                  <div className="cp-detail-field">
                    <span className="cp-detail-field__label">Дата</span>
                    <span className="cp-detail-field__value">{formatDate(selectedOrder.created_at)}</span>
                  </div>

                  <div className="cp-detail-field">
                    <span className="cp-detail-field__label">Время</span>
                    <span className="cp-detail-field__value">{formatTime(selectedOrder.created_at)}</span>
                  </div>

                  <div className="cp-detail-field">
                    <span className="cp-detail-field__label">Доставка</span>
                    <span className="cp-detail-field__value">
                      {selectedOrder.deliveryType?.type_name || '—'}
                    </span>
                  </div>

                  <div className="cp-detail-field">
                    <span className="cp-detail-field__label">Сумма</span>
                    <span className="cp-detail-field__value cp-detail-field__value--price">
                      {selectedOrder.total_price} ₽
                    </span>
                  </div>
                </div>
              </section>

              {selectedOrder.user && (
                <section className="cp-section">
                  <h3 className="cp-section__title">Клиент</h3>

                  <div className="cp-client">
                    <div className="cp-avatar cp-avatar--md">
                      {(selectedOrder.user.firstname?.charAt(0) || '').toUpperCase()}
                      {(selectedOrder.user.lastname?.charAt(0) || '').toUpperCase()}
                    </div>

                    <div className="cp-client__info">
                      <span className="cp-client__name">
                        {selectedOrder.user.firstname} {selectedOrder.user.lastname}
                      </span>

                      {getOrderPhone(selectedOrder) && (
                        <a href={`tel:${getOrderPhone(selectedOrder)}`} className="cp-client__phone">
                          📞 {getOrderPhone(selectedOrder)}
                        </a>
                      )}
                    </div>
                  </div>

                  <div className="cp-address">
                    <span className="cp-address__icon">📍</span>
                    <div className="cp-address__text">
                      <span className="cp-address__label">Адрес доставки</span>
                      <span className="cp-address__value">{getOrderAddress(selectedOrder)}</span>
                    </div>
                  </div>
                </section>
              )}

              <section className="cp-section">
                <h3 className="cp-section__title">
                  Позиции <span className="cp-section__count">{selectedOrder.items?.length ?? 0}</span>
                </h3>

                <div className="cp-items">
                  {selectedOrder.items && selectedOrder.items.length > 0 ? (
                    selectedOrder.items.map((item) => {
                      const unitPrice = item.item_price ?? item.product?.price ?? 0;
                      const total = unitPrice * item.count;

                      return (
                        <div key={item.pk_cart} className="cp-item">
                          <div className="cp-item__info">
                            <span className="cp-item__name">
                              {item.product?.name || 'Товар'}
                              {(item as any).pizzaSize?.size_name && (
                                <span className="cp-item__size">
                                  ({(item as any).pizzaSize.size_name})
                                </span>
                              )}
                            </span>
                            <span className="cp-item__qty">× {item.count}</span>
                          </div>

                          <span className="cp-item__price">{total} ₽</span>
                        </div>
                      );
                    })
                  ) : (
                    <p className="cp-items__empty">Позиции не загружены</p>
                  )}
                </div>

                <div className="cp-total">
                  <span className="cp-total__label">Итого</span>
                  <span className="cp-total__value">{selectedOrder.total_price} ₽</span>
                </div>
              </section>

              {selectedOrder.fk_order_status !== 5 && timelineSteps.length > 0 && (
                <section className="cp-section">
                  <h3 className="cp-section__title">Прогресс доставки</h3>

                  <div className="cp-timeline">
                    {timelineSteps.map((s, idx) => {
                      const currentIdx = timelineSteps.findIndex(
                        (x) => Number(x.pk_order_status) === Number(selectedOrder.fk_order_status)
                      );

                      const isDone = currentIdx !== -1 ? idx <= currentIdx : false;
                      const isCurrent = currentIdx !== -1 ? idx === currentIdx : false;

                      return (
                        <div
                          key={s.pk_order_status}
                          className={`cp-step ${isDone ? 'cp-step--done' : ''} ${
                            isCurrent ? 'cp-step--current' : ''
                          }`}
                        >
                          <div className="cp-step__dot">{isDone ? '✓' : idx + 1}</div>
                          <span className="cp-step__label">{s.status_name}</span>
                        </div>
                      );
                    })}
                  </div>
                </section>
              )}

              <section className="cp-section cp-section--actions">
                {[3, 7].includes(Number(selectedOrder.fk_order_status)) && (
                  <button
                    className="cp-btn cp-btn--success cp-btn--full"
                    disabled={updating || !activeShift}
                    onClick={() => {
                      if (!activeShift) {
                        showNotification('Ошибка', 'Вы не на смене. Нельзя взять заказ.');
                        return;
                      }
                      handleTakeOrder(selectedOrder.pk_order);
                    }}
                  >
                    {!activeShift ? 'Вы не на смене' : updating ? 'Принимаю…' : 'Взять заказ'}
                  </button>
                )}

                {selectedOrder.fk_order_status === 5 && (
                  <div className="cp-badge cp-badge--delivered">
                    <span>✅</span>
                    <span>Заказ успешно доставлен</span>
                  </div>
                )}
              </section>
            </div>
          )}
        </div>
      )}

      {view === 'list' && (
        <nav className="cp-nav">
          <button
            className={`cp-nav__item ${mainTab === 'orders' ? 'cp-nav__item--active' : ''}`}
            onClick={() => setMainTab('orders')}
          >
            <span className="cp-nav__icon">📦</span>
            <span className="cp-nav__label">Заказы</span>
          </button>

          <button
            className={`cp-nav__item ${mainTab === 'profile' ? 'cp-nav__item--active' : ''}`}
            onClick={() => setMainTab('profile')}
          >
            <span className="cp-nav__icon">👤</span>
            <span className="cp-nav__label">Профиль</span>
          </button>
        </nav>
      )}
    </div>
  );
};