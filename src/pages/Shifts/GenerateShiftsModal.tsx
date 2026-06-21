import React, { useState, useEffect } from 'react';

import type { User } from '../../types';
import { usersApi } from '../../api';
import { siteSettingsApi } from '../../api/siteSettings.api';
import { useFeedback } from '../../components/shared/feedback/FeedbackProvider';

import './ShiftModal.css';

interface GenerateShiftsModalProps {
  onSubmit: (data: any) => Promise<void>;
  onClose: () => void;
}

export const GenerateShiftsModal: React.FC<GenerateShiftsModalProps> = ({
  onSubmit,
  onClose,
}) => {
  const { toast, confirm } = useFeedback();

  const [dateFrom, setDateFrom] = useState('');
  const [dateTo, setDateTo] = useState('');
  const [workDays, setWorkDays] = useState('5');
  const [offDays, setOffDays] = useState('2');
  const [startTime, setStartTime] = useState('');
  const [endTime, setEndTime] = useState('');
  const [selectedIds, setSelectedIds] = useState<Set<number>>(new Set());
  const [staffUsers, setStaffUsers] = useState<User[]>([]);
  const [loadingStaff, setLoadingStaff] = useState(true);
  const [search, setSearch] = useState('');
  const [roleFilter, setRoleFilter] = useState('Все');
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    let mounted = true;
    setLoadingStaff(true);

    Promise.all([
      usersApi.getStaff(),
      siteSettingsApi
        .getSettings()
        .catch(() => ({ opening_time: '09:00', closing_time: '18:00' })),
    ])
      .then(([users, settings]) => {
        if (!mounted) return;

        const workersOnly = users.filter(
          (u: User) => u.role?.role_title !== 'Клиент'
        );

        setStaffUsers(workersOnly);
        setStartTime(settings.opening_time || '09:00');
        setEndTime(settings.closing_time || '18:00');
        setLoadingStaff(false);
      })
      .catch((err) => {
        console.error(err);
        toast.error('Не удалось загрузить сотрудников для генерации');
        setLoadingStaff(false);
      });

    return () => {
      mounted = false;
    };
  }, []);

  const roles = [
    'Все',
    ...Array.from(
      new Set(staffUsers.map((u) => u.role?.role_title).filter(Boolean) as string[])
    ),
  ];

  const filteredUsers = staffUsers.filter(
    (u) =>
      (u.firstname.toLowerCase().includes(search.toLowerCase()) ||
        u.lastname.toLowerCase().includes(search.toLowerCase())) &&
      (roleFilter === 'Все' || u.role?.role_title === roleFilter)
  );

  const toggleUser = (id: number) => {
    setSelectedIds((prev) => {
      const next = new Set(prev);
      next.has(id) ? next.delete(id) : next.add(id);
      return next;
    });
  };

  const handleRemoveUserGlobal = async (e: React.MouseEvent, user: User) => {
    e.preventDefault();
    e.stopPropagation();

    const ok = await confirm({
      title: 'Удаление из расписания',
      message: `Вы уверены, что хотите удалить ${user.lastname} ${user.firstname} из ВСЕХ текущих и будущих смен?`,
      confirmText: 'Удалить',
      cancelText: 'Отмена',
      danger: true,
    });

    if (!ok) return;

    try {
      await usersApi.removeUserFromShifts(user.pk_user);
      toast.success('Сотрудник успешно удалён из всего расписания');

      // Закрываем модалку и перезагружаем страницу, чтобы смены сразу обновились
      onClose();

      setTimeout(() => {
        window.location.reload();
      }, 200);
    } catch (err: any) {
      console.error(err);
      toast.error(
        err?.response?.data?.message || 'Ошибка при удалении сотрудника из расписания'
      );
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();

    if (!dateFrom || !dateTo || selectedIds.size === 0) {
      toast.warning('Заполните даты и выберите хотя бы одного сотрудника');
      return;
    }

    setSaving(true);
    try {
      await onSubmit({
        date_from: dateFrom,
        date_to: dateTo,
        work_days: parseInt(workDays),
        off_days: parseInt(offDays),
        start_time: startTime,
        end_time: endTime,
        user_ids: Array.from(selectedIds),
      });

      onClose();
    } catch (err) {
      console.error(err);
      toast.error('Ошибка генерации расписания');
    } finally {
      setSaving(false);
    }
  };

  return (
    <div
      className="sm-overlay"
      onClick={(e) => e.target === e.currentTarget && onClose()}
    >
      <div className="sm-dialog" role="dialog">
        <div className="sm-header">
          <h3>Автогенерация расписания</h3>
          <button className="sm-close" onClick={onClose}>
            ✕
          </button>
        </div>

        <form onSubmit={handleSubmit}>
          <div className="sm-body">
            <div className="sm-row">
              <label className="sm-field">
                <span className="sm-label">Дата начала *</span>
                <input
                  type="date"
                  className="sm-input"
                  value={dateFrom}
                  onChange={(e) => setDateFrom(e.target.value)}
                  required
                />
              </label>

              <label className="sm-field">
                <span className="sm-label">Дата конца *</span>
                <input
                  type="date"
                  className="sm-input"
                  value={dateTo}
                  onChange={(e) => setDateTo(e.target.value)}
                  required
                />
              </label>
            </div>

            <div className="sm-row">
              <label className="sm-field">
                <span className="sm-label">Рабочих дней в цикле</span>
                <input
                  type="number"
                  className="sm-input"
                  value={workDays}
                  onChange={(e) => setWorkDays(e.target.value)}
                  min="1"
                />
              </label>

              <label className="sm-field">
                <span className="sm-label">Выходных дней в цикле</span>
                <input
                  type="number"
                  className="sm-input"
                  value={offDays}
                  onChange={(e) => setOffDays(e.target.value)}
                  min="0"
                />
              </label>
            </div>

            <div className="sm-row">
              <label className="sm-field">
                <span className="sm-label">Начало смены</span>
                <input
                  type="time"
                  className="sm-input"
                  value={startTime}
                  onChange={(e) => setStartTime(e.target.value)}
                />
              </label>

              <label className="sm-field">
                <span className="sm-label">Конец смены</span>
                <input
                  type="time"
                  className="sm-input"
                  value={endTime}
                  onChange={(e) => setEndTime(e.target.value)}
                />
              </label>
            </div>

            <div className="sm-staff-selection">
              <div className="sm-staff-selection__head">
                <span className="sm-label">
                  Сотрудники <span className="sm-staff-count">{selectedIds.size}</span>
                </span>

                <div className="sm-staff-selection__filters-row">
                  <div className="sm-role-filters">
                    {roles.map((role) => (
                      <button
                        key={role}
                        type="button"
                        className={`sm-role-filter-btn ${roleFilter === role ? 'active' : ''}`}
                        onClick={() => setRoleFilter(role)}
                      >
                        {role}
                      </button>
                    ))}
                  </div>

                  <input
                    type="text"
                    className="sm-staff-search"
                    placeholder="Поиск..."
                    value={search}
                    onChange={(e) => setSearch(e.target.value)}
                  />
                </div>
              </div>

              <div className="sm-staff-list">
                {loadingStaff ? (
                  <div className="sm-staff-loading">Загрузка...</div>
                ) : filteredUsers.length === 0 ? (
                  <div className="sm-staff-empty">Нет сотрудников</div>
                ) : (
                  filteredUsers.map((u) => (
                    <label
                      key={u.pk_user}
                      className={`sm-staff-item ${
                        selectedIds.has(u.pk_user) ? 'sm-staff-item--active' : ''
                      }`}
                    >
                      <input
                        type="checkbox"
                        checked={selectedIds.has(u.pk_user)}
                        onChange={() => toggleUser(u.pk_user)}
                        hidden
                      />

                      <span className="sm-staff-item__avatar">
                        {u.firstname?.[0]}
                        {u.lastname?.[0]}
                      </span>

                      <span className="sm-staff-item__info">
                        <span className="sm-staff-item__name">
                          {u.lastname} {u.firstname}
                        </span>
                        <span className="sm-staff-item__role">
                          {u.role?.role_title}
                        </span>
                      </span>

                      <button
                        type="button"
                        className="sm-staff-item__remove"
                        title="Удалить из всего расписания"
                        onClick={(e) => handleRemoveUserGlobal(e, u)}
                      >
                        ✕
                      </button>

                      <span
                        className={`sm-staff-item__check ${
                          selectedIds.has(u.pk_user) ? 'visible' : ''
                        }`}
                      >
                        ✓
                      </span>
                    </label>
                  ))
                )}
              </div>
            </div>
          </div>

          <div className="sm-footer">
            <button
              type="button"
              className="sm-btn-cancel"
              onClick={onClose}
              disabled={saving}
            >
              Отмена
            </button>

            <button
              type="submit"
              className="sm-btn-submit"
              disabled={saving}
            >
              {saving ? 'Генерация...' : 'Создать смены'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};