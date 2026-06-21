import React, { useEffect, useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';

import { productsApi } from '../../api/products.api';
import { storagesApi } from '../../api/storages.api';

import type { StorageItem } from '../../api/storages.api';
import type { Product } from '../../types';

import { useFeedback } from '../../components/shared/feedback/FeedbackProvider';

import './Storage.css';

type TabType = 'all' | 'normal' | 'low' | 'empty' | 'expired';

interface StorageViewItem {
  product: Product;
  storage?: StorageItem;
  quantity: number;
  expirationDate?: string | null;
  status: 'normal' | 'low' | 'empty' | 'expired' | 'expiring';
  statusText: string;
  threshold: number;
}

const IconBox = () => (
  <svg
    viewBox="0 0 24 24"
    fill="none"
    stroke="currentColor"
    strokeWidth="1.7"
    strokeLinecap="round"
    strokeLinejoin="round"
  >
    <path d="M21 16V8a2 2 0 0 0-1-1.73l-7-4a2 2 0 0 0-2 0l-7 4A2 2 0 0 0 3 8v8a2 2 0 0 0 1 1.73l7 4a2 2 0 0 0 2 0l7-4A2 2 0 0 0 21 16z" />
    <polyline points="3.27 6.96 12 12.01 20.73 6.96" />
    <line x1="12" y1="22.08" x2="12" y2="12" />
  </svg>
);

const IconAlert = () => (
  <svg
    viewBox="0 0 24 24"
    fill="none"
    stroke="currentColor"
    strokeWidth="1.7"
    strokeLinecap="round"
    strokeLinejoin="round"
  >
    <path d="M10.29 3.86 1.82 18a2 2 0 0 0 1.71 3h16.94a2 2 0 0 0 1.71-3L13.71 3.86a2 2 0 0 0-3.42 0z" />
    <line x1="12" y1="9" x2="12" y2="13" />
    <line x1="12" y1="17" x2="12.01" y2="17" />
  </svg>
);

const IconSettings = () => (
  <svg
    viewBox="0 0 24 24"
    fill="none"
    stroke="currentColor"
    strokeWidth="1.7"
    strokeLinecap="round"
    strokeLinejoin="round"
  >
    <circle cx="12" cy="12" r="3" />
    <path d="M19.4 15a1.65 1.65 0 0 0 .33 1.82l.06.06a2 2 0 1 1-2.83 2.83l-.06-.06a1.65 1.65 0 0 0-1.82-.33 1.65 1.65 0 0 0-1 1.51V21a2 2 0 1 1-4 0v-.09A1.65 1.65 0 0 0 9 19.4a1.65 1.65 0 0 0-1.82.33l-.06.06a2 2 0 1 1-2.83-2.83l.06-.06a1.65 1.65 0 0 0 .33-1.82 1.65 1.65 0 0 0-1.51-1H3a2 2 0 1 1 0-4h.09A1.65 1.65 0 0 0 4.6 9a1.65 1.65 0 0 0-.33-1.82l-.06-.06a2 2 0 1 1 2.83-2.83l.06.06a1.65 1.65 0 0 0 1.82.33H9a1.65 1.65 0 0 0 1-1.51V3a2 2 0 1 1 4 0v.09a1.65 1.65 0 0 0 1 1.51 1.65 1.65 0 0 0 1.82-.33l.06-.06a2 2 0 1 1 2.83 2.83l-.06.06a1.65 1.65 0 0 0-.33 1.82V9c0 .69.41 1.31 1.04 1.56.15.06.31.09.47.09H21a2 2 0 1 1 0 4h-.09a1.65 1.65 0 0 0-1.51 1z" />
  </svg>
);

const IconReceipt = () => (
  <svg
    viewBox="0 0 24 24"
    fill="none"
    stroke="currentColor"
    strokeWidth="1.7"
    strokeLinecap="round"
    strokeLinejoin="round"
  >
    <path d="M4 2v20l3-2 3 2 3-2 3 2 3-2 3 2V2l-3 2-3-2-3 2-3-2-3 2Z" />
    <line x1="8" y1="10" x2="16" y2="10" />
    <line x1="8" y1="14" x2="13" y2="14" />
  </svg>
);

const formatDate = (date?: string | null) => {
  if (!date) return '—';

  try {
    return new Date(date).toLocaleDateString('ru-RU');
  } catch {
    return '—';
  }
};

const getDaysLeft = (date?: string | null): number | null => {
  if (!date) return null;

  const target = new Date(date);
  const now = new Date();

  if (Number.isNaN(target.getTime())) return null;

  const diff = target.getTime() - now.getTime();
  return Math.ceil(diff / (1000 * 60 * 60 * 24));
};

const getProductUnit = (product: Product) => {
  return product.unit?.name || 'ед.';
};

const getThreshold = (product: Product) => {
  return product.critical_stock ?? 10;
};

export const StoragePage: React.FC = () => {
  const navigate = useNavigate();
  const { toast } = useFeedback();

  const [products, setProducts] = useState<Product[]>([]);
  const [storages, setStorages] = useState<StorageItem[]>([]);
  const [loading, setLoading] = useState(true);

  const [search, setSearch] = useState('');
  const [activeTab, setActiveTab] = useState<TabType>('all');

  const [showModal, setShowModal] = useState(false);
  const [editingProduct, setEditingProduct] = useState<Product | null>(null);

  const [form, setForm] = useState({
    quantity: '',
    expiration: '',
  });

  const [saving, setSaving] = useState(false);

  const loadData = async () => {
    setLoading(true);

    try {
      const [productsResult, storagesResult] = await Promise.all([
        productsApi.getAll(),
        storagesApi.getAll().catch(() => []),
      ]);

      setProducts(Array.isArray(productsResult) ? productsResult : []);
      setStorages(Array.isArray(storagesResult) ? storagesResult : []);
    } catch (error) {
      console.error('Ошибка загрузки склада:', error);
      toast.error('Не удалось загрузить данные склада');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    void loadData();
  }, []);

  const storageMap = useMemo(() => {
    const map = new Map<number, StorageItem>();

    for (const item of storages) {
      map.set(Number(item.fk_product), item);
    }

    return map;
  }, [storages]);

  const inventoryProducts = useMemo(() => {
    return products.filter((product) => product.manufacture === 1);
  }, [products]);

  const viewItems = useMemo<StorageViewItem[]>(() => {
    return inventoryProducts.map((product) => {
      const storage = storageMap.get(Number(product.pk_product));
      const quantity = Number(storage?.quantity_in_stock || 0);
      const threshold = getThreshold(product);
      const daysLeft = getDaysLeft(storage?.expiration_date);

      let status: StorageViewItem['status'] = 'normal';
      let statusText = 'В норме';

      if (daysLeft !== null && daysLeft <= 0) {
        status = 'expired';
        statusText = 'Просрочено';
      } else if (daysLeft !== null && daysLeft <= 3) {
        status = 'expiring';
        statusText = `Истекает: ${daysLeft} дн.`;
      } else if (quantity === 0) {
        status = 'empty';
        statusText = 'Пусто';
      } else if (quantity < threshold) {
        status = 'low';
        statusText = 'Мало';
      }

      return {
        product,
        storage,
        quantity,
        expirationDate: storage?.expiration_date || null,
        status,
        statusText,
        threshold,
      };
    });
  }, [inventoryProducts, storageMap]);

  const filteredItems = useMemo(() => {
    return viewItems.filter((item) => {
      const matchesSearch =
        !search.trim() ||
        item.product.name.toLowerCase().includes(search.toLowerCase()) ||
        String(item.product.pk_product).includes(search);

      if (!matchesSearch) return false;

      if (activeTab === 'all') return true;
      if (activeTab === 'normal') return item.status === 'normal';
      if (activeTab === 'low') return item.status === 'low' || item.status === 'expiring';
      if (activeTab === 'empty') return item.status === 'empty';
      if (activeTab === 'expired') return item.status === 'expired';

      return true;
    });
  }, [viewItems, search, activeTab]);

  const totalItems = useMemo(() => {
    return viewItems.reduce((sum, item) => sum + item.quantity, 0);
  }, [viewItems]);

  const lowStockCount = viewItems.filter((item) => {
    return item.status === 'low' || item.status === 'expiring';
  }).length;

  const emptyStockCount = viewItems.filter((item) => {
    return item.status === 'empty';
  }).length;

  const expiredCount = viewItems.filter((item) => {
    return item.status === 'expired';
  }).length;

  const openEdit = (product: Product) => {
    const record = storageMap.get(Number(product.pk_product));

    setEditingProduct(product);
    setForm({
      quantity: record ? String(record.quantity_in_stock) : '0',
      expiration: record?.expiration_date
        ? new Date(record.expiration_date).toISOString().split('T')[0]
        : '',
    });

    setShowModal(true);
  };

  const handleSave = async () => {
    if (!editingProduct) return;

    const quantity = Number(form.quantity);

    if (Number.isNaN(quantity) || quantity < 0) {
      toast.warning('Введите корректный остаток');
      return;
    }

    try {
      setSaving(true);

      const record = storageMap.get(Number(editingProduct.pk_product));

      const payload = {
        fk_product: editingProduct.pk_product,
        fk_unit: Number(record?.fk_unit ?? editingProduct.fk_unit ?? 1),
        quantity_in_stock: quantity,
        expiration_date: form.expiration || undefined,
      };

      if (record) {
        await storagesApi.update(record.pk_storage, payload);
      } else {
        await storagesApi.create(payload);
      }

      setShowModal(false);
      await loadData();
      toast.success('Остатки успешно сохранены');
    } catch (error: any) {
      console.error('Ошибка сохранения склада:', error);
      toast.error(
        error?.response?.data?.message ||
          error?.message ||
          'Ошибка при сохранении остатков'
      );
    } finally {
      setSaving(false);
    }
  };

  const getRowClass = (status: StorageViewItem['status']) => {
    if (status === 'expired') return 'sk-row--red';
    if (status === 'empty') return 'sk-row--red';
    if (status === 'low' || status === 'expiring') return 'sk-row--orange';
    return 'sk-row--green';
  };

  const getFillClass = (status: StorageViewItem['status']) => {
    if (status === 'expired') return 'sk-progress__fill--red';
    if (status === 'empty') return 'sk-progress__fill--red';
    if (status === 'low' || status === 'expiring') return 'sk-progress__fill--orange';
    return 'sk-progress__fill--green';
  };

  const getBadgeClass = (status: StorageViewItem['status']) => {
    if (status === 'expired') return 'sk-badge--red';
    if (status === 'empty') return 'sk-badge--red';
    if (status === 'low' || status === 'expiring') return 'sk-badge--orange';
    return 'sk-badge--green';
  };

  if (loading) {
    return <div className="sk-loading">Загрузка склада...</div>;
  }

  return (
    <div className="sk-page">
      <div className="sk-header">
        <div>
          <h1 className="sk-header__title">Склад и инвентаризация</h1>
          <p className="sk-header__subtitle">
            Мониторинг запасов сырья. Основное поступление оформляется через
            подтверждение приходных накладных.
          </p>
        </div>

        <button
          className="sk-header__action"
          onClick={() => navigate('/admin/providers')}
        >
          <IconReceipt />
          К накладным
        </button>
      </div>

      <div className="sk-metrics">
        <div className="sk-metric sk-metric--blue">
          <span className="sk-metric__accent" />
          <span className="sk-metric__watermark">
            <IconBox />
          </span>
          <span className="sk-metric__label">Всего на складе</span>
          <span className="sk-metric__value">{totalItems}</span>
          <span className="sk-metric__badge">единиц сырья</span>
        </div>

        <div className="sk-metric sk-metric--orange">
          <span className="sk-metric__accent" />
          <span className="sk-metric__watermark">
            <IconAlert />
          </span>
          <span className="sk-metric__label">Требуют пополнения</span>
          <span className="sk-metric__value">{lowStockCount}</span>
          <span className="sk-metric__badge">ниже критического остатка</span>
        </div>

        <div className="sk-metric sk-metric--red">
          <span className="sk-metric__accent" />
          <span className="sk-metric__watermark">
            <IconAlert />
          </span>
          <span className="sk-metric__label">Нет в наличии</span>
          <span className="sk-metric__value">{emptyStockCount}</span>
          <span className="sk-metric__badge">нужно заказать</span>
        </div>

        <div className="sk-metric sk-metric--red">
          <span className="sk-metric__accent" />
          <span className="sk-metric__watermark">
            <IconAlert />
          </span>
          <span className="sk-metric__label">Просрочено</span>
          <span className="sk-metric__value">{expiredCount}</span>
          <span className="sk-metric__badge">требует списания</span>
        </div>
      </div>

      <div className="sk-notice">
        <div>
          <strong>Приёмка поставок:</strong> для пополнения склада создайте
          накладную в разделе “Поставщики и закупки” и нажмите “Принять на склад”.
        </div>

        <button
          className="sk-notice__btn"
          onClick={() => navigate('/admin/providers')}
        >
          Перейти к накладным
        </button>
      </div>

      <div className="sk-controls">
        <div className="sk-tabs">
          <button
            className={`sk-tab ${activeTab === 'all' ? 'sk-tab--active' : ''}`}
            onClick={() => setActiveTab('all')}
          >
            Все
          </button>

          <button
            className={`sk-tab ${activeTab === 'normal' ? 'sk-tab--active' : ''}`}
            onClick={() => setActiveTab('normal')}
          >
            В норме
          </button>

          <button
            className={`sk-tab ${activeTab === 'low' ? 'sk-tab--active' : ''}`}
            onClick={() => setActiveTab('low')}
          >
            Заканчиваются
          </button>

          <button
            className={`sk-tab ${activeTab === 'empty' ? 'sk-tab--active' : ''}`}
            onClick={() => setActiveTab('empty')}
          >
            Нет в наличии
          </button>

          <button
            className={`sk-tab ${activeTab === 'expired' ? 'sk-tab--active' : ''}`}
            onClick={() => setActiveTab('expired')}
          >
            Просрочено
          </button>
        </div>

        <input
          className="sk-search"
          placeholder="Поиск по наименованию или артикулу..."
          value={search}
          onChange={(e) => setSearch(e.target.value)}
        />

        <button className="sk-refresh" onClick={() => void loadData()}>
          Обновить
        </button>
      </div>

      <div className="sk-list">
        {filteredItems.length === 0 ? (
          <div className="sk-empty">По заданным параметрам ничего не найдено.</div>
        ) : (
          filteredItems.map((item) => {
            const { product, storage, quantity, status, statusText, threshold } = item;

            const progressPercent =
              threshold > 0 ? Math.min((quantity / threshold) * 100, 100) : 0;

            return (
              <div
                className={`sk-row ${getRowClass(status)}`}
                key={product.pk_product}
              >
                <div className="sk-main">
                  <div className="sk-product-name">{product.name}</div>

                  <div className="sk-product-meta">
                    Артикул: #{product.pk_product}
                    <span className="sk-product-type">сырьё</span>
                  </div>
                </div>

                <div className="sk-qty">
                  <div className="sk-label">Остаток на складе</div>

                  <div className="sk-qty__line">
                    <div className="sk-qty__value">{quantity}</div>
                    <div className="sk-qty__unit">{getProductUnit(product)}</div>
                  </div>

                  <div className="sk-progress">
                    <div
                      className={`sk-progress__fill ${getFillClass(status)}`}
                      style={{ width: `${progressPercent}%` }}
                    />
                  </div>

                  <div className="sk-threshold">
                    Мин. остаток: {threshold} {getProductUnit(product)}
                  </div>
                </div>

                <div className="sk-date">
                  <div className="sk-label">Срок годности</div>

                  <div className="sk-date__value">
                    {formatDate(storage?.expiration_date)}
                  </div>
                </div>

                <div className="sk-status">
                  <div className={`sk-badge ${getBadgeClass(status)}`}>
                    {statusText}
                  </div>
                </div>

                <div className="sk-actions">
                  <button
                    className="sk-action-btn"
                    title="Ручная инвентаризация"
                    onClick={() => openEdit(product)}
                  >
                    <IconSettings /> Изменить
                  </button>
                </div>
              </div>
            );
          })
        )}
      </div>

      {showModal && editingProduct && (
        <div className="sk-overlay" onClick={() => setShowModal(false)}>
          <div className="sk-modal" onClick={(e) => e.stopPropagation()}>
            <div className="sk-modal__header">
              <h3>Инвентаризация склада</h3>

              <p>
                Ручная корректировка остатков для:{' '}
                <strong>{editingProduct.name}</strong>
              </p>
            </div>

            <div className="sk-warning">
              Используйте ручную корректировку только для инвентаризации. Для
              поступления товара используйте подтверждение накладной.
            </div>

            <div className="sk-form">
              <div className="sk-field sk-field--full">
                <label>Фактический остаток ({getProductUnit(editingProduct)})</label>

                <input
                  className="sk-input"
                  type="number"
                  min="0"
                  value={form.quantity}
                  onChange={(e) =>
                    setForm({ ...form, quantity: e.target.value })
                  }
                />
              </div>

              <div className="sk-field sk-field--full">
                <label>Годен до</label>

                <input
                  className="sk-input"
                  type="date"
                  value={form.expiration}
                  onChange={(e) =>
                    setForm({ ...form, expiration: e.target.value })
                  }
                />
              </div>
            </div>

            <div className="sk-modal__actions">
              <button
                className="sk-btn sk-btn--secondary"
                onClick={() => setShowModal(false)}
                disabled={saving}
              >
                Отмена
              </button>

              <button
                className="sk-btn sk-btn--primary"
                onClick={handleSave}
                disabled={saving}
              >
                {saving ? 'Сохранение...' : 'Сохранить'}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};