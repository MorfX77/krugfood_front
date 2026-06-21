import { useNavigate, useLocation, Link } from 'react-router-dom';
import { useState, useEffect } from 'react';
// @ts-ignore

import companyLogo from '../../../images/Logo.svg';
export const Footer = () => {
  const navigate = useNavigate();
  const location = useLocation();
  const [isMobileMenuOpen, setIsMobileMenuOpen] = useState(false);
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
  const scrollToCategory = (categoryId: string) => {
    const scrollToElement = () => {
      const categoryElements = document.querySelectorAll('.category-section');
      for (let i = 0; i < categoryElements.length; i++) {
        const titleElement = categoryElements[i].querySelector('.category-title');
        if (titleElement && titleElement.textContent === categoryId) {
          categoryElements[i].scrollIntoView({
            behavior: 'smooth',
            block: 'start'
          });
          break;
        }
      }
    };
    if (location.pathname === '/') {
      scrollToElement();
    } else {
      navigate('/');
      setTimeout(scrollToElement, 500);
    }
  };
  const scrollToAboutStart = (e: React.MouseEvent<HTMLAnchorElement>) => {
    e.preventDefault();
    if (window.location.pathname !== '/about') {
      navigate('/about');
      setTimeout(() => {
        const aboutElement = document.getElementById('about-start');
        if (aboutElement) {
          aboutElement.scrollIntoView({ behavior: 'smooth' });
        }
      }, 100);
    } else {
      const aboutElement = document.getElementById('about-start');
      if (aboutElement) {
        aboutElement.scrollIntoView({ behavior: 'smooth' });
      }
    }
    setIsMobileMenuOpen(false);
  };
  const scrollToReviewsStart = (e: React.MouseEvent<HTMLAnchorElement>) => {
    e.preventDefault();
    if (window.location.pathname !== '/reviews') {
      navigate('/reviews');
      setTimeout(() => {
        const reviewElement = document.getElementById('reviews-start');
        if (reviewElement) {
          reviewElement.scrollIntoView({ behavior: 'smooth' });
        }
      }, 100);
    } else {
      const reviewElement = document.getElementById('reviews-start');
      if (reviewElement) {
        reviewElement.scrollIntoView({ behavior: 'smooth' });
      }
    }
    setIsMobileMenuOpen(false);
  };
  return (
    <footer className="footer">
      <div className="footer-container">
        <div className="footer-column">
          <h3>Меню</h3>
          <div className="footer-links">
            <button className="footer-link" onClick={() => scrollToCategory('Пиццы')}>Пиццы</button>
            <button className="footer-link" onClick={() => scrollToCategory('Напитки')}>Напитки</button>
            <button className="footer-link" onClick={() => scrollToCategory('Закуски')}>Закуски</button>
            <button className="footer-link" onClick={() => scrollToCategory('Комбо')}>Комбо</button>
          </div>
        </div>
        <div className="footer-column">
          <h3>Контакты</h3>
          <div className="footer-links">
            <span className="footer-link">8 800 555-35-35</span>
            <span className="footer-link">info@pizzashop.ru</span>
            <span className="footer-link">ул. Пушкина, д. 52</span>
          </div>
        </div>
        <div className="footer-column">
          <h3>Навигация</h3>
          <div className="footer-links">
            <Link to='/about#about-start' className="footer-link" onClick={scrollToAboutStart}>О нас</Link>
            <Link to='/reviews' className="footer-link" onClick={scrollToReviewsStart}>Отзывы</Link>
          </div>
        </div>
      </div>
      <div className="footer-bottom">
        <Link to='/'><img src={companyLogo} alt="Логотип" /></Link>
        &copy; 2026 КругФуд Пицца. Все права защищены
      </div>
    </footer>
  );
};