import React from 'react';
import type { User } from '../../types';

interface Props {
  clients: User[];
  onAdd: () => void;
  onEdit: (c: User) => void;
  onDelete: (id: number) => void;
}

export const ClientTable: React.FC<Props> = ({ clients, onAdd, onEdit, onDelete }) => {
  const confirmDel = (c: User) => {
    if (window.confirm(`Удалить клиента «${c.firstname} ${c.lastname}»?`)) onDelete(c.pk_user);
  };

  return (
    <div className="table-card">
      <div className="table-header">
        <div className="header-btn" onClick={onAdd}>
          <span className="plus-icon">+</span> Добавить клиента
        </div>
      </div>

      <div className="table-wrapper">
        <table className="design-table">
          <thead>
            <tr>
              <th>ФИО</th>
              <th>Телефон</th>
              <th>Email</th>
              <th>Бонусы</th>
              <th>Адрес</th>
              <th style={{ width: '10%' }} />
            </tr>
          </thead>
          <tbody>
            {clients.length === 0 ? (
              <tr><td colSpan={6} style={{ textAlign: 'center', padding: 20 }}>Клиентов пока нет</td></tr>
            ) : (
              clients.map((c) => (
                <tr key={c.pk_user}>
                  <td>
                    <div className="name-cell">
                      <span className="product-name">{c.lastname} {c.firstname}</span>
                      {c.patronymic && <span className="product-category">{c.patronymic}</span>}
                    </div>
                  </td>
                  <td>{c.number}</td>
                  <td>{c.email || '—'}</td>
                  <td>{c.user_bonus}</td>
                  <td>{c.address || '—'}</td>
                  <td className="actions">
                    <button className="icon-btn edit-btn" onClick={() => onEdit(c)}>✏️</button>
                    <button className="icon-btn del-btn" onClick={() => confirmDel(c)}>🗑️</button>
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