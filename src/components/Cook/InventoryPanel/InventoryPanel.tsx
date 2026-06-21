import { useState, useEffect } from 'react';
import $api from '../../../api/clientAxios';
import { Loader2, Clock, AlertTriangle } from 'lucide-react';
import type { StorageItem } from '../../../types/models';

const InventoryPanel: React.FC = () => {
  const [storages, setStorages] = useState<StorageItem[]>([]);
  const [loading, setLoading] = useState(true);

  const fetchInventory = async () => {
    try {
      const response = await $api.get('/storages');
      setStorages(response.data.storages || []);
    } catch (err) {
      console.error('Ошибка загрузки склада', err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchInventory();
    const interval = setInterval(fetchInventory, 15000);
    return () => clearInterval(interval);
  }, []);

  const displayQuantity = (item: StorageItem) => {
    const unitId = item.fk_unit;
    const unitName = item.fk_unit_unit?.name || '';
    const quantity = item.quantity_in_stock;
    let unitDisplay = '';
    switch (unitId) {
      case 1:
        unitDisplay = unitName || 'кг';
        break;
      case 2:
        unitDisplay = unitName || 'г';
        break;
      case 3:
        unitDisplay = unitName || 'мл';
        break;
      case 4:
        unitDisplay = unitName || 'л';
        break;
      case 5:
        unitDisplay = unitName || 'шт';
        break;
      default:
        unitDisplay = unitName || 'ед.';
    }
    if (unitId === 2 && quantity >= 1000) {
      return `${(quantity / 1000).toFixed(1)} кг`;
    }
    if (unitId === 3 && quantity >= 1000) {
      return `${(quantity / 1000).toFixed(1)} л`;
    }
    return `${quantity} ${unitDisplay}`;
  };
  const isCritical = (item: StorageItem): boolean => {
    const unitId = item.fk_unit;
    const quantity = item.quantity_in_stock;
    const criticalStock = item.fk_product_product?.critical_stock || 0;
    if (unitId === 5) {
      return quantity < (criticalStock || 50);
    }
    let quantityInKg = quantity;
    if (unitId === 2) quantityInKg = quantity / 1000;
    if (unitId === 3) quantityInKg = quantity / 1000;
    return quantityInKg < (criticalStock || 3);
  };
  const criticalItems = storages.filter(isCritical);
  const normalItems = storages.filter(item => !isCritical(item));
  const today = new Date();
  const getExpirationStatus = (expirationDate: string) => {
    const expDate = new Date(expirationDate);
    const diffTime = expDate.getTime() - today.getTime();
    const diffDays = Math.ceil(diffTime / (1000 * 60 * 60 * 24));
    return { daysLeft: diffDays, isExpired: diffDays <= 0, isExpiringSoon: diffDays > 0 && diffDays <= 3 };
  };
  const renderExpirationInfo = (item: StorageItem) => {
    if (!item.expiration_date) return null;
    const { daysLeft, isExpired, isExpiringSoon } = getExpirationStatus(item.expiration_date);
    if (isExpired) {
      return (
        <div className="expiration-warning expired">
          <Clock size={14} />
          <span>Срок годности истёк!</span>
        </div>
      );
    }
    if (isExpiringSoon) {
      return (
        <div className="expiration-warning expiring-soon">
          <Clock size={14} />
          <span>Истекает через {daysLeft} дн.</span>
        </div>
      );
    }
    return null;
  };

  const renderItem = (item: StorageItem) => (
    <article key={item.pk_storage} className="inventory-item">
      <div className="item-info">
        <h3>{item.fk_product_product?.name || 'Неизвестный продукт'}</h3>
        <p>Срок годности: {item.expiration_date ? new Date(item.expiration_date).toLocaleDateString('ru-RU') : 'не указан'}</p>
        {renderExpirationInfo(item)}
      </div>
      <div className="item-stock">
        <span>{item.quantity_display || `${item.quantity_in_stock} ${item.fk_unit_unit?.name || 'ед.'}`}</span>
      </div>
    </article>
  );

  if (loading) {
    return (
      <div className="cook-loading">
        <Loader2 size={32} className="animate-spin" />
        <p>Загрузка остатков...</p>
      </div>
    );
  }

  return (
    <div className="inventory-panel">
      <div className="inventory-header">
        <h1>Наличие ингредиентов</h1>
        <p>Отслеживание остатков на складе</p>
      </div>

      {criticalItems.length > 0 && (
        <section className="inventory-section critical">
          <div className="section-header">
            <h2>
              <AlertTriangle size={20} style={{ marginRight: '0.5rem', color: '#EF4444' }} />
              Критически низкие запасы
            </h2>
            <span className="badge">{criticalItems.length} позиций</span>
          </div>
          <div className="inventory-list">
            {criticalItems.map(renderItem)}
          </div>
        </section>
      )}

      <section className="inventory-section">
        <div className="section-header">
          <h2>Все ингредиенты</h2>
        </div>
        {normalItems.length === 0 && criticalItems.length === 0 ? (
          <p className="empty">Нет данных о запасах</p>
        ) : (
          <div className="inventory-list">
            {normalItems.map(renderItem)}
          </div>
        )}
      </section>
    </div>
  );
};

export default InventoryPanel;