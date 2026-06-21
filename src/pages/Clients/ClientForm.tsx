import React, { useState, useEffect } from 'react';
import type { User, CreateUserData } from '../../types';

interface Props {
  isOpen: boolean;
  client: User | null;
  onSubmit: (data: CreateUserData) => Promise<void>;
  onClose: () => void;
}

export const ClientForm: React.FC<Props> = ({ isOpen, client, onSubmit, onClose }) => {
  const [firstname, setFirstname] = useState('');
  const [lastname, setLastname] = useState('');
  const [patronymic, setPatronymic] = useState('');
  const [phone, setPhone] = useState('');
  const [email, setEmail] = useState('');
  const [address, setAddress] = useState('');
  const [card, setCard] = useState('');
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    if (!isOpen) return;
    if (client) {
      setFirstname(client.firstname);
      setLastname(client.lastname);
      setPatronymic(client.patronymic || '');
      setPhone(client.number);
      setEmail(client.email || '');
      setAddress(client.address || '');
      setCard(client.card || '');
    } else {
      setFirstname(''); setLastname(''); setPatronymic('');
      setPhone(''); setEmail(''); setAddress(''); setCard('');
    }
  }, [isOpen, client]);

  useEffect(() => {
    if (!isOpen) return;
    const esc = (e: KeyboardEvent) => { if (e.key === 'Escape') onClose(); };
    document.addEventListener('keydown', esc);
    document.body.style.overflow = 'hidden';
    return () => { document.removeEventListener('keydown', esc); document.body.style.overflow = 'auto'; };
  }, [isOpen, onClose]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!firstname.trim() || !lastname.trim() || !phone.trim()) {
      alert('Заполните обязательные поля'); return;
    }
    try {
      setLoading(true);
      await onSubmit({
        firstname: firstname.trim(),
        lastname: lastname.trim(),
        patronymic: patronymic.trim() || undefined,
        number: phone.trim(),
        email: email.trim() || undefined,
        address: address.trim() || undefined,
        card: card.trim() || undefined,
        fk_role: 1,
      });
    } catch { alert('Ошибка сохранения'); }
    finally { setLoading(false); }
  };

  if (!isOpen) return null;

  return (
    <div className="overlay" onClick={(e) => e.target === e.currentTarget && onClose()}>
      <div className="modal">
        <form className="form-product" onSubmit={handleSubmit}>
          <div className="header-text">
            <h3>{client ? 'Редактирование клиента' : 'Новый клиент'}</h3>
            <p className="subtitle">Заполните данные о клиенте</p>
          </div>

          <div className="form-grid-equal">
            <div className="grid-item-input">
              <label className="label">Фамилия<span className="red-star">*</span></label>
              <input className="input" value={lastname} onChange={(e) => setLastname(e.target.value)} disabled={loading} />
            </div>
            <div className="grid-item-input">
              <label className="label">Имя<span className="red-star">*</span></label>
              <input className="input" value={firstname} onChange={(e) => setFirstname(e.target.value)} disabled={loading} />
            </div>

            <div className="grid-item-input">
              <label className="label">Отчество</label>
              <input className="input" value={patronymic} onChange={(e) => setPatronymic(e.target.value)} disabled={loading} />
            </div>
            <div className="grid-item-input">
              <label className="label">Телефон<span className="red-star">*</span></label>
              <input className="input" value={phone} onChange={(e) => setPhone(e.target.value)} disabled={loading} />
            </div>

            <div className="grid-item-input">
              <label className="label">Email</label>
              <input className="input" type="email" value={email} onChange={(e) => setEmail(e.target.value)} disabled={loading} />
            </div>
            <div className="grid-item-input">
              <label className="label">Карта</label>
              <input className="input" value={card} onChange={(e) => setCard(e.target.value)} disabled={loading} />
            </div>

            <div className="grid-item-full">
              <label className="label">Адрес</label>
              <input className="input" value={address} onChange={(e) => setAddress(e.target.value)} disabled={loading} />
            </div>
          </div>

          <div className="btn-flex">
            <button type="button" className="cancelBtn" onClick={onClose} disabled={loading}>Отмена</button>
            <button type="submit" className="submitBtn" disabled={loading}>
              {loading ? 'Сохранение…' : 'Подтвердить'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};