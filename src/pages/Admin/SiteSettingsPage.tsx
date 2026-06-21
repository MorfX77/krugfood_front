import React, { useEffect, useState } from 'react';
import { siteSettingsApi, type SiteSettings } from '../../api/siteSettings.api';
import './SiteSettings.css';

/* ═══════════════════════════════════════════
   Профессиональные SVG иконки
   ═══════════════════════════════════════════ */
const ICONS = {
  info: (
    <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
      <rect x="3" y="3" width="18" height="18" rx="2" ry="2" />
      <line x1="9" y1="3" x2="9" y2="21" />
      <line x1="15" y1="3" x2="15" y2="21" />
      <line x1="3" y1="9" x2="21" y2="9" />
      <line x1="3" y1="15" x2="21" y2="15" />
    </svg>
  ),
  finance: (
    <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
      <line x1="12" y1="1" x2="12" y2="23" />
      <path d="M17 5H9.5a3.5 3.5 0 0 0 0 7h5a3.5 3.5 0 0 1 0 7H6" />
    </svg>
  ),
  time: (
    <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
      <circle cx="12" cy="12" r="10" />
      <polyline points="12 6 12 12 16 14" />
    </svg>
  ),
  geo: (
    <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
      <path d="M21 10c0 7-9 13-9 13s-9-6-9-13a9 9 0 0 1 18 0z" />
      <circle cx="12" cy="10" r="3" />
    </svg>
  ),
};

export const SiteSettingsPage: React.FC = () => {
  const [settings, setSettings] = useState<SiteSettings | null>(null);
  const [loading, setLoading] = useState(true);
  const [updating, setUpdating] = useState(false);
  const [message, setMessage] = useState<{ type: 'success' | 'error'; text: string } | null>(null);

  useEffect(() => {
    loadSettings();
  }, []);

  const loadSettings = async () => {
    try {
      const data = await siteSettingsApi.getSettings();
      setSettings(data);
    } catch (err) {
      setMessage({ type: 'error', text: 'Не удалось загрузить настройки' });
    } finally {
      setLoading(false);
    }
  };

  const handleChange = (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) => {
    const { name, value } = e.target;

    // 🛡️ Валидация номера телефона
    if (name === 'phone') {
      const filteredValue = value.replace(/[^\d+\(\)\-\s]/g, '');
      if (value !== filteredValue) return;
    }

    if (settings) {
      setSettings({
        ...settings,
        [name]: name.includes('percentage') || name.includes('amount') || name.includes('fee') || name.includes('latitude') || name.includes('longitude')
          ? parseFloat(value) || 0
          : value,
      });
    }
  };

  const handleSave = async () => {
    if (!settings) return;
    setUpdating(true);
    setMessage(null);
    try {
      await siteSettingsApi.updateSettings(settings);
      setMessage({ type: 'success', text: 'Настройки успешно сохранены!' });
    } catch (err) {
      setMessage({ type: 'error', text: 'Ошибка при сохранении' });
    } finally {
      setUpdating(false);
    }
  };

  if (loading) {
    return <div className="ss-loading">Загрузка настроек...</div>;
  }

  return (
    <div className="ss-page">
      <header className="ss-header">
        <div className="ss-header-text">
          <h1>Настройки системы</h1>
          <p>Конфигурация работы пиццерии, логистики и лояльности</p>
        </div>
        <button
          className={`ss-save-btn ${updating ? 'ss-save-btn--loading' : ''}`}
          onClick={handleSave}
          disabled={updating}
        >
          {updating ? 'Сохранение...' : 'Сохранить все изменения'}
        </button>
      </header>

      {message && (
        <div className={`ss-alert ${message.type === 'error' ? 'ss-alert--error' : 'ss-alert--success'}`}>
          {message.type === 'success' ? '✓' : '✕'} {message.text}
        </div>
      )}

      <div className="ss-grid">
        {/* ОБЩАЯ ИНФОРМАЦИЯ */}
        <div className="ss-card">
          <div className="ss-card-title">
            <div className="ss-card-icon">{ICONS.info}</div>
            <h3>Общая информация</h3>
          </div>
          <div className="ss-card-body">
            <div className="ss-form-group">
              <label className="ss-label">Город</label>
              <input
                type="text"
                name="city"
                className="ss-input"
                value={settings?.city ?? ''}
                onChange={handleChange}
              />
            </div>
            <div className="ss-form-group ss-form-group--full">
              <label className="ss-label">Адрес пиццерии</label>
              <textarea
                name="address"
                className="ss-input"
                value={settings?.address ?? ''}
                onChange={handleChange}
              />
            </div>
            <div className="ss-form-group">
              <label className="ss-label">Контактный телефон</label>
              <input
                type="tel"
                name="phone"
                className="ss-input"
                value={settings?.phone ?? ''}
                onChange={handleChange}
                placeholder="+7 (___) ___-__-__"
              />
            </div>
          </div>
        </div>

        {/* ФИНАНСЫ И БОНУСЫ */}
        <div className="ss-card">
          <div className="ss-card-title">
            <div className="ss-card-icon">{ICONS.finance}</div>
            <h3>Финансы и лояльность</h3>
          </div>
          <div className="ss-card-body">
            <div className="ss-form-group">
              <label className="ss-label">Кэшбэк бонусами (%)</label>
              <div className="ss-input-with-unit">
                <input
                  type="number"
                  name="bonus_percentage"
                  className="ss-input"
                  step="0.1"
                  value={settings?.bonus_percentage ?? ''}
                  onChange={handleChange}
                />
                <span className="ss-unit">%</span>
              </div>
            </div>
            <div className="ss-form-group">
              <label className="ss-label">Стоимость доставки (₽)</label>
              <input
                type="number"
                name="delivery_fee"
                className="ss-input"
                value={settings?.delivery_fee ?? ''}
                onChange={handleChange}
              />
            </div>
            <div className="ss-form-group">
              <label className="ss-label">Мин. сумма заказа (₽)</label>
              <input
                type="number"
                name="min_order_amount"
                className="ss-input"
                value={settings?.min_order_amount ?? ''}
                onChange={handleChange}
              />
            </div>
          </div>
        </div>

        {/* РЕЖИМ РАБОТЫ */}
        <div className="ss-card">
          <div className="ss-card-title">
            <div className="ss-card-icon">{ICONS.time}</div>
            <h3>График работы</h3>
          </div>
          <div className="ss-card-body">
            <div className="ss-form-group">
              <label className="ss-label">Время открытия</label>
              <input
                type="time"
                name="opening_time"
                className="ss-input ss-input--time"
                value={settings?.opening_time ?? ''}
                onChange={handleChange}
              />
            </div>
            <div className="ss-form-group">
              <label className="ss-label">Время закрытия</label>
              <input
                type="time"
                name="closing_time"
                className="ss-input ss-input--time"
                value={settings?.closing_time ?? ''}
                onChange={handleChange}
              />
            </div>
          </div>
        </div>

        {/* ГЕО-ДАННЫЕ */}
        <div className="ss-card">
          <div className="ss-card-title">
            <div className="ss-card-icon">{ICONS.geo}</div>
            <h3>Координаты карты</h3>
          </div>
          <div className="ss-card-body">
            <div className="ss-form-group">
              <label className="ss-label">Широта (Latitude)</label>
              <input
                type="number"
                name="map_latitude"
                className="ss-input"
                step="0.00000001"
                value={settings?.map_latitude ?? ''}
                onChange={handleChange}
              />
            </div>
            <div className="ss-form-group">
              <label className="ss-label">Долгота (Longitude)</label>
              <input
                type="number"
                name="map_longitude"
                className="ss-input"
                step="0.00000001"
                value={settings?.map_longitude ?? ''}
                onChange={handleChange}
              />
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
