import React, { useState, useEffect, useCallback } from 'react';

import type { User, Role } from '../../types';
import { usersApi, rolesApi } from '../../api';
import { useFeedback } from '../../components/shared/feedback/FeedbackProvider';

import './Users.css';

export const UsersPage: React.FC = () => {
  const { toast, confirm } = useFeedback();

  const [users, setUsers] = useState<User[]>([]);
  const [roles, setRoles] = useState<Role[]>([]);
  const [loading, setLoading] = useState(true);
  const [filterRole, setFilterRole] = useState<string>('');
  const [search, setSearch] = useState('');
  const [changingRoleId, setChangingRoleId] = useState<number | null>(null);

  const fetchData = useCallback(async () => {
    try {
      const [u, r] = await Promise.all([usersApi.getAll(), rolesApi.getAll()]);
      setUsers(u);
      setRoles(r);
    } catch (err) {
      console.error('[UsersPage] fetchData error:', err);
      toast.error('Не удалось загрузить пользователей');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    setLoading(true);
    fetchData();
  }, [fetchData]);

  const handleChangeRole = async (user: User, newRoleId: number) => {
    const currentRoleId = user.role?.pk_role ?? user.fk_role;
    if (Number(newRoleId) === Number(currentRoleId)) return;

    const newRoleName = roles.find((r) => r.pk_role === newRoleId)?.role_title ?? '?';

    const ok = await confirm({
      title: 'Смена роли',
      message: `Изменить роль "${user.firstname} ${user.lastname}" → "${newRoleName}"?`,
      confirmText: 'Изменить',
      cancelText: 'Отмена',
    });

    if (!ok) return;

    setChangingRoleId(user.pk_user);

    try {
      await usersApi.changeRole(user.pk_user, newRoleId);
      await fetchData();
      toast.success('Роль пользователя обновлена');
    } catch (err: any) {
      console.error('[UsersPage] changeRole error:', err);
      const serverMsg = err?.response?.data?.message || err?.message || 'Неизвестная ошибка';
      toast.error(`Не удалось изменить роль: ${serverMsg}`);
      await fetchData();
    } finally {
      setChangingRoleId(null);
    }
  };

  const handleDelete = async (user: User) => {
    const ok = await confirm({
      title: 'Удаление пользователя',
      message: `Удалить "${user.firstname} ${user.lastname}"?`,
      confirmText: 'Удалить',
      cancelText: 'Отмена',
      danger: true,
    });

    if (!ok) return;

    try {
      await usersApi.delete(user.pk_user);
      await fetchData();
      toast.success('Пользователь удалён');
    } catch (err: any) {
      console.error('[UsersPage] delete error:', err);
      toast.error(`Ошибка удаления: ${err?.response?.data?.message || err?.message}`);
    }
  };

  const getRoleName = (u: User) =>
    u.role?.role_title || roles.find((r) => r.pk_role === u.fk_role)?.role_title || '—';

  const getRoleId = (u: User): number => u.role?.pk_role ?? u.fk_role;

  const roleBadgeClass = (id: number): string => {
    const map: Record<number, string> = {
      1: 'us-role-badge--admin',
      2: 'us-role-badge--courier',
      3: 'us-role-badge--cook',
      4: 'us-role-badge--client',
    };
    return map[id] || 'us-role-badge--default';
  };

  const roleDotClass = (id: number): string => {
    const map: Record<number, string> = {
      1: 'us-metric-dot--admin',
      2: 'us-metric-dot--courier',
      3: 'us-metric-dot--cook',
      4: 'us-metric-dot--client',
    };
    return map[id] || 'us-metric-dot--default';
  };

  const filtered = users.filter((u) => {
    const matchRole = !filterRole || String(getRoleId(u)) === filterRole;
    const matchSearch =
      !search ||
      `${u.firstname} ${u.lastname} ${u.patronymic || ''} ${u.email || ''} ${u.number}`
        .toLowerCase()
        .includes(search.toLowerCase());

    return matchRole && matchSearch;
  });

  if (loading) {
    return (
      <div className="us-loading">
        <div className="us-loading__spinner" />
        <p>Загрузка...</p>
      </div>
    );
  }

  return (
    <div className="us-page">
      <div className="us-header">
        <h1>Пользователи и роли</h1>
        <p>Управление учётными записями</p>
      </div>

      <div className="us-metrics-strip">
        {roles.map((r) => {
          const count = users.filter((u) => getRoleId(u) === r.pk_role).length;
          return (
            <div className="us-metric-item" key={r.pk_role}>
              <span className={`us-metric-dot ${roleDotClass(r.pk_role)}`} />
              <span className="us-metric-value">{count}</span>
              <span className="us-metric-label">{r.role_title}</span>
            </div>
          );
        })}
      </div>

      <div className="us-table-card">
        <div className="us-filter-bar">
          <input
            type="text"
            className="us-filter-input"
            placeholder="Поиск по имени, email, телефону..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
          />

          <select
            className="us-filter-select"
            value={filterRole}
            onChange={(e) => setFilterRole(e.target.value)}
          >
            <option value="">Все роли</option>
            {roles.map((r) => (
              <option key={r.pk_role} value={r.pk_role}>
                {r.role_title}
              </option>
            ))}
          </select>

          <span className="us-filter-count">
            {filtered.length} из {users.length}
          </span>
        </div>

        <div className="us-table-wrap">
          <table className="us-table">
            <thead>
              <tr>
                <th>ID</th>
                <th>ФИО</th>
                <th>Телефон</th>
                <th>Email</th>
                <th>Роль</th>
                <th>Бонусы</th>
                <th style={{ width: '60px' }} />
              </tr>
            </thead>

            <tbody>
              {filtered.length === 0 ? (
                <tr className="us-table--empty">
                  <td colSpan={7}>Не найдено</td>
                </tr>
              ) : (
                filtered.map((u) => {
                  const currentRoleId = getRoleId(u);
                  const isChanging = changingRoleId === u.pk_user;

                  return (
                    <tr key={u.pk_user} className={isChanging ? 'us-row--loading' : ''}>
                      <td style={{ color: 'var(--text-secondary)', fontSize: 13 }}>
                        #{u.pk_user}
                      </td>

                      <td>
                        <span className="us-user-name">
                          {u.lastname} {u.firstname}
                          {u.patronymic ? ` ${u.patronymic}` : ''}
                        </span>
                      </td>

                      <td>{u.number}</td>
                      <td>{u.email || '—'}</td>

                      <td>
                        <div className="us-role-cell">
                          <span className={`us-role-badge ${roleBadgeClass(currentRoleId)}`}>
                            {getRoleName(u)}
                          </span>

                          <select
                            className="us-role-select"
                            value={currentRoleId}
                            onChange={(e) => handleChangeRole(u, Number(e.target.value))}
                            disabled={isChanging}
                            title="Изменить роль"
                          >
                            {roles.map((r) => (
                              <option key={r.pk_role} value={r.pk_role}>
                                → {r.role_title}
                              </option>
                            ))}
                          </select>

                          {isChanging && <span className="us-role-spinner">⏳</span>}
                        </div>
                      </td>

                      <td>
                        <span className="us-bonus">{u.user_bonus}</span>
                      </td>

                      <td>
                        <div className="us-actions">
                          <button
                            className="us-action-btn us-action-btn--del"
                            onClick={() => handleDelete(u)}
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
    </div>
  );
};