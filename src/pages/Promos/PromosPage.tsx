import React, { useState, useEffect, useCallback } from 'react';

import type { Promotion, CreatePromotionData, Condition } from '../../types';
import { promotionsApi, conditionsApi } from '../../api';
import { useFeedback } from '../../components/shared/feedback/FeedbackProvider';

import './Promos.css';

// ─── SVG Icons ───────────────────────────────────────────────
const IconTag = () => (
  <svg width="26" height="26" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
    <path d="M20.59 13.41l-7.17 7.17a2 2 0 0 1-2.83 0L2 12V2h10l8.59 8.59a2 2 0 0 1 0 2.82z" />
    <line x1="7" y1="7" x2="7.01" y2="7" />
  </svg>
);

export const PromosPage: React.FC = () => {
  const { toast, confirm } = useFeedback();

  const [promos, setPromos] = useState<Promotion[]>([]);
  const [conditions, setConditions] = useState<Condition[]>([]);
  const [loading, setLoading] = useState(true);
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editing, setEditing] = useState<Promotion | null>(null);
  const [togglingId, setTogglingId] = useState<number | null>(null);

  const fetchData = useCallback(async () => {
    try {
      const [p, c] = await Promise.all([
        promotionsApi.getAll(),
        conditionsApi.getAll(),
      ]);
      setPromos(p);
      setConditions(c);
    } catch (err) {
      console.error('[PromosPage] fetchData error:', err);
      toast.error('Не удалось загрузить акции');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    setLoading(true);
    fetchData();
  }, [fetchData]);

  const handleToggle = async (promo: Promotion) => {
    const newStatus = promo.is_active ? 'деактивировать' : 'активировать';

    const ok = await confirm({
      title: 'Изменение статуса акции',
      message: `${newStatus.charAt(0).toUpperCase() + newStatus.slice(1)} "${promo.promocode}"?`,
      confirmText: 'Подтвердить',
      cancelText: 'Отмена',
    });

    if (!ok) return;

    setTogglingId(promo.pk_promotion);

    try {
      await promotionsApi.toggle(promo.pk_promotion);
      await fetchData();
      toast.success('Статус акции обновлён');
    } catch (err: any) {
      console.error('[PromosPage] toggle error:', err);
      const serverMsg = err?.response?.data?.message || err?.message || 'Неизвестная ошибка';
      toast.error(`Не удалось изменить статус: ${serverMsg}`);
    } finally {
      setTogglingId(null);
    }
  };

  const handleSubmit = async (data: CreatePromotionData) => {
    try {
      if (editing) {
        await promotionsApi.update(editing.pk_promotion, data);
        toast.success('Акция обновлена');
      } else {
        await promotionsApi.create(data);
        toast.success('Акция создана');
      }

      await fetchData();
      setIsModalOpen(false);
      setEditing(null);
    } catch (err: any) {
      console.error('[PromosPage] submit error:', err);
      toast.error(`Ошибка сохранения: ${err?.response?.data?.message || err?.message}`);
      throw err;
    }
  };

  const handleDelete = async (p: Promotion) => {
    const ok = await confirm({
      title: 'Удаление акции',
      message: `Удалить акцию "${p.promocode}"?`,
      confirmText: 'Удалить',
      cancelText: 'Отмена',
      danger: true,
    });

    if (!ok) return;

    try {
      await promotionsApi.delete(p.pk_promotion);
      await fetchData();
      toast.success('Акция удалена');
    } catch (err: any) {
      console.error('[PromosPage] delete error:', err);
      toast.error(`Ошибка удаления: ${err?.response?.data?.message || err?.message}`);
    }
  };

  const getCondName = (promo: Promotion) =>
    promo.condition?.content ||
    conditions.find((c) => c.pk_condition === promo.fk_condition)?.content ||
    '—';

  if (loading) {
    return (
      <div className="pm-loading">
        <div className="pm-loading__spinner" />
        <p>Загрузка...</p>
      </div>
    );
  }

  const activeCount = promos.filter((p) => p.is_active).length;

  return (
    <div className="pm-page">
      <div className="pm-header">
        <div>
          <h1 className="pm-header__title">
            <IconTag />
            Промокоды и акции
          </h1>
          <p className="pm-header__subtitle">Управление скидками и промокодами</p>
        </div>
      </div>

      <div className="pm-table-card">
        <div className="pm-table-topbar">
          <div className="pm-table-topbar__left">
            <h3 className="pm-table-topbar__title">Список акций</h3>
            <span className="pm-count">
              {promos.length}
              <span className="pm-count__dot">·</span>
              <span className="pm-count__active">{activeCount} активных</span>
            </span>
          </div>

          <button
            className="pm-btn-add"
            onClick={() => {
              setEditing(null);
              setIsModalOpen(true);
            }}
          >
            <span className="pm-btn-add__plus">+</span> Добавить акцию
          </button>
        </div>

        <div className="pm-table-wrap">
          <table className="pm-table">
            <thead>
              <tr>
                <th>ID</th>
                <th>Промокод</th>
                <th>Скидка</th>
                <th>Период</th>
                <th>Условие</th>
                <th>Статус</th>
                <th style={{ width: '90px', textAlign: 'right' }} />
              </tr>
            </thead>

            <tbody>
              {promos.length === 0 ? (
                <tr className="pm-table--empty">
                  <td colSpan={7}>Акций пока нет. Создайте первую!</td>
                </tr>
              ) : (
                promos.map((p) => {
                  const isToggling = togglingId === p.pk_promotion;

                  return (
                    <tr key={p.pk_promotion} className={isToggling ? 'pm-row--loading' : ''}>
                      <td style={{ color: 'var(--text-secondary)', fontSize: 13 }}>
                        #{p.pk_promotion}
                      </td>

                      <td>
                        <span className="pm-promocode">{p.promocode || '—'}</span>
                      </td>

                      <td>
                        {p.discount_percentage ? (
                          <span className="pm-discount">{p.discount_percentage}%</span>
                        ) : (
                          <span className="pm-discount--none">—</span>
                        )}
                      </td>

                      <td className="pm-period">
                        <span>{new Date(p.start_date).toLocaleDateString('ru-RU')}</span>
                        <span className="pm-period-sep">→</span>
                        <span className={p.end_date ? '' : 'pm-period--infinity'}>
                          {p.end_date ? new Date(p.end_date).toLocaleDateString('ru-RU') : '∞'}
                        </span>
                      </td>

                      <td className="pm-cond">{getCondName(p)}</td>

                      <td>
                        <div className="pm-toggle-wrap">
                          <label className={`pm-toggle ${isToggling ? 'pm-toggle--loading' : ''}`}>
                            <input
                              type="checkbox"
                              checked={Boolean(p.is_active)}
                              onChange={() => handleToggle(p)}
                              disabled={isToggling}
                            />
                            <span className="pm-toggle__track">
                              <span className="pm-toggle__knob" />
                            </span>
                          </label>

                          <span
                            className={`pm-status-text ${
                              p.is_active ? 'pm-status-text--on' : 'pm-status-text--off'
                            }`}
                          >
                            {p.is_active ? 'Вкл' : 'Выкл'}
                          </span>

                          {isToggling && <span className="pm-spinner">⏳</span>}
                        </div>
                      </td>

                      <td>
                        <div className="pm-actions">
                          <button
                            className="pm-action-btn pm-action-btn--edit"
                            onClick={() => {
                              setEditing(p);
                              setIsModalOpen(true);
                            }}
                            title="Редактировать"
                          >
                            ✏️
                          </button>

                          <button
                            className="pm-action-btn pm-action-btn--del"
                            onClick={() => handleDelete(p)}
                            title="Удалить"
                          >
                            🗑️
                          </button>
                        </div>
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>
      </div>

      {isModalOpen && (
        <PromoModal
          promo={editing}
          conditions={conditions}
          onSubmit={handleSubmit}
          onClose={() => {
            setIsModalOpen(false);
            setEditing(null);
          }}
        />
      )}
    </div>
  );
};

interface PromoModalProps {
  promo: Promotion | null;
  conditions: Condition[];
  onSubmit: (d: CreatePromotionData) => Promise<void>;
  onClose: () => void;
}

const PromoModal: React.FC<PromoModalProps> = ({
  promo,
  conditions,
  onSubmit,
  onClose,
}) => {
  const { toast } = useFeedback();

  const [code, setCode] = useState(promo?.promocode || '');
  const [discount, setDiscount] = useState(promo?.discount_percentage?.toString() || '');
  const [start, setStart] = useState(
    promo ? promo.start_date.slice(0, 10) : new Date().toISOString().slice(0, 10)
  );
  const [end, setEnd] = useState(promo?.end_date?.slice(0, 10) || '');
  const [condId, setCondId] = useState<string>(promo?.fk_condition?.toString() || '');
  const [active, setActive] = useState(Boolean(promo?.is_active));
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    const h = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };

    document.addEventListener('keydown', h);
    document.body.style.overflow = 'hidden';

    return () => {
      document.removeEventListener('keydown', h);
      document.body.style.overflow = 'auto';
    };
  }, [onClose]);

  const handle = async (e: React.FormEvent) => {
    e.preventDefault();

    if (!code.trim()) {
      toast.warning('Введите промокод');
      return;
    }

    setSaving(true);
    try {
      await onSubmit({
        promocode: code.trim(),
        discount_percentage: discount ? Number(discount) : undefined,
        start_date: start,
        end_date: end || undefined,
        fk_condition: condId ? Number(condId) : undefined,
        is_active: active ? 1 : 0,
      });
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="pm-overlay" onClick={(e) => e.target === e.currentTarget && onClose()}>
      <div className="pm-modal">
        <form onSubmit={handle}>
          <div className="pm-modal__header">
            <h3>{promo ? 'Редактирование акции' : 'Новая акция'}</h3>
            <p>Заполните данные промокода</p>
          </div>

          <div className="pm-modal__body">
            <div className="pm-form-grid">
              <div className="pm-field">
                <label className="pm-field__label">
                  Промокод <span className="pm-required">*</span>
                </label>
                <input
                  className="pm-field__input"
                  value={code}
                  onChange={(e) => setCode(e.target.value)}
                  placeholder="PROMO2025"
                  disabled={saving}
                  autoFocus
                />
              </div>

              <div className="pm-field">
                <label className="pm-field__label">Скидка (%)</label>
                <input
                  className="pm-field__input"
                  type="number"
                  min="1"
                  max="100"
                  value={discount}
                  onChange={(e) => setDiscount(e.target.value)}
                  placeholder="15"
                  disabled={saving}
                />
              </div>

              <div className="pm-field">
                <label className="pm-field__label">Дата начала</label>
                <input
                  className="pm-field__input"
                  type="date"
                  value={start}
                  onChange={(e) => setStart(e.target.value)}
                  disabled={saving}
                />
              </div>

              <div className="pm-field">
                <label className="pm-field__label">Дата конца</label>
                <input
                  className="pm-field__input"
                  type="date"
                  value={end}
                  onChange={(e) => setEnd(e.target.value)}
                  disabled={saving}
                />
              </div>

              <div className="pm-field">
                <label className="pm-field__label">Условие</label>
                <select
                  className="pm-field__input"
                  value={condId}
                  onChange={(e) => setCondId(e.target.value)}
                  disabled={saving}
                >
                  <option value="">Без условия</option>
                  {conditions.map((c) => (
                    <option key={c.pk_condition} value={c.pk_condition}>
                      {c.content}
                    </option>
                  ))}
                </select>
              </div>

              <div className="pm-field">
                <label className="pm-field__label">Статус</label>
                <div className="pm-modal-status">
                  <label className="pm-toggle">
                    <input
                      type="checkbox"
                      checked={active}
                      onChange={(e) => setActive(e.target.checked)}
                      disabled={saving}
                    />
                    <span className="pm-toggle__track">
                      <span className="pm-toggle__knob" />
                    </span>
                  </label>

                  <span
                    className={`pm-status-text ${
                      active ? 'pm-status-text--on' : 'pm-status-text--off'
                    }`}
                  >
                    {active ? 'Активна' : 'Неактивна'}
                  </span>
                </div>
              </div>
            </div>
          </div>

          <div className="pm-modal__footer">
            <button
              type="button"
              className="pm-btn-cancel"
              onClick={onClose}
              disabled={saving}
            >
              Отмена
            </button>

            <button type="submit" className="pm-btn-submit" disabled={saving}>
              {saving ? 'Сохранение...' : 'Подтвердить'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};