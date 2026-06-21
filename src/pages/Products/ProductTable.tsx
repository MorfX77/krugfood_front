import React, { useRef, useState } from 'react';

import type { Product } from '../../types';
import { productsApi } from '../../api';
import { useFeedback } from '../../components/shared/feedback/FeedbackProvider';

import './Products.css';

interface Props {
  products: Product[];
  onEdit: (product: Product) => void;
  onDelete: (id: number) => void;
  onAdd: () => void;
  onRefresh: () => void;
}

export const ProductTable: React.FC<Props> = ({
  products,
  onEdit,
  onDelete,
  onAdd,
  onRefresh,
}) => {
  const fileInputRef = useRef<HTMLInputElement>(null);
  const [showTemplateMenu, setShowTemplateMenu] = useState(false);

  const { toast, confirm } = useFeedback();

  const handleDelete = async (product: Product) => {
    const ok = await confirm({
      title: 'Удаление товара',
      message: `Удалить "${product.name}"?`,
      confirmText: 'Удалить',
      cancelText: 'Отмена',
      danger: true,
    });

    if (!ok) return;
    onDelete(product.pk_product);
  };

  const handleToggleSale = async (product: Product) => {
    try {
      await productsApi.toggleSale(product.pk_product);
      onRefresh();
      toast.success('Статус продажи обновлён');
    } catch {
      toast.error('Ошибка переключения статуса');
    }
  };

  const handleImport = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    try {
      const result = await productsApi.importCSV(file);
      toast.success(
        `${result.message}\nОшибки: ${result.errors?.length || 0}`,
        'Импорт завершён'
      );
      onRefresh();
    } catch (err: any) {
      toast.error(
        `Ошибка импорта: ${err.response?.data?.message || 'Неизвестная ошибка'}`
      );
    } finally {
      e.target.value = '';
    }
  };

  const downloadCSV = () => {
    const headers = ['Название', 'Цена', 'Категория', 'Крит. запас', 'on_sale', 'manufacture'];
    const example = ['Пример: Пицца Маргарита', '500', 'Пиццы', '10', '1', '1'];
    const csvContent = '\uFEFF' + [headers.join(','), example.join(',')].join('\n');

    const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');

    link.setAttribute('href', url);
    link.setAttribute('download', 'product_import_template.csv');
    link.style.visibility = 'hidden';

    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);

    setShowTemplateMenu(false);
    toast.info('CSV-шаблон скачан');
  };

  const downloadExcel = async () => {
    try {
      const XLSX = await import('xlsx');

      const templateData = [
        {
          Название: 'Пример: Пицца Маргарита',
          Цена: 500,
          Категория: 'Пиццы',
          'Крит. запас': 10,
          on_sale: 1,
          manufacture: 1,
        },
      ];

      const wb = XLSX.utils.book_new();
      const ws = XLSX.utils.json_to_sheet(templateData);

      XLSX.utils.book_append_sheet(wb, ws, 'Шаблон импорта');
      XLSX.writeFile(wb, 'product_import_template.xlsx');

      setShowTemplateMenu(false);
      toast.info('Excel-шаблон скачан');
    } catch (e) {
      console.error(e);
      toast.error('Библиотека xlsx не найдена. Выполните: npm install xlsx');
    }
  };

  const getCategoryName = (p: Product) =>
    p.categories && p.categories.length > 0
      ? p.categories.map((c) => c.name).join(', ')
      : 'Без категории';

  const isPizza = (p: Product) => p.pizzaPrices && p.pizzaPrices.length > 0;

  const getPriceDisplay = (p: Product) => {
    if (isPizza(p) && p.pizzaPrices!.length > 0) {
      const prices = p.pizzaPrices!.map((pp) => pp.price_by_size).sort((a, b) => a - b);
      if (prices.length === 1) return `${prices[0]} ₽`;
      return `${prices[0]}–${prices[prices.length - 1]} ₽`;
    }
    return p.price ? `${p.price} ₽` : '—';
  };

  const getCriticalStockDisplay = (p: Product) => {
    if (p.critical_stock === undefined || p.critical_stock === null) return '—';
    return `${p.critical_stock} ${p.unit?.name || ''}`.trim();
  };

  const getSizeDisplay = (p: Product) => {
    if (!isPizza(p)) return '—';
    return p.pizzaPrices!
      .map((pp) => `${pp.pizzaSize?.size_name || '?'}`)
      .join(', ');
  };

  return (
    <div className="pr-table-card">
      <div className="pr-table-topbar">
        <button className="pr-btn-add" onClick={onAdd}>
          <span className="pr-btn-add__plus">+</span> Добавить новый продукт
        </button>

        <div className="pr-import-actions">
          <div className="pr-dropdown">
            <button
              className="pr-btn-secondary"
              onClick={() => setShowTemplateMenu(!showTemplateMenu)}
            >
              📄 Шаблон {showTemplateMenu ? '▲' : '▼'}
            </button>

            {showTemplateMenu && (
              <div className="pr-dropdown-menu">
                <div className="pr-dropdown-item" onClick={downloadCSV}>
                  <span>📥 Скачать CSV</span>
                  <small>Быстро и просто</small>
                </div>
                <div className="pr-dropdown-item" onClick={downloadExcel}>
                  <span>📊 Скачать Excel (.xlsx)</span>
                  <small>Удобно для работы</small>
                </div>
              </div>
            )}
          </div>

          <input
            type="file"
            ref={fileInputRef}
            onChange={handleImport}
            accept=".csv, .xlsx, .xls"
            style={{ display: 'none' }}
          />

          <button
            className="pr-btn-primary"
            onClick={() => fileInputRef.current?.click()}
          >
            📥 Импорт CSV/Excel
          </button>
        </div>
      </div>

      <div className="pr-table-wrap">
        <table className="pr-table">
          <thead>
            <tr>
              <th style={{ width: '28%' }}>Название / Категория</th>
              <th>Цена</th>
              <th style={{ textAlign: 'center' }}>Крит. запас</th>
              <th>Продажа</th>
              <th>Произв.</th>
              <th>Размеры</th>
              <th style={{ width: '90px' }} />
            </tr>
          </thead>

          <tbody>
            {products.length === 0 ? (
              <tr className="pr-table--empty">
                <td colSpan={7}>Продуктов пока нет</td>
              </tr>
            ) : (
              products.map((product) => (
                <tr key={product.pk_product}>
                  <td>
                    <div className="pr-product-cell">
                      {product.image ? (
                        <img
                          src={product.image}
                          alt={product.name}
                          className="pr-product-thumb"
                        />
                      ) : (
                        <div className="pr-product-thumb-placeholder">Нет фото</div>
                      )}

                      <div className="pr-product-info">
                        <span className="pr-product-name">{product.name}</span>
                        <span className="pr-product-category">{getCategoryName(product)}</span>
                        {product.description && (
                          <span className="pr-product-description">{product.description}</span>
                        )}
                      </div>
                    </div>
                  </td>

                  <td>{getPriceDisplay(product)}</td>

                  <td style={{ textAlign: 'center', fontWeight: 500 }}>
                    {getCriticalStockDisplay(product)}
                  </td>

                  <td>
                    <span
                      className={`pr-badge ${product.on_sale ? 'pr-badge-green' : 'pr-badge-red'} pr-badge--clickable`}
                      onClick={() => handleToggleSale(product)}
                      title="Нажмите для переключения"
                    >
                      {product.on_sale ? 'Да' : 'Нет'}
                    </span>
                  </td>

                  <td>
                    <span className={`pr-badge ${product.manufacture ? 'pr-badge-green' : 'pr-badge-gray'}`}>
                      {product.manufacture ? 'Да' : 'Нет'}
                    </span>
                  </td>

                  <td>{getSizeDisplay(product)}</td>

                  <td>
                    <div className="pr-actions">
                      <button
                        className="pr-action-btn pr-action-btn--edit"
                        onClick={() => onEdit(product)}
                        title="Редактировать"
                      >
                        ✏️
                      </button>
                      <button
                        className="pr-action-btn pr-action-btn--del"
                        onClick={() => handleDelete(product)}
                        title="Удалить"
                      >
                        🗑️
                      </button>
                    </div>
                  </td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
};