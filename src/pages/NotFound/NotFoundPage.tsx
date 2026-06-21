import React from 'react';
import { useNavigate } from 'react-router-dom';

export const NotFoundPage: React.FC = () => {
  const navigate = useNavigate();

  return (
    <div className="loading-center" style={{ flexDirection: 'column', gap: '20px' }}>
      <h1 style={{ fontSize: '72px', color: '#ff4d4f' }}>404</h1>
      <p style={{ fontSize: '20px' }}>Упс! Страница не найдена.</p>
      <button 
        className="submitBtn" 
        style={{ width: '200px' }}
        onClick={() => navigate('/')}
      >
        Вернуться домой
      </button>
    </div>
  );
};