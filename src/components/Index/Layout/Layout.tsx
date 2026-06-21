import type { ReactNode } from 'react';
import { Header } from '../Header/Header';
import { Footer } from '../Footer/Footer';
import { CartModal } from '../Cart/CartModal';

interface LayoutProps {
  children: ReactNode;
}

export const Layout = ({ children }: LayoutProps) => {
  return (
    <div style={{ minHeight: '100vh', display: 'flex', flexDirection: 'column' }}>
      <Header />
      <CartModal />
      <main style={{ flex: 1, paddingTop: '0' }}>
        {children}
      </main>
      <Footer />
    </div>
  );
};