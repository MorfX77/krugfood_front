import React from 'react';
import { Outlet } from 'react-router-dom';
import { Sidebar } from './Sidebar/Sidebar';

export const Layout: React.FC = () => {
  return (
    <div className="app-layout" style={{ display: 'flex', minHeight: '100vh' }}>
      <Sidebar />
      <main
        className="app-content"
        style={{
          flex: 1,
          padding: '20px',
          backgroundColor: 'var(--bg-page)',   // ← было --bg-color, стало --bg-page
          minWidth: 0,
        }}
      >
        <Outlet />
      </main>
    </div>
  );
};