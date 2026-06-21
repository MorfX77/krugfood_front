import { Header } from '../../components/Index/Header/Header';
import { Footer } from '../../components/Index/Footer/Footer';
import { CartModal } from '../../components/Index/Cart/CartModal';
import { Users, Truck, Heart, Torus, Tractor, Locate, Package2} from 'lucide-react';
import { Link, useNavigate } from 'react-router-dom';

const Abouts = () => {
  const navigate = useNavigate();
  const scrollToMenu = (e: React.MouseEvent<HTMLAnchorElement>) => {
    e.preventDefault();
    if (window.location.pathname !== '/') {
      navigate('/');
      setTimeout(() => {
        const menuElement = document.getElementById('menu-section');
        if (menuElement) {
          menuElement.scrollIntoView({ behavior: 'smooth' });
        }
      }, 100);
    } else {
      const menuElement = document.getElementById('menu-section');
      if (menuElement) {
        menuElement.scrollIntoView({ behavior: 'smooth' });
      }
    }
  };
  const stats_data = [
    { icon: <Users size={32} />, value: '10 000+', label: 'Довольных клиентов' },
    { icon: <Truck size={32} />, value: '30 мин', label: 'Среднее время доставки' },
    { icon: <Heart size={32} />, value: '5 лет', label: 'Работаем с любовью' }
  ];
  
  const advantages = [
    {
      icon: <Torus size={36} />,
      title: 'Свежее тесто каждый день',
      text: 'Никакой заморозки! Готовим тесто каждое утро по секретному рецепту'
    },
    {
      icon: <Tractor size={36} />,
      title: 'Фермерские продукты',
      text: 'Работает напрямую с фермерами - только натуральные ингредиенты'
    },
    {
      icon: <Package2 size={36} />,
      title: 'На 30% больше начинки',
      text: 'Мы не жадничаем! Сравни с конкурентами и убедись сам'
    },
    {
      icon: <Locate size={36} />,
      title: 'Локальный бизнес',
      text: 'Поддержи своих! Каждый рубль остаётся в нашем городе'
    }
  ];
  return (
    <div className="abouts-page">
      <Header />
      <main className="abouts-main" id='about-start'>
        <section className="abouts-hero">
          <div className="container">
            <h1 className="abouts-hero-title">
              О нашей <span className="gradient-text">пиццерии</span>
            </h1>
            <p className="abouts-hero-subtitle">
              Мы готовим пиццу с душой, используя только лучшие ингредиенты
            </p>
          </div>
        </section>
        <section className="abouts-stats">
          <div className="container">
            <div className="stats-grid">
              {stats_data.map((stat, index) => (
                <div key={index} className="stat-card">
                  <div className="stat-icon gradient-text">{stat.icon}</div>
                  <div className="stat-value">{stat.value}</div>
                  <div className="stat-label">{stat.label}</div>
                </div>
              ))}
            </div>
          </div>
        </section>
        <section className="abouts-advantages">
          <div className="container">
            <h2 className="about-section-title">Почему выбирают нас</h2>
            <div className="advantages-grid">
              {advantages.map((advantage, index) => (
                <div key={index} className="advantage-card">
                  <div className="advantage-icon gradient-text">{advantage.icon}</div>
                  <h3 className="advantage-title">{advantage.title}</h3>
                  <p className="advantage-text">{advantage.text}</p>
                </div>
              ))}
            </div>
          </div>
        </section>
        <section className="abouts-story">
          <div className="container">
            <div className="story-content">
              <h2 className="about-section-title">Наша история</h2>
              <p className="story-text">
                Всё началось в 2023 году с небольшой точки фаст-фуда, где мы кормили
                студентов и рабочих горячими хот-догами и бургерами. Простая еда,
                но готовили мы её с душой — поэтому к нам всегда выстраивались очереди.
              </p>
              <p className="story-text">
                Но настоящая страсть нашей команды всегда была — итальянская пицца.
                Мы мечтали о тонком хрустящем тесте, ароматном соусе и идеальном сочетании
                ингредиентов. И в 2026 году мы решились на смелый шаг — закрыли нашу точку
                и открыли собственную пиццерию.
              </p>
              <p className="story-text">
                Первое время мы учились у итальянских мастеров, экспериментировали с рецептами
                и искали идеальный баланс вкуса. Сегодня наша пиццерия — это место, куда
                возвращаются снова и снова. Мы сохранили любовь к своему делу и принципы
                честного продукта: только свежие ингредиенты, только ручная работа, только
                лучший сервис.
              </p>
              <p className="story-text">
                Каждый день мы радуем гостей ароматной пиццей, быстрой доставкой и уютной
                атмосферой. Приходите к нам сами или заказывайте доставку — мы будем рады
                накормить вас вкусно!
              </p>
            </div>
          </div>
        </section>
        <section className="abouts-cta">
          <div className="container">
            <h2 className="cta-title">Попробуйте нашу пиццу сегодня!</h2>
            <p className="cta-text">Закажите сейчас и получите скидку на первый заказ</p>
            <Link to="/#menu-section" className="cta-btn" onClick={scrollToMenu}>
              Перейти в меню
            </Link>
          </div>
        </section>
      </main>
      <Footer />
      <CartModal />
    </div>
  );
};
export default Abouts;