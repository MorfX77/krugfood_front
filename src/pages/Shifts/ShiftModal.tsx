import React, { useState, useEffect, useMemo } from 'react';

import type { Workshift, CreateWorkshiftData, User } from '../../types';
import { usersApi } from '../../api';
import { useFeedback } from '../../components/shared/feedback/FeedbackProvider';

import './ShiftModal.css';

interface ShiftModalProps {
  shift: Workshift | null;
  initialDate?: Date;
  onSubmit: (data: CreateWorkshiftData) => Promise<void>;
  onClose: () => void;
}

const toLocalInput = (date: Date) => {
  const offset = date.getTimezoneOffset() * 60000;
  return new Date(date.getTime() - offset).toISOString().slice(0, 16);
};

export const ShiftModal: React.FC<ShiftModalProps> = ({
  shift,
  initialDate,
  onSubmit,
  onClose,
}) => {
  const { toast } = useFeedback();

  const [start, setStart] = useState(() => {
    if (shift) return toLocalInput(new Date(shift.shift_start));
    if (initialDate) {
      const d = new Date(initialDate);
      d.setHours(9, 0, 0, 0);
      return toLocalInput(d);
    }
    return '';
  });

  const [end, setEnd] = useState(() => {
    if (shift?.shift_end) return toLocalInput(new Date(shift.shift_end));
    if (initialDate && !shift) {
      const d = new Date(initialDate);
      d.setHours(18, 0, 0, 0);
      return toLocalInput(d);
    }
    return '';
  });

  const [staffUsers, setStaffUsers] = useState<User[]>([]);
  const [selectedIds, setSelectedIds] = useState<Set<number>>(new Set());
  const [saving, setSaving] = useState(false);
  const [loadingStaff, setLoadingStaff] = useState(true);
  const [search, setSearch] = useState('');
  const [roleFilter, setRoleFilter] = useState<string>('Все');

  useEffect(() => {
    let mounted = true;
    setLoadingStaff(true);

    usersApi
      .getStaff()
      .then((users) => {
        if (!mounted) return;

        const workersOnly = users.filter((u) => u.role?.role_title !== 'Пользователь');
        setStaffUsers(workersOnly);

        if (shift?.schedules) {
          setSelectedIds(new Set(shift.schedules.map((sc) => sc.fk_user)));
        }
      })
      .catch((err) => {
        console.error(err);
        toast.error('Не удалось загрузить сотрудников');
      })
      .finally(() => mounted && setLoadingStaff(false));

    return () => {
      mounted = false;
    };
  }, [shift]);

  const roles = useMemo(() => {
    const uniqueRoles = Array.from(
      new Set(staffUsers.map((u) => u.role?.role_title).filter(Boolean) as string[])
    );
    return ['Все', ...uniqueRoles];
  }, [staffUsers]);

  const filteredUsers = useMemo(() => {
    return staffUsers.filter((u) => {
      const matchesSearch =
        u.firstname.toLowerCase().includes(search.toLowerCase()) ||
        u.lastname.toLowerCase().includes(search.toLowerCase());

      const matchesRole =
        roleFilter === 'Все' || u.role?.role_title === roleFilter;

      return matchesSearch && matchesRole;
    });
  }, [staffUsers, search, roleFilter]);

  const toggleUser = (id: number) => {
    setSelectedIds((prev) => {
      const next = new Set(prev);
      next.has(id) ? next.delete(id) : next.add(id);
      return next;
    });
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();

    if (!start) {
      toast.warning('Укажите начало смены');
      return;
    }

    setSaving(true);
    try {
      await onSubmit({
        shift_start: new Date(start).toISOString(),
        shift_end: end ? new Date(end).toISOString() : undefined,
        user_ids: Array.from(selectedIds),
      });
    } catch (err) {
      console.error(err);
      toast.error('Ошибка сохранения смены');
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="sm-overlay" onClick={(e) => e.target === e.currentTarget && onClose()}>
      <div className="sm-dialog" role="dialog">
        <div className="sm-header">
          <h3>{shift ? 'Редактирование смены' : 'Новая смена'}</h3>
          <button className="sm-close" onClick={onClose}>✕</button>
        </div>

        <form onSubmit={handleSubmit}>
          <div className="sm-body">
            <div className="sm-row">
              <label className="sm-field">
                <span className="sm-label">
                  Начало <span className="sm-required">*</span>
                </span>
                <input
                  type="datetime-local"
                  className="sm-input"
                  value={start}
                  onChange={(e) => setStart(e.target.value)}
                  required
                  disabled={saving}
                />
              </label>

              <label className="sm-field">
                <span className="sm-label">Окончание</span>
                <input
                  type="datetime-local"
                  className="sm-input"
                  value={end}
                  onChange={(e) => setEnd(e.target.value)}
                  disabled={saving}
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
                  <div className="sm-staff-loading">Загрузка сотрудников…</div>
                ) : filteredUsers.length === 0 ? (
                  <div className="sm-staff-empty">Ничего не найдено</div>
                ) : (
                  filteredUsers.map((u) => {
                    const checked = selectedIds.has(u.pk_user);
                    return (
                      <label
                        key={u.pk_user}
                        className={`sm-staff-item ${checked ? 'sm-staff-item--active' : ''}`}
                      >
                        <input
                          type="checkbox"
                          checked={checked}
                          onChange={() => toggleUser(u.pk_user)}
                          disabled={saving}
                          hidden
                        />
                        <span className="sm-staff-item__avatar">
                          {u.firstname?.charAt(0)}
                          {u.lastname?.charAt(0)}
                        </span>
                        <span className="sm-staff-item__info">
                          <span className="sm-staff-item__name">
                            {u.lastname} {u.firstname}
                          </span>
                          <span className="sm-staff-item__role">
                            {u.role?.role_title || 'Без роли'}
                          </span>
                        </span>
                        <span className={`sm-staff-item__check ${checked ? 'visible' : ''}`}>
                          ✓
                        </span>
                      </label>
                    );
                  })
                )}
              </div>
            </div>
          </div>

          <div className="sm-footer">
            <button type="button" className="sm-btn-cancel" onClick={onClose} disabled={saving}>
              Отмена
            </button>
            <button type="submit" className="sm-btn-submit" disabled={saving}>
              {saving ? 'Сохранение…' : shift ? 'Сохранить' : 'Создать'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};