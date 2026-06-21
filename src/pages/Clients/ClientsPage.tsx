import React, { useState, useEffect } from 'react';
import type { User, CreateUserData } from '../../types';
import { usersApi } from '../../api';
import { ClientTable } from './ClientTable';
import { ClientForm } from './ClientForm';

export const ClientsPage: React.FC = () => {
  const [clients, setClients] = useState<User[]>([]);
  const [loading, setLoading] = useState(true);
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editing, setEditing] = useState<User | null>(null);

  const fetch = async () => {
    try {
      setLoading(true);
      const all = await usersApi.getAll();
      setClients(all.filter((u) => u.fk_role === 1));
    } catch (e) {
      console.error(e);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => { fetch(); }, []);

  const handleAdd = () => { setEditing(null); setIsModalOpen(true); };
  const handleEdit = (u: User) => { setEditing(u); setIsModalOpen(true); };
  const handleClose = () => { setIsModalOpen(false); setEditing(null); };

  const handleSubmit = async (data: CreateUserData) => {
    if (editing) await usersApi.update(editing.pk_user, data);
    else await usersApi.create({ ...data, fk_role: 1 });
    await fetch();
    handleClose();
  };

  const handleDelete = async (id: number) => {
    try { await usersApi.delete(id); setClients((p) => p.filter((c) => c.pk_user !== id)); }
    catch { alert('Ошибка при удалении'); }
  };

  if (loading) return <div style={{ padding: 40, textAlign: 'center' }}>Загрузка…</div>;

  return (
    <>
      <ClientTable clients={clients} onAdd={handleAdd} onEdit={handleEdit} onDelete={handleDelete} />
      <ClientForm isOpen={isModalOpen} client={editing} onSubmit={handleSubmit} onClose={handleClose} />
    </>
  );
};