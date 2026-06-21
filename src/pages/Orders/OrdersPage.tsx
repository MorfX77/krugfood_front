import React, { useEffect, useState, useMemo, useCallback } from 'react';
import { ordersApi } from '../../api/orders.api';
import type { OrderFull, OrderStatus } from '../../types';

import { useFeedback } from '../../components/shared/feedback/FeedbackProvider';

import './OrdersPage.css';

/* ======================== TYPES ======================== */

interface EditableItem {
  pk_cart: number;
  product_name: string;
  product_price: number;
  count: number;
  removed: boolean;
}

interface DraftOrder {
  fk_order_status: number;
  number: string;
  address: string;
  items: EditableItem[];
}

/* ======================== HELPERS ======================== */

const STATUS_BADGE_MAP: Record<string, string> = {
  'новый': 'ord-badge-blue',
  'в обработке': 'ord-badge-yellow',
  'готовится': 'ord-badge-yellow',
  'в пути': 'ord-badge-orange',
  'доставлен': 'ord-badge-green',
  'выполнен': 'ord-badge-green',
  'отменён': 'ord-badge-red',
  'отменен': 'ord-badge-red',
  'возврат': 'ord-badge-gray',
};

function getStatusBadgeClass(statusName?: string): string {
  if (!statusName) return 'ord-badge-gray';
  const key = statusName.toLowerCase().trim();
  return STATUS_BADGE_MAP[key] || 'ord-badge-gray';
}

function formatPrice(value?: number): string {
  if (value == null || value === 0) return '—';
  return new Intl.NumberFormat('ru-RU', {
    style: 'currency',
    currency: 'RUB',
    minimumFractionDigits: 0,
  }).format(value);
}

function formatDate(dateStr: string): string {
  return new Date(dateStr).toLocaleString('ru-RU', {
    day: '2-digit',
    month: '2-digit',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  });
}

function calcTotal(items: EditableItem[]): number {
  return items
    .filter((i) => !i.removed)
    .reduce((sum, i) => sum + i.product_price * i.count, 0);
}

function countActiveItems(items: EditableItem[]): number {
  return items.filter((i) => !i.removed).length;
}

function getOrderUser(o: OrderFull) {
  return o.user ?? (o.items?.[0] as any)?.fk_user_user ?? null;
}

/* ======================== COMPONENT ======================== */

export const OrdersPage: React.FC = () => {
  const { toast } = useFeedback();

  const [orders, setOrders] = useState<OrderFull[]>([]);
  const [statuses, setStatuses] = useState<OrderStatus[]>([]);
  const [loading, setLoading] = useState(true);
  const [savingOrderId, setSavingOrderId] = useState<number | null>(null);

  const [selectedOrder, setSelectedOrder] = useState<OrderFull | null>(null);
  const [editMode, setEditMode] = useState(false);
  const [draft, setDraft] = useState<DraftOrder | null>(null);
  const [saving, setSaving] = useState(false);

  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState<number | ''>('');

  const fetchData = useCallback(async () => {
    setLoading(true);
    try {
      const [ordersData, statusesData] = await Promise.all([
        ordersApi.getAll(),
        ordersApi.getStatuses(),
      ]);
      setOrders(ordersData);
      setStatuses(statusesData);
    } catch (err) {
      console.error('Ошибка загрузки заказов:', err);
      toast.error('Не удалось загрузить заказы');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchData();
  }, [fetchData]);

  const updateStatus = async (orderId: number, statusId: number) => {
    setSavingOrderId(orderId);
    try {
      await ordersApi.updateStatus(orderId, statusId);
      await fetchData();
      toast.success('Статус заказа обновлён');
    } catch (err) {
      console.error('Ошибка обновления статуса:', err);
      toast.error('Не удалось обновить статус');
    } finally {
      setSavingOrderId(null);
    }
  };

  const openModal = (order: OrderFull) => {
    setSelectedOrder(order);
    setEditMode(false);
    setDraft(null);
  };

  const startEdit = () => {
    if (!selectedOrder) return;

    const items: EditableItem[] = (selectedOrder.items ?? []).map((item) => {
      const it = item as any;
      const unitPrice = it.item_price ?? it.product?.price;
      const price =
        unitPrice != null
          ? unitPrice
          : selectedOrder.total_price && selectedOrder.items?.length
          ? Math.round(
              selectedOrder.total_price /
                selectedOrder.items.reduce((sum, i) => sum + (i.count || 1), 0)
            )
          : 0;

      return {
        pk_cart: item.pk_cart,
        product_name: item.product?.name ?? 'Товар',
        product_price: price,
        count: item.count,
        removed: false,
      };
    });

    const u = getOrderUser(selectedOrder);

    setDraft({
      fk_order_status: selectedOrder.fk_order_status,
      number: u?.number ?? '',
      address: u?.address ?? '',
      items,
    });
    setEditMode(true);
  };

  const cancelEdit = () => {
    setEditMode(false);
    setDraft(null);
  };

  const saveOrder = async () => {
    if (!selectedOrder || !draft) return;

    setSaving(true);
    try {
      await ordersApi.adminUpdate(selectedOrder.pk_order, {
        status_id: draft.fk_order_status,
        address: draft.address,
        number: draft.number,
        items: draft.items,
      });

      await fetchData();
      setSelectedOrder(null);
      setEditMode(false);

      toast.success('Заказ успешно сохранён');
    } catch (err) {
      console.error('Ошибка сохранения заказа:', err);
      toast.error('Не удалось сохранить изменения');
    } finally {
      setSaving(false);
    }
  };

  const updateItemQuantity = (pk_cart: number, delta: number) => {
    if (!draft) return;

    setDraft({
      ...draft,
      items: draft.items.map((item) =>
        item.pk_cart === pk_cart
          ? { ...item, count: Math.max(1, item.count + delta) }
          : item
      ),
    });
  };

  const toggleItemRemoved = (pk_cart: number) => {
    if (!draft) return;

    setDraft({
      ...draft,
      items: draft.items.map((item) =>
        item.pk_cart === pk_cart ? { ...item, removed: !item.removed } : item
      ),
    });
  };

  const filteredOrders = useMemo(() => {
    const q = search.toLowerCase().trim();

    return orders.filter((o) => {
      const u = getOrderUser(o);

      const matchesSearch =
        !q ||
        String(o.pk_order).includes(q) ||
        `${u?.firstname ?? ''} ${u?.lastname ?? ''}`.toLowerCase().includes(q) ||
        (u?.address ?? '').toLowerCase().includes(q);

      const matchesStatus =
        statusFilter === '' || o.fk_order_status === statusFilter;

      return matchesSearch && matchesStatus;
    });
  }, [orders, search, statusFilter]);

  const getStatusName = (fk: number) =>
    statuses.find((s) => s.pk_order_status === fk)?.status_name ?? '—';

  if (loading) {
    return <div className="ord-loading">Загрузка заказов…</div>;
  }

  return (
    <div className="ord-page">
      <div className="ord-page-header">
        <h1>Заказы</h1>
        <p>Управление заказами и статусами</p>
      </div>

      <div className="ord-table-card">
        <div className="ord-filter-bar">
          <input
            className="ord-input"
            placeholder="Поиск по ID, клиенту, адресу…"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
          />

          <select
            className="ord-select"
            value={statusFilter}
            onChange={(e) =>
              setStatusFilter(e.target.value === '' ? '' : Number(e.target.value))
            }
          >
            <option value="">Все статусы</option>
            {statuses.map((s) => (
              <option key={s.pk_order_status} value={s.pk_order_status}>
                {s.status_name}
              </option>
            ))}
          </select>

          <button className="ord-btn-refresh" onClick={fetchData} title="Обновить">
            ↻ Обновить
          </button>
        </div>

        <div className="ord-table-wrap">
          <table className="ord-table">
            <thead>
              <tr>
                <th>ID</th>
                <th>Статус</th>
                <th>Клиент</th>
                <th>Адрес</th>
                <th>Сумма</th>
                <th>Дата</th>
                <th style={{ width: '60px' }}>Действия</th>
              </tr>
            </thead>

            <tbody>
              {filteredOrders.length === 0 ? (
                <tr>
                  <td colSpan={7} style={{ textAlign: 'center', padding: 40, color: 'var(--text-secondary)' }}>
                    Заказов не найдено
                  </td>
                </tr>
              ) : (
                filteredOrders.map((order) => (
                  <tr key={order.pk_order}>
                    <td>
                      <span className="ord-id-cell">#{order.pk_order}</span>
                    </td>

                    <td>
                      <select
                        className={`ord-status-select ${savingOrderId === order.pk_order ? 'saving' : ''}`}
                        value={order.fk_order_status}
                        onChange={(e) => updateStatus(order.pk_order, Number(e.target.value))}
                        disabled={savingOrderId === order.pk_order}
                      >
                        {statuses.map((s) => (
                          <option key={s.pk_order_status} value={s.pk_order_status}>
                            {s.status_name}
                          </option>
                        ))}
                      </select>
                    </td>

                    <td>
                      <div className="ord-name-cell">
                        <span className="ord-name">
                          {getOrderUser(order)?.firstname ?? '—'} {getOrderUser(order)?.lastname ?? ''}
                        </span>
                      </div>
                    </td>

                    <td>
                      <span className="ord-address">
                        {getOrderUser(order)?.address ?? '—'}
                      </span>
                    </td>

                    <td>
                      <span className="ord-amount-cell">
                        {formatPrice(order.total_price)}
                      </span>
                    </td>

                    <td style={{ whiteSpace: 'nowrap', color: 'var(--text-secondary)', fontSize: 13 }}>
                      {formatDate(order.created_at)}
                    </td>

                    <td>
                      <button
                        className="ord-icon-btn"
                        onClick={() => openModal(order)}
                        title="Подробнее"
                      >
                        <svg
                          width="18"
                          height="18"
                          viewBox="0 0 24 24"
                          fill="none"
                          stroke="currentColor"
                          strokeWidth="2"
                          strokeLinecap="round"
                          strokeLinejoin="round"
                        >
                          <path d="M1 12s4-8 11-8 11 8 11 8-4 8-11 8-11-8-11-8z" />
                          <circle cx="12" cy="12" r="3" />
                        </svg>
                      </button>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>

      {selectedOrder && (
        <div
          className="ord-modal"
          onClick={() => {
            if (!saving) {
              setSelectedOrder(null);
              setEditMode(false);
              setDraft(null);
            }
          }}
        >
          <div className="ord-modal-content ord-modal-wide" onClick={(e) => e.stopPropagation()}>
            <button
              className="ord-close-btn"
              onClick={() => {
                setSelectedOrder(null);
                setEditMode(false);
                setDraft(null);
              }}
              aria-label="Закрыть"
            >
              ✕
            </button>

            <div className="ord-modal-header">
              <h2>
                Заказ #{selectedOrder.pk_order}
                {editMode ? (
                  <span className="ord-status-badge ord-badge-yellow">Редактирование</span>
                ) : (
                  <span className={`ord-status-badge ${getStatusBadgeClass(getStatusName(selectedOrder.fk_order_status))}`}>
                    {getStatusName(selectedOrder.fk_order_status)}
                  </span>
                )}
              </h2>
              <p className="ord-subtitle">{formatDate(selectedOrder.created_at)}</p>
            </div>

            {!editMode ? (
              <>
                <div className="ord-client-grid">
                  <div className="ord-client-field">
                    <div className="ord-field-label">Клиент</div>
                    <div className="ord-field-value">
                      {getOrderUser(selectedOrder)?.firstname} {getOrderUser(selectedOrder)?.lastname}
                    </div>
                  </div>

                  <div className="ord-client-field">
                    <div className="ord-field-label">Телефон</div>
                    <div className="ord-field-value">{getOrderUser(selectedOrder)?.number ?? '—'}</div>
                  </div>

                  <div className="ord-client-field" style={{ gridColumn: '1 / -1' }}>
                    <div className="ord-field-label">Адрес доставки</div>
                    <div className="ord-field-value">{getOrderUser(selectedOrder)?.address ?? '—'}</div>
                  </div>
                </div>

                <div className="ord-items-section">
                  <div className="ord-items-title">Позиции заказа</div>

                  {selectedOrder.items && selectedOrder.items.length > 0 ? (
                    selectedOrder.items.map((item) => (
                      <div key={item.pk_cart} className="ord-item-row">
                        <div>
                          <div className="ord-item-name">{item.product?.name ?? 'Товар'}</div>
                          <div className="ord-item-details">
                            {item.count} × {formatPrice(item.product?.price ?? 0)}
                          </div>
                        </div>

                        <div className="ord-item-price">
                          {formatPrice((item.product?.price ?? 0) * item.count)}
                        </div>
                      </div>
                    ))
                  ) : (
                    <p style={{ color: 'var(--text-secondary)', padding: '12px 0' }}>
                      Нет позиций
                    </p>
                  )}
                </div>

                <div className="ord-total">
                  <span className="ord-total-label">Итого:</span>
                  <span className="ord-total-value">
                    {formatPrice(selectedOrder.total_price)}
                  </span>
                </div>

                <div className="ord-modal-actions">
                  <div className="ord-btn-flex">
                    <button className="ord-btn-edit" onClick={startEdit}>
                      ✏️ Редактировать
                    </button>
                    <button className="ord-btn-cancel" onClick={() => setSelectedOrder(null)}>
                      Закрыть
                    </button>
                  </div>
                </div>
              </>
            ) : draft ? (
              <>
                <div className="ord-edit-section">
                  <div className="ord-edit-field">
                    <label className="ord-label">Статус заказа</label>
                    <select
                      className="ord-input ord-form-input"
                      value={draft.fk_order_status}
                      onChange={(e) =>
                        setDraft({ ...draft, fk_order_status: Number(e.target.value) })
                      }
                    >
                      {statuses.map((s) => (
                        <option key={s.pk_order_status} value={s.pk_order_status}>
                          {s.status_name}
                        </option>
                      ))}
                    </select>
                  </div>
                </div>

                <div className="ord-edit-section">
                  <div className="ord-edit-field">
                    <label className="ord-label">Телефон</label>
                    <input
                      className="ord-input ord-form-input"
                      value={draft.number}
                      onChange={(e) => setDraft({ ...draft, number: e.target.value })}
                      placeholder="+7 (___) ___-__-__"
                    />
                  </div>

                  <div className="ord-edit-field">
                    <label className="ord-label">Адрес доставки</label>
                    <input
                      className="ord-input ord-form-input"
                      value={draft.address}
                      onChange={(e) => setDraft({ ...draft, address: e.target.value })}
                      placeholder="ул. Пушкина, д. 10, кв. 5"
                    />
                  </div>
                </div>

                <div className="ord-edit-section">
                  <div className="ord-edit-field">
                    <label className="ord-label">
                      Позиции заказа
                      <span style={{ fontWeight: 400, color: 'var(--text-secondary)', marginLeft: 8 }}>
                        ({countActiveItems(draft.items)} из {draft.items.length})
                      </span>
                    </label>

                    {draft.items.length > 0 ? (
                      <div className="ord-edit-items">
                        {draft.items.map((item) => (
                          <div
                            key={item.pk_cart}
                            className={`ord-edit-item-row ${item.removed ? 'ord-removed' : ''}`}
                          >
                            <div className="ord-edit-item-info">
                              <span className="ord-edit-item-name">{item.product_name}</span>
                              <span className="ord-edit-item-price-each">
                                {formatPrice(item.product_price)} / шт
                              </span>
                            </div>

                            <div className="ord-edit-item-controls">
                              <div className="ord-qty-control">
                                <button
                                  className="ord-qty-btn"
                                  onClick={() => updateItemQuantity(item.pk_cart, -1)}
                                  disabled={item.count <= 1}
                                >
                                  −
                                </button>

                                <span className="ord-qty-value">{item.count}</span>

                                <button
                                  className="ord-qty-btn"
                                  onClick={() => updateItemQuantity(item.pk_cart, 1)}
                                >
                                  +
                                </button>
                              </div>

                              <span className="ord-edit-item-total">
                                {formatPrice(item.product_price * item.count)}
                              </span>

                              <button
                                className={`ord-remove-btn ${item.removed ? 'ord-active' : ''}`}
                                onClick={() => toggleItemRemoved(item.pk_cart)}
                                title={item.removed ? 'Вернуть позицию' : 'Удалить позицию'}
                              >
                                {item.removed ? '↩' : '✕'}
                              </button>
                            </div>
                          </div>
                        ))}
                      </div>
                    ) : (
                      <p style={{ color: 'var(--text-secondary)', padding: '12px 0' }}>
                        Нет позиций
                      </p>
                    )}
                  </div>
                </div>

                <div className="ord-total">
                  <span className="ord-total-label">Итого:</span>
                  <span className="ord-total-value">
                    {formatPrice(calcTotal(draft.items))}
                  </span>
                </div>

                <div className="ord-modal-actions">
                  <div className="ord-btn-flex">
                    <button
                      className="ord-btn-submit"
                      onClick={saveOrder}
                      disabled={saving}
                    >
                      {saving ? 'Сохранение…' : '💾 Сохранить'}
                    </button>

                    <button className="ord-btn-cancel" onClick={cancelEdit} disabled={saving}>
                      Отмена
                    </button>
                  </div>
                </div>
              </>
            ) : null}
          </div>
        </div>
      )}
    </div>
  );
};