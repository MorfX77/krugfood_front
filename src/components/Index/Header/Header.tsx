import { Link, useNavigate } from 'react-router-dom';
import { ShoppingCart, User, Menu, X } from 'lucide-react';
import { useState, useEffect } from 'react';
import { useCart as useCartContext } from '../../../context/CartContext';
import { useAuth } from '../../../context/AuthContext';
// @ts-ignore
import companyLogo from '../../../images/Logo.svg';

export const Header = () => {
  const [isMobileMenuOpen, setIsMobileMenuOpen] = useState(false);
  const [showLogoutModal, setShowLogoutModal] = useState(false);
  const { openCart, itemsCount } = useCartContext();
  const { user, logout } = useAuth();
  const navigate = useNavigate();
  useEffect(() => {
    const handleResize = () => {
      if (window.innerWidth > 768) {
        setIsMobileMenuOpen(false);
      }
    };
    window.addEventListener('resize', handleResize);
    return () => window.removeEventListener('resize', handleResize);
  }, []);
  useEffect(() => {
    if (isMobileMenuOpen) {
      document.body.style.overflow = 'hidden';
    } else {
      document.body.style.overflow = 'unset';
    }
    return () => {
      document.body.style.overflow = 'unset';
    };
  }, [isMobileMenuOpen]);
  const handleLogoutRequest = () => {
    setShowLogoutModal(true);
  };
  const handleLogoutConfirm = async () => {
    setShowLogoutModal(false);
    setIsMobileMenuOpen(false);
    try {
      await logout();
      navigate('/');
    } catch (error) {
      console.error('Ошибка при выходе:', error);
    }
  };
  const handleLogoutCancel = () => {
    setShowLogoutModal(false);
  };
  const scrollToMenu = (e: React.MouseEvent<HTMLAnchorElement>) => {
    e.preventDefault();
    if (window.location.pathname !== '/') {
      navigate('/');
      setTimeout(() => {
        document.getElementById('menu-section')?.scrollIntoView({ behavior: 'smooth' });
      }, 100);
    } else {
      document.getElementById('menu-section')?.scrollIntoView({ behavior: 'smooth' });
    }
    setIsMobileMenuOpen(false);
  };
  const scrollToAboutStart = (e: React.MouseEvent<HTMLAnchorElement>) => {
    e.preventDefault();
    if (window.location.pathname !== '/about') {
      navigate('/about');
      setTimeout(() => {
        document.getElementById('about-start')?.scrollIntoView({ behavior: 'smooth' });
      }, 100);
    } else {
      document.getElementById('about-start')?.scrollIntoView({ behavior: 'smooth' });
    }
    setIsMobileMenuOpen(false);
  };
  const scrollToReviewsStart = (e: React.MouseEvent<HTMLAnchorElement>) => {
    e.preventDefault();
    if (window.location.pathname !== '/reviews') {
      navigate('/reviews');
      setTimeout(() => {
        document.getElementById('reviews-start')?.scrollIntoView({ behavior: 'smooth' });
      }, 100);
    } else {
      document.getElementById('reviews-start')?.scrollIntoView({ behavior: 'smooth' });
    }
    setIsMobileMenuOpen(false);
  };
  return (
    <header className="header">
      <div className="header-container">
        <button className="mobile-menu-btn" onClick={() => setIsMobileMenuOpen(true)} aria-label="Меню"><Menu size={24} color="#FF6700" /></button>
        <nav className="header-nav">
          <Link to="/#menu-section" className="nav-link" onClick={scrollToMenu}>Меню</Link>
          <Link to="/about" className="nav-link" onClick={scrollToAboutStart}>О нас</Link>
          <Link to="/reviews" className="nav-link" onClick={scrollToReviewsStart}>Отзывы</Link>
        </nav>
        <div className="header-logo-container">
          <Link to="/" className="header-logo" onClick={() => setIsMobileMenuOpen(false)}><img src={companyLogo} alt="Логотип"/></Link>
        </div>
        <div className="header-actions">
          {user ? (
            <>
              <Link to="/profile" className="profile-link" onClick={() => setIsMobileMenuOpen(false)}>
                <User size={24}/>
              </Link>
              <button className="cart-btn gradient-btn" onClick={openCart}>
                <ShoppingCart size={20}/>
                <span className="cart-text">Корзина</span>
                {itemsCount > 0 && <span className="cart-badge">{itemsCount}</span>}
              </button>
              <button className="logout-desktop-btn desktop-only" onClick={handleLogoutRequest}>Выйти</button>
            </>
          ) : (
            <>
              <Link to="/login" className="auth-desktop-link desktop-only">Авторизация</Link>
              <Link to="/register" className="register-desktop-btn desktop-only">Регистрация</Link>
            </>
          )}
        </div>
      </div>
      <div className={`mobile-menu-overlay ${isMobileMenuOpen ? 'open' : ''}`} onClick={() => setIsMobileMenuOpen(false)}/>
      <div className={`mobile-menu ${isMobileMenuOpen ? 'open' : ''}`}>
        <div className="mobile-menu-header">
          <img src={companyLogo} alt="Логотип"/>
          <button className="mobile-menu-close-btn" onClick={() => setIsMobileMenuOpen(false)}><X size={20}/></button>
        </div>
        <nav className="mobile-nav">
          <Link to="/#menu-section" className="mobile-nav-link" onClick={scrollToMenu}>Меню</Link>
          <Link to="/about" className="mobile-nav-link" onClick={scrollToAboutStart}>О нас</Link>
          <Link to="/reviews" className="mobile-nav-link" onClick={scrollToReviewsStart}>Отзывы</Link>
        </nav>
        <div className="mobile-auth-section">
          {user ? (
            <button className="mobile-logout-btn" onClick={handleLogoutRequest}>Выйти</button>
          ) : (
            <>
              <Link to="/login" className="mobile-login-link" onClick={() => setIsMobileMenuOpen(false)}>Авторизация</Link>
              <Link to="/register" className="mobile-register-link" onClick={() => setIsMobileMenuOpen(false)}>Регистрация</Link>
            </>
          )}
        </div>
      </div>
      {showLogoutModal && (
        <div className="modal-overlay" onClick={handleLogoutCancel}>
          <div className="modal-content" onClick={(e) => e.stopPropagation()}>
            <h3>Подтверждение выхода</h3>
            <p>Вы уверены, что хотите выйти из аккаунта?</p>
            <div className="modal-actions">
              <button className="modal-cancel-btn" onClick={handleLogoutCancel}>Отмена</button>
              <button className="modal-confirm-btn" onClick={handleLogoutConfirm}>Выйти</button>
            </div>
          </div>
        </div>
      )}
    </header>
  );
};