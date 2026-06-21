import React, { useState, useEffect } from 'react';

import type { User } from '../../types';
import { usersApi } from '../../api';
import { useFeedback } from '../../components/shared/feedback/FeedbackProvider';

import './Messages.css';

interface SentMessage {
  id: number;
  subject: string;
  body: string;
  recipientCount: number;
  sentAt: string;
}

export const MessagesPage: React.FC = () => {
  const { toast } = useFeedback();

  const [users, setUsers] = useState<User[]>([]);
  const [loading, setLoading] = useState(true);

  const [subject, setSubject] = useState('');
  const [body, setBody] = useState('');
  const [selectedUsers, setSelectedUsers] = useState<Set<number>>(new Set());
  const [search, setSearch] = useState('');
  const [sending, setSending] = useState(false);
  const [sent, setSent] = useState<SentMessage[]>([]);

  useEffect(() => {
    usersApi
      .getAll()
      .then((u) => setUsers(u))
      .catch((err) => {
        console.error(err);
        setUsers([]);
        toast.error('Не удалось загрузить пользователей');
      })
      .finally(() => setLoading(false));
  }, []);

  const getRoleName = (u: User) => u.role?.role_title || '—';

  const filteredUsers = users.filter((u) =>
    !search ||
    `${u.firstname} ${u.lastname} ${u.email || ''}`
      .toLowerCase()
      .includes(search.toLowerCase())
  );

  const toggleUser = (id: number) => {
    setSelectedUsers((prev) => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  };

  const selectAll = () => {
    if (selectedUsers.size === filteredUsers.length) {
      setSelectedUsers(new Set());
    } else {
      setSelectedUsers(new Set(filteredUsers.map((u) => u.pk_user)));
    }
  };

  const handleSend = async () => {
    if (!subject.trim()) {
      toast.warning('Введите тему');
      return;
    }

    if (!body.trim()) {
      toast.warning('Введите текст');
      return;
    }

    if (selectedUsers.size === 0) {
      toast.warning('Выберите получателей');
      return;
    }

    setSending(true);

    // Пока заглушка
    await new Promise((r) => setTimeout(r, 800));

    setSent((prev) => [
      {
        id: Date.now(),
        subject: subject.trim(),
        body: body.trim(),
        recipientCount: selectedUsers.size,
        sentAt: new Date().toLocaleString('ru-RU'),
      },
      ...prev,
    ]);

    setSubject('');
    setBody('');
    setSelectedUsers(new Set());
    setSending(false);

    toast.success('Рассылка отправлена');
  };

  if (loading) return <div className="loading-center">Загрузка...</div>;

  return (
    <div>
      <div className="page-header">
        <h1>Рассылка</h1>
        <p>Отправка уведомлений пользователям</p>
      </div>

      <div className="msg-layout">
        <div className="table-card msg-compose">
          <div className="table-header">
            <div className="header-btn">✉️ Новое сообщение</div>
          </div>

          <div className="compose-form">
            <div className="form-group">
              <label className="label">
                Тема<span className="red-star">*</span>
              </label>
              <input
                className="input"
                value={subject}
                onChange={(e) => setSubject(e.target.value)}
                placeholder="Тема"
                disabled={sending}
              />
            </div>

            <div className="form-group">
              <label className="label">
                Текст<span className="red-star">*</span>
              </label>
              <textarea
                className="input"
                value={body}
                onChange={(e) => setBody(e.target.value)}
                placeholder="Текст сообщения..."
                rows={5}
                disabled={sending}
              />
            </div>

            <button className="submitBtn send-btn" onClick={handleSend} disabled={sending}>
              {sending ? 'Отправка...' : `Отправить (${selectedUsers.size} получ.)`}
            </button>
          </div>

          {sent.length > 0 && (
            <div className="sent-history">
              <h4>Отправленные</h4>
              {sent.map((m) => (
                <div className="sent-item" key={m.id}>
                  <div className="sent-subject">{m.subject}</div>
                  <div className="sent-meta">
                    {m.recipientCount} получ. · {m.sentAt}
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>

        <div className="table-card msg-recipients">
          <div className="table-header">
            <div className="header-btn" onClick={selectAll}>
              ☑ {selectedUsers.size === filteredUsers.length ? 'Снять всё' : 'Выбрать всех'}
            </div>

            <span style={{ marginLeft: 'auto', fontSize: 13, color: 'var(--text-secondary)' }}>
              {selectedUsers.size} выбрано
            </span>
          </div>

          <div className="filter-bar">
            <input
              className="input"
              placeholder="Поиск..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
            />
          </div>

          <div className="recipients-list">
            {filteredUsers.map((u) => (
              <label className="recipient-row" key={u.pk_user}>
                <input
                  type="checkbox"
                  checked={selectedUsers.has(u.pk_user)}
                  onChange={() => toggleUser(u.pk_user)}
                />
                <div className="recipient-info">
                  <span className="recipient-name">
                    {u.firstname} {u.lastname}
                  </span>
                  <span className="recipient-meta">
                    {u.email || u.number} · {getRoleName(u)}
                  </span>
                </div>
              </label>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
};