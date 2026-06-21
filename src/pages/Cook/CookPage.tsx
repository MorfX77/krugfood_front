import { useMemo } from 'react';
import { useLocation, Navigate } from 'react-router-dom';
import InventoryPanel from '../../components/Cook/InventoryPanel/InventoryPanel';
import OrdersPanel from '../../components/Cook/OrdersPanel/OrdersPanel';

export const CookPage: React.FC = () => {
  const location = useLocation();

  const activeTab = useMemo<'inventory' | 'orders' | null>(() => {
    if (location.pathname === '/cook') return 'inventory';
    if (location.pathname === '/cook/orders') return 'orders';
    return null;
  }, [location.pathname]);

  // Защита от любых других путей
  if (!activeTab) {
    return <Navigate to="/cook" replace />;
  }

  return (
    <div className="cook-page">
      <div className="cook-content">
        {activeTab === 'inventory' ? <InventoryPanel /> : <OrdersPanel />}
      </div>
    </div>
  );
};