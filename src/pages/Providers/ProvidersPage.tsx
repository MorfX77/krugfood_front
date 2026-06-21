import React, { useEffect, useMemo, useState } from 'react';

import type {
  Product,
  Shipment,
  Invoice,
  CreateProviderData,
} from '../../types';

import { providersApi, productsApi, shipmentsApi, invoicesApi } from '../../api';
import type { ProviderWithProducts, ProviderPayload } from '../../api/providers.api';

import { useFeedback } from '../../components/shared/feedback/FeedbackProvider';

import './Providers.css';

const FALLBACK_UNITS = [
  { id: 1, name: 'шт' },
  { id: 2, name: 'кг' },
  { id: 3, name: 'л' },
  { id: 4, name: 'упак' },
  { id: 5, name: 'шт' },
];

type InvoiceStatus = 'ordered' | 'confirmed' | string;

type InvoiceView = Invoice & {
  fk_providers?: number;
  status?: InvoiceStatus;
  date?: string;
  confirmed_at?: string | null;
};

type OrderLine = {
  id: string;
  fk_product: string;
  count: string;
  fk_unit: string;
};

const createOrderLine = (): OrderLine => ({
  id: `${Date.now()}-${Math.random()}`,
  fk_product: '',
  count: '',
  fk_unit: '',
});

const IconTruck = () => (
  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round">
    <path d="M10 17h4V5H2v12h3" />
    <path d="M14 17h1" />
    <path d="M14 8h4l4 4v5h-3" />
    <circle cx="7.5" cy="17.5" r="2.5" />
    <circle cx="17.5" cy="17.5" r="2.5" />
  </svg>
);

const IconBox = () => (
  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round">
    <path d="M21 16V8a2 2 0 0 0-1-1.73l-7-4a2 2 0 0 0-2 0l-7 4A2 2 0 0 0 3 8v8a2 2 0 0 0 1 1.73l7 4a2 2 0 0 0 2 0l7-4A2 2 0 0 0 21 16z" />
    <polyline points="3.27 6.96 12 12.01 20.73 6.96" />
    <line x1="12" y1="22.08" x2="12" y2="12" />
  </svg>
);

const IconReceipt = () => (
  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round">
    <path d="M4 2v20l3-2 3 2 3-2 3 2 3-2 3 2V2l-3 2-3-2-3 2-3-2-3 2Z" />
    <line x1="8" y1="10" x2="16" y2="10" />
    <line x1="8" y1="14" x2="13" y2="14" />
  </svg>
);

const IconClock = () => (
  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round">
    <circle cx="12" cy="12" r="10" />
    <polyline points="12 6 12 12 16 14" />
  </svg>
);

const IconCheck = () => (
  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round">
    <path d="M22 11.08V12a10 10 0 1 1-5.93-9.14" />
    <polyline points="22 4 12 14.01 9 11.01" />
  </svg>
);

const IconPlus = () => (
  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.3" strokeLinecap="round" strokeLinejoin="round">
    <line x1="12" y1="5" x2="12" y2="19" />
    <line x1="5" y1="12" x2="19" y2="12" />
  </svg>
);

const getProviderIdFromInvoice = (invoice: InvoiceView): number => {
  return Number((invoice as any).fk_provider || invoice.fk_providers || 0);
};

const getInvoiceStatus = (invoice: InvoiceView): InvoiceStatus => {
  return invoice.status || 'ordered';
};

const isInvoiceConfirmed = (invoice: InvoiceView): boolean => {
  return getInvoiceStatus(invoice) === 'confirmed';
};

const getInvoiceDate = (invoice: InvoiceView): string => {
  const raw = invoice.date || (invoice as any).invoice_date || '';

  if (!raw) return '—';

  try {
    return new Date(raw).toLocaleDateString('ru-RU');
  } catch {
    return String(raw);
  }
};

const getProductUnitId = (product?: Product | null): number => {
  return Number((product as any)?.fk_unit || (product as any)?.unit?.pk_unit || 1);
};

const getProductUnitName = (product?: Product | null): string => {
  const unitName = (product as any)?.unit?.name;
  if (unitName) return unitName;

  const unitId = getProductUnitId(product);
  return FALLBACK_UNITS.find((u) => u.id === unitId)?.name || 'ед.';
};

export const ProvidersPage: React.FC = () => {
  const { toast, confirm } = useFeedback();

  const [providers, setProviders] = useState<ProviderWithProducts[]>([]);
  const [products, setProducts] = useState<Product[]>([]);
  const [shipments, setShipments] = useState<Shipment[]>([]);
  const [invoices, setInvoices] = useState<InvoiceView[]>([]);
  const [loading, setLoading] = useState(true);

  const [search, setSearch] = useState('');

  const [showForm, setShowForm] = useState(false);
  const [editing, setEditing] = useState<ProviderWithProducts | null>(null);

  const [form, setForm] = useState<CreateProviderData>({
    name: '',
    contact_phone: '',
    email: '',
  });

  const [selectedProviderProductIds, setSelectedProviderProductIds] = useState<number[]>([]);

  const [showOrder, setShowOrder] = useState(false);
  const [orderTarget, setOrderTarget] = useState<ProviderWithProducts | null>(null);
  const [orderLines, setOrderLines] = useState<OrderLine[]>([createOrderLine()]);

  const [showHistory, setShowHistory] = useState(false);
  const [historyTarget, setHistoryTarget] = useState<ProviderWithProducts | null>(null);

  const [actionLoading, setActionLoading] = useState(false);

  useEffect(() => {
    loadData();
  }, []);

  const loadData = async () => {
    setLoading(true);

    try {
      const [p, prod, sh, inv] = await Promise.all([
        providersApi.getAll().catch(() => []),
        productsApi.getAll().catch(() => []),
        shipmentsApi.getAll().catch(() => []),
        invoicesApi.getAll().catch(() => []),
      ]);

      setProviders(Array.isArray(p) ? (p as ProviderWithProducts[]) : []);
      setProducts(Array.isArray(prod) ? prod : []);
      setShipments(Array.isArray(sh) ? sh : []);
      setInvoices(Array.isArray(inv) ? (inv as InvoiceView[]) : []);
    } catch (e) {
      console.error('Ошибка загрузки данных поставщиков:', e);
      toast.error('Не удалось загрузить поставщиков и накладные');
    } finally {
      setLoading(false);
    }
  };

  const purchasableProducts = useMemo(() => {
    return products.filter((product) => Number(product.manufacture) === 1);
  }, [products]);

  const filteredProviders = useMemo(() => {
    return providers.filter((provider) => {
      if (!search.trim()) return true;
      return provider.name?.toLowerCase().includes(search.toLowerCase());
    });
  }, [providers, search]);

  const providerInvoicesList = (providerId: number): InvoiceView[] => {
    return invoices.filter((invoice) => getProviderIdFromInvoice(invoice) === Number(providerId));
  };

  const providerShipmentsList = (providerId: number): Shipment[] => {
    const invoiceIds = providerInvoicesList(providerId).map((invoice) => invoice.pk_invoice);
    return shipments.filter((shipment) => invoiceIds.includes(shipment.fk_invoice));
  };

  const getProviderProducts = (provider: ProviderWithProducts): Product[] => {
    if (provider.products && provider.products.length > 0) {
      return provider.products;
    }

    const providerShipments = providerShipmentsList(provider.pk_provider);
    const productIds = [...new Set(providerShipments.map((shipment) => shipment.fk_product))];

    return products.filter((product) => productIds.includes(product.pk_product));
  };

  const orderableProviderProducts = useMemo(() => {
    if (!orderTarget) return [];

    return getProviderProducts(orderTarget).filter(
      (product) => Number(product.manufacture) === 1
    );
  }, [orderTarget, providers, products, shipments, invoices]);

  const productName = (productId: number): string => {
    return products.find((product) => product.pk_product === productId)?.name || `#${productId}`;
  };

  const unitNameById = (unitId?: number): string => {
    return FALLBACK_UNITS.find((unit) => unit.id === Number(unitId))?.name || 'ед.';
  };

  const getLineProduct = (line: OrderLine): Product | null => {
    return (
      orderableProviderProducts.find(
        (product) => Number(product.pk_product) === Number(line.fk_product)
      ) || null
    );
  };

  const openAdd = () => {
    setEditing(null);
    setForm({
      name: '',
      contact_phone: '',
      email: '',
    });
    setSelectedProviderProductIds([]);
    setShowForm(true);
  };

  const openEdit = (provider: ProviderWithProducts) => {
    setEditing(provider);

    setForm({
      name: provider.name || '',
      contact_phone: provider.contact_phone || '',
      email: provider.email || '',
    });

    setSelectedProviderProductIds(
      (provider.products || []).map((product) => Number(product.pk_product))
    );

    setShowForm(true);
  };

  const toggleProviderProduct = (productId: number) => {
    setSelectedProviderProductIds((prev) => {
      if (prev.includes(productId)) {
        return prev.filter((id) => id !== productId);
      }
      return [...prev, productId];
    });
  };

  const saveProvider = async () => {
    if (!form.name.trim()) {
      toast.warning('Введите название поставщика');
      return;
    }

    try {
      setActionLoading(true);

      const payload: ProviderPayload = {
        ...form,
        product_ids: selectedProviderProductIds,
      };

      if (editing) {
        await providersApi.update(editing.pk_provider, payload);
        toast.success('Поставщик успешно обновлён');
      } else {
        await providersApi.create(payload);
        toast.success('Поставщик успешно создан');
      }

      setShowForm(false);
      await loadData();
    } catch (e: any) {
      console.error('Ошибка сохранения поставщика:', e);
      toast.error(e.response?.data?.message || e.message || 'Ошибка сохранения поставщика');
    } finally {
      setActionLoading(false);
    }
  };

  const deleteProvider = async (providerId: number) => {
    const ok = await confirm({
      title: 'Удаление поставщика',
      message: 'Удалить поставщика?\nЭто действие нельзя отменить.',
      confirmText: 'Удалить',
      cancelText: 'Отмена',
      danger: true,
    });

    if (!ok) return;

    try {
      setActionLoading(true);
      await providersApi.delete(providerId);
      await loadData();
      toast.success('Поставщик удалён');
    } catch (e: any) {
      console.error('Ошибка удаления поставщика:', e);
      toast.error(e.response?.data?.message || e.message || 'Ошибка удаления поставщика');
    } finally {
      setActionLoading(false);
    }
  };

  const openOrder = (provider: ProviderWithProducts) => {
    setOrderTarget(provider);
    setOrderLines([createOrderLine()]);
    setShowOrder(true);
  };

  const addOrderLine = () => {
    setOrderLines((prev) => [...prev, createOrderLine()]);
  };

  const removeOrderLine = (lineId: string) => {
    setOrderLines((prev) => {
      const next = prev.filter((line) => line.id !== lineId);
      return next.length > 0 ? next : [createOrderLine()];
    });
  };

  const updateOrderLineProduct = (lineId: string, productId: string) => {
    const selectedProduct =
      orderableProviderProducts.find(
        (product) => String(product.pk_product) === productId
      ) || null;

    setOrderLines((prev) =>
      prev.map((line) =>
        line.id === lineId
          ? {
              ...line,
              fk_product: productId,
              fk_unit: selectedProduct ? String(getProductUnitId(selectedProduct)) : '',
            }
          : line
      )
    );
  };

  const updateOrderLineCount = (lineId: string, value: string) => {
    setOrderLines((prev) =>
      prev.map((line) =>
        line.id === lineId
          ? {
              ...line,
              count: value,
            }
          : line
      )
    );
  };

  const submitOrder = async () => {
    if (!orderTarget) return;

    if (orderableProviderProducts.length === 0) {
      toast.warning('У поставщика не указаны товары для поставки');
      return;
    }

    const incompleteLine = orderLines.find(
      (line) => line.fk_product && (!line.count || Number(line.count) <= 0)
    );

    if (incompleteLine) {
      toast.warning('Для выбранных товаров укажите корректное количество');
      return;
    }

    const validLines = orderLines
      .filter((line) => line.fk_product && line.count && Number(line.count) > 0)
      .map((line) => {
        const product = getLineProduct(line);
        return { line, product };
      })
      .filter((item) => item.product);

    if (validLines.length === 0) {
      toast.warning('Добавьте хотя бы одну позицию в заказ');
      return;
    }

    const grouped = new Map<number, { fk_product: number; fk_unit: number; count: number }>();

    for (const item of validLines) {
      const product = item.product as Product;
      const productId = Number(product.pk_product);
      const count = Number(item.line.count);
      const fk_unit = getProductUnitId(product);

      if (grouped.has(productId)) {
        grouped.get(productId)!.count += count;
      } else {
        grouped.set(productId, {
          fk_product: productId,
          fk_unit,
          count,
        });
      }
    }

    const shipmentItems = [...grouped.values()];
    let createdInvoiceId: number | null = null;

    try {
      setActionLoading(true);

      const providerId = orderTarget.pk_provider;
      const today = new Date().toISOString().split('T')[0];

      const invoicePayload = {
        fk_provider: providerId,
        fk_providers: providerId,
        date: today,
        status: 'ordered',
      };

      const createdInvoice = await invoicesApi.create(invoicePayload as any);
      createdInvoiceId = createdInvoice.pk_invoice;

      for (const item of shipmentItems) {
        await shipmentsApi.create({
          count: Number(item.count),
          fk_product: Number(item.fk_product),
          fk_invoice: Number(createdInvoiceId),
          fk_unit: Number(item.fk_unit),
        });
      }

      toast.success(
        `Накладная №${createdInvoiceId} создана. Позиций: ${shipmentItems.length}.`
      );

      setShowOrder(false);
      await loadData();
    } catch (e: any) {
      console.error('Ошибка оформления накладной:', e);

      if (createdInvoiceId) {
        try {
          await invoicesApi.delete(createdInvoiceId);
        } catch (rollbackError) {
          console.error('Не удалось откатить накладную:', rollbackError);
        }
      }

      toast.error(
        e.response?.data?.message || e.message || 'Ошибка при оформлении документа'
      );
    } finally {
      setActionLoading(false);
    }
  };

  const confirmInvoice = async (invoiceId: number) => {
    const ok = await confirm({
      title: 'Приёмка накладной',
      message:
        `Принять накладную №${invoiceId} на склад?\n` +
        `Остатки будут увеличены автоматически по всем позициям накладной.`,
      confirmText: 'Принять',
      cancelText: 'Отмена',
    });

    if (!ok) return;

    try {
      setActionLoading(true);

      await invoicesApi.confirm(invoiceId);
      await loadData();

      toast.success(`Накладная №${invoiceId} принята. Склад пополнен.`);
    } catch (e: any) {
      console.error('Ошибка подтверждения накладной:', e);
      toast.error(
        e.response?.data?.message || e.message || 'Ошибка при подтверждении накладной'
      );
    } finally {
      setActionLoading(false);
    }
  };

  const openHistory = (provider: ProviderWithProducts) => {
    setHistoryTarget(provider);
    setShowHistory(true);
  };

  const totalInvoices = invoices.length;
  const orderedInvoices = invoices.filter((invoice) => !isInvoiceConfirmed(invoice)).length;
  const confirmedInvoices = invoices.filter((invoice) => isInvoiceConfirmed(invoice)).length;

  if (loading) {
    return <div className="pv-loading">Загрузка поставщиков...</div>;
  }

  return (
    <div className="pv-page">
      <div className="pv-header">
        <div>
          <h1 className="pv-header__title">Поставщики и закупки</h1>
          <p className="pv-header__subtitle">
            Управление поставщиками, их товарами, накладными и приёмкой на склад
          </p>
        </div>

        <button className="pv-header__action" onClick={openAdd}>
          <IconPlus />
          Новый контрагент
        </button>
      </div>

      <div className="pv-metrics">
        <div className="pv-metric pv-metric--blue">
          <span className="pv-metric__accent" />
          <span className="pv-metric__watermark">
            <IconTruck />
          </span>
          <span className="pv-metric__label">Контрагентов</span>
          <span className="pv-metric__value">{providers.length}</span>
          <span className="pv-metric__badge">активные поставщики</span>
        </div>

        <div className="pv-metric pv-metric--green">
          <span className="pv-metric__accent" />
          <span className="pv-metric__watermark">
            <IconBox />
          </span>
          <span className="pv-metric__label">Видов сырья</span>
          <span className="pv-metric__value">{purchasableProducts.length}</span>
          <span className="pv-metric__badge">доступно к закупке</span>
        </div>

        <div className="pv-metric pv-metric--purple">
          <span className="pv-metric__accent" />
          <span className="pv-metric__watermark">
            <IconReceipt />
          </span>
          <span className="pv-metric__label">Всего накладных</span>
          <span className="pv-metric__value">{totalInvoices}</span>
          <span className="pv-metric__badge">за весь период</span>
        </div>

        <div className="pv-metric pv-metric--orange">
          <span className="pv-metric__accent" />
          <span className="pv-metric__watermark">
            <IconClock />
          </span>
          <span className="pv-metric__label">Ожидают приёмки</span>
          <span className="pv-metric__value">{orderedInvoices}</span>
          <span className="pv-metric__badge">нужно принять</span>
        </div>

        <div className="pv-metric pv-metric--green">
          <span className="pv-metric__accent" />
          <span className="pv-metric__watermark">
            <IconCheck />
          </span>
          <span className="pv-metric__label">Приняты на склад</span>
          <span className="pv-metric__value">{confirmedInvoices}</span>
          <span className="pv-metric__badge">склад пополнен</span>
        </div>
      </div>

      <div className="pv-card">
        <div className="pv-card__top">
          <div>
            <h2 className="pv-card__title">Реестр поставщиков</h2>
            <p className="pv-card__subtitle">
              Указывайте товары поставщика и оформляйте закупки одной накладной
            </p>
          </div>

          <input
            className="pv-search"
            placeholder="Поиск по названию поставщика…"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
          />
        </div>

        <div className="pv-table-wrap">
          <table className="pv-table">
            <thead>
              <tr>
                <th>ID</th>
                <th>Контрагент</th>
                <th>Телефон</th>
                <th>Email</th>
                <th>Поставляемые товары</th>
                <th>Накладные</th>
                <th className="pv-table__actions">Действия</th>
              </tr>
            </thead>

            <tbody>
              {filteredProviders.length === 0 ? (
                <tr>
                  <td colSpan={7}>
                    <div className="pv-empty">Поставщиков не найдено</div>
                  </td>
                </tr>
              ) : (
                filteredProviders.map((provider) => {
                  const providerProducts = getProviderProducts(provider);
                  const invoicesList = providerInvoicesList(provider.pk_provider);
                  const waitingCount = invoicesList.filter((invoice) => !isInvoiceConfirmed(invoice)).length;
                  const canOrder = providerProducts.length > 0;

                  return (
                    <tr key={provider.pk_provider}>
                      <td>#{provider.pk_provider}</td>

                      <td>
                        <div className="pv-provider-name">{provider.name}</div>
                      </td>

                      <td>{provider.contact_phone || '—'}</td>

                      <td>{provider.email || '—'}</td>

                      <td>
                        <div className="pv-tags">
                          {providerProducts.length > 0 ? (
                            <>
                              {providerProducts.slice(0, 3).map((product) => (
                                <span key={product.pk_product} className="pv-badge pv-badge--green">
                                  {product.name}
                                </span>
                              ))}

                              {providerProducts.length > 3 && (
                                <span className="pv-badge pv-badge--gray">
                                  +{providerProducts.length - 3}
                                </span>
                              )}
                            </>
                          ) : (
                            <span className="pv-badge pv-badge--gray">
                              Не указаны
                            </span>
                          )}
                        </div>
                      </td>

                      <td>
                        <div className="pv-invoice-cell">
                          <button
                            className={`pv-badge pv-badge--button ${
                              invoicesList.length > 0 ? 'pv-badge--blue' : 'pv-badge--gray'
                            }`}
                            onClick={() => openHistory(provider)}
                            title="Посмотреть накладные"
                          >
                            {invoicesList.length} шт.
                          </button>

                          {waitingCount > 0 && (
                            <span
                              className="pv-badge pv-badge--orange"
                              title="Есть накладные, ожидающие приёмки"
                            >
                              ждут: {waitingCount}
                            </span>
                          )}
                        </div>
                      </td>

                      <td className="pv-table__actions">
                        <button
                          className="pv-icon-btn"
                          title={
                            canOrder
                              ? 'Создать заказ поставщику'
                              : 'Сначала укажите товары, которые поставляет контрагент'
                          }
                          onClick={() => openOrder(provider)}
                          disabled={!canOrder}
                        >
                          📦
                        </button>

                        <button
                          className="pv-icon-btn"
                          title="Редактировать"
                          onClick={() => openEdit(provider)}
                        >
                          ✏️
                        </button>

                        <button
                          className="pv-icon-btn pv-icon-btn--danger"
                          title="Удалить"
                          onClick={() => deleteProvider(provider.pk_provider)}
                        >
                          🗑️
                        </button>
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>
      </div>

      {showOrder && orderTarget && (
        <div className="pv-overlay" onClick={() => setShowOrder(false)}>
          <div className="pv-modal pv-modal--wide" onClick={(e) => e.stopPropagation()}>
            <div className="pv-modal__header">
              <h3>Заказ сырья поставщику</h3>
              <p>
                Поставщик: <strong>{orderTarget.name}</strong>
              </p>
            </div>

            <div className="pv-alert pv-alert--info">
              Можно добавить несколько позиций. Все они будут оформлены в одну накладную.
              Склад пополнится автоматически после подтверждения приёмки.
            </div>

            {orderableProviderProducts.length === 0 ? (
              <div className="pv-note">
                У этого поставщика не указаны товары для поставки. Сначала откройте редактирование
                поставщика и отметьте, какие товары он продаёт.
              </div>
            ) : (
              <div className="pv-order-lines">
                {orderLines.map((line, index) => {
                  const lineProduct = getLineProduct(line);

                  return (
                    <div key={line.id} className="pv-order-line">
                      <div className="pv-order-line__top">
                        <span className="pv-order-line__index">Позиция {index + 1}</span>

                        <button
                          type="button"
                          className="pv-order-line__remove"
                          onClick={() => removeOrderLine(line.id)}
                          disabled={actionLoading}
                        >
                          ✕
                        </button>
                      </div>

                      <div className="pv-order-line__grid">
                        <div className="pv-form-field">
                          <label>Сырьё *</label>
                          <select
                            className="pv-input"
                            value={line.fk_product}
                            onChange={(e) => updateOrderLineProduct(line.id, e.target.value)}
                          >
                            <option value="">-- Выберите сырьё --</option>
                            {orderableProviderProducts.map((product) => (
                              <option key={product.pk_product} value={product.pk_product}>
                                {product.name}
                              </option>
                            ))}
                          </select>
                        </div>

                        <div className="pv-form-field">
                          <label>Количество *</label>
                          <input
                            className="pv-input"
                            type="number"
                            min="1"
                            value={line.count}
                            onChange={(e) => updateOrderLineCount(line.id, e.target.value)}
                            placeholder="Например: 10"
                          />
                        </div>

                        <div className="pv-form-field">
                          <label>Ед. измерения</label>
                          <input
                            className="pv-input"
                            value={lineProduct ? getProductUnitName(lineProduct) : 'Сначала выберите товар'}
                            readOnly
                          />
                        </div>
                      </div>
                    </div>
                  );
                })}

                <button
                  type="button"
                  className="pv-add-line"
                  onClick={addOrderLine}
                  disabled={actionLoading}
                >
                  + Добавить позицию
                </button>
              </div>
            )}

            <div className="pv-modal__actions">
              <button
                className="pv-btn pv-btn--secondary"
                onClick={() => setShowOrder(false)}
                disabled={actionLoading}
              >
                Отмена
              </button>

              <button
                className="pv-btn pv-btn--primary"
                onClick={submitOrder}
                disabled={actionLoading || orderableProviderProducts.length === 0}
              >
                {actionLoading ? 'Создание...' : 'Создать накладную'}
              </button>
            </div>
          </div>
        </div>
      )}

      {showHistory && historyTarget && (
        <div className="pv-overlay" onClick={() => setShowHistory(false)}>
          <div className="pv-modal pv-modal--wide" onClick={(e) => e.stopPropagation()}>
            <div className="pv-modal__header">
              <h3>Электронные накладные</h3>
              <p>
                Контрагент: <strong>{historyTarget.name}</strong>
              </p>
            </div>

            <div className="pv-history">
              {providerInvoicesList(historyTarget.pk_provider).length === 0 ? (
                <div className="pv-empty">Документов пока нет</div>
              ) : (
                providerInvoicesList(historyTarget.pk_provider).map((invoice) => {
                  const items = shipments.filter(
                    (shipment) => shipment.fk_invoice === invoice.pk_invoice
                  );

                  const confirmed = isInvoiceConfirmed(invoice);

                  return (
                    <div className="pv-invoice-card" key={invoice.pk_invoice}>
                      <div className="pv-invoice-card__header">
                        <div>
                          <h4>Товарная накладная № {invoice.pk_invoice}</h4>

                          <div className="pv-invoice-card__meta">
                            <span>от {getInvoiceDate(invoice)}</span>

                            {invoice.confirmed_at && (
                              <span>
                                принята: {new Date(invoice.confirmed_at).toLocaleDateString('ru-RU')}
                              </span>
                            )}
                          </div>
                        </div>

                        <div className="pv-invoice-card__actions">
                          {confirmed ? (
                            <span className="pv-badge pv-badge--green">
                              Принята на склад
                            </span>
                          ) : (
                            <span className="pv-badge pv-badge--orange">
                              Ожидает приёмки
                            </span>
                          )}

                          {!confirmed && (
                            <button
                              className="pv-btn pv-btn--success"
                              onClick={() => confirmInvoice(invoice.pk_invoice)}
                              disabled={actionLoading}
                              title="Принять товары по накладной на склад"
                            >
                              ✅ Принять
                            </button>
                          )}
                        </div>
                      </div>

                      <table className="pv-inner-table">
                        <thead>
                          <tr>
                            <th>Наименование сырья</th>
                            <th>Кол-во</th>
                            <th>Ед. изм.</th>
                          </tr>
                        </thead>

                        <tbody>
                          {items.length === 0 ? (
                            <tr>
                              <td colSpan={3}>
                                <div className="pv-empty pv-empty--small">
                                  Пустая накладная
                                </div>
                              </td>
                            </tr>
                          ) : (
                            items.map((shipment) => (
                              <tr key={shipment.pk_shipment}>
                                <td>
                                  {shipment.product?.name || productName(shipment.fk_product)}
                                </td>

                                <td>
                                  <strong>{shipment.count}</strong>
                                </td>

                                <td>
                                  {shipment.product
                                    ? getProductUnitName(shipment.product)
                                    : unitNameById(shipment.fk_unit)}
                                </td>
                              </tr>
                            ))
                          )}
                        </tbody>
                      </table>
                    </div>
                  );
                })
              )}
            </div>

            <div className="pv-modal__actions">
              <button
                className="pv-btn pv-btn--secondary"
                onClick={() => setShowHistory(false)}
              >
                Закрыть реестр
              </button>
            </div>
          </div>
        </div>
      )}

      {showForm && (
        <div className="pv-overlay" onClick={() => setShowForm(false)}>
          <div className="pv-modal pv-modal--wide" onClick={(e) => e.stopPropagation()}>
            <div className="pv-modal__header">
              <h3>{editing ? 'Редактировать контрагента' : 'Новый контрагент'}</h3>
              <p>
                {editing
                  ? 'Изменение данных поставщика и списка его товаров'
                  : 'Внесите данные поставщика и отметьте его товары'}
              </p>
            </div>

            <div className="pv-form-grid">
              <div className="pv-form-field pv-form-field--full">
                <label>Название *</label>
                <input
                  className="pv-input"
                  value={form.name}
                  onChange={(e) => setForm({ ...form, name: e.target.value })}
                  placeholder="ООО «Мясной Двор»"
                />
              </div>

              <div className="pv-form-field">
                <label>Телефон</label>
                <input
                  className="pv-input"
                  value={form.contact_phone}
                  onChange={(e) => setForm({ ...form, contact_phone: e.target.value })}
                  placeholder="+7 (999) 123-45-67"
                />
              </div>

              <div className="pv-form-field">
                <label>Email</label>
                <input
                  className="pv-input"
                  value={form.email}
                  onChange={(e) => setForm({ ...form, email: e.target.value })}
                  placeholder="zakaz@example.ru"
                />
              </div>

              <div className="pv-form-field pv-form-field--full">
                <label>Какие товары поставляет этот контрагент</label>

                <div className="pv-products-selector">
                  {purchasableProducts.length === 0 ? (
                    <div className="pv-note">
                      Нет товаров для закупки. Добавьте товар с признаком “На производстве”.
                    </div>
                  ) : (
                    <div className="pv-check-grid">
                      {purchasableProducts.map((product) => {
                        const checked = selectedProviderProductIds.includes(product.pk_product);

                        return (
                          <button
                            key={product.pk_product}
                            type="button"
                            className={`pv-check-item ${checked ? 'pv-check-item--active' : ''}`}
                            onClick={() => toggleProviderProduct(product.pk_product)}
                          >
                            <span className="pv-check-item__box">{checked ? '✓' : ''}</span>
                            <span className="pv-check-item__content">
                              <strong>{product.name}</strong>
                              <small>{getProductUnitName(product)}</small>
                            </span>
                          </button>
                        );
                      })}
                    </div>
                  )}
                </div>

                <div className="pv-form-help">
                  Отметьте товары, которые реально поставляет данный поставщик. Именно их потом можно
                  будет заказывать у него в одной накладной.
                </div>
              </div>
            </div>

            <div className="pv-modal__actions">
              <button
                className="pv-btn pv-btn--secondary"
                onClick={() => setShowForm(false)}
                disabled={actionLoading}
              >
                Отмена
              </button>

              <button
                className="pv-btn pv-btn--primary"
                onClick={saveProvider}
                disabled={actionLoading || !form.name.trim()}
              >
                {actionLoading ? 'Сохранение...' : editing ? 'Сохранить' : 'Добавить'}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};