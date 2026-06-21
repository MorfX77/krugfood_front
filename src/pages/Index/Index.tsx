import { useEffect, useState } from 'react';
import { useLocation } from 'react-router-dom';
import $api from '../../api/clientAxios';
import { ShoppingCart } from 'lucide-react';
import ProductCard from '../../components/Index/Products/ProductCard';
import { Link, useNavigate } from 'react-router-dom';
import type {
  Product,
  Category,
  Promotion,
  Condition,
  PizzaSize
} from '../../types/models';
// @ts-ignore
import BannerPizzaBehind from '../../images/Banner-pizza-behind.svg';
// @ts-ignore
import BannerPizza from '../../images/Banner-pizza.svg';

const SELLABLE_CATEGORIES = ['Пиццы', 'Напитки', 'Закуски', 'Комбо'];
const CATEGORY_HASH_MAP: Record<string, string> = {
  'Пиццы': 'pizza',
  'Напитки': 'drinks',
  'Закуски': 'snacks',
  'Комбо': 'combo',
};
const HASH_CATEGORY_MAP = Object.fromEntries(
  Object.entries(CATEGORY_HASH_MAP).map(([k, v]) => [v, k])
);

export const HomePage = () => {
  const location = useLocation();
  const navigate = useNavigate();
  const [allProducts, setAllProducts] = useState<Record<string, Product[]>>({});
  const [sellableCategories, setSellableCategories] = useState<Category[]>([]);
  const [promotions, setPromotions] = useState<Promotion[]>([]);
  const [pizzaSizes, setPizzaSizes] = useState<PizzaSize[]>([]);
  const [selectedCategoryId, setSelectedCategoryId] = useState<number | null>(null);
  const [selectedCategoryName, setSelectedCategoryName] = useState<string>('Все');
  const [loading, setLoading] = useState(true);
  const [loadingProducts, setLoadingProducts] = useState(false);
  const [currentPromoSlide, setCurrentPromoSlide] = useState(0);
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
  const fetchPizzaSizes = async () => {
    try {
      const response = await $api.get('/pizza-sizes');
      let sizesData: PizzaSize[] = [];
      if (Array.isArray(response.data)) {
        sizesData = response.data.map((item: any) => ({
          id: item.pk_pizza_size || item.id,
          pk_pizza_size: item.pk_pizza_size,
          size_name: item.size_name,
          size: item.size
        }));
      } else if (response.data && response.data.pizza_sizes) {
        sizesData = response.data.pizza_sizes.map((item: any) => ({
          id: item.pk_pizza_size || item.id,
          pk_pizza_size: item.pk_pizza_size,
          size_name: item.size_name,
          size: item.size
        }));
      }
      setPizzaSizes(sizesData);
      return sizesData;
    } catch (e) {
      const fallbackSizes: PizzaSize[] = [
        { id: 1, pk_pizza_size: 1, size_name: 'Small', size: 25 },
        { id: 2, pk_pizza_size: 2, size_name: 'Medium', size: 30 },
        { id: 3, pk_pizza_size: 3, size_name: 'Big', size: 35 }
      ];
      setPizzaSizes(fallbackSizes);
      return fallbackSizes;
    }
  };
  const fetchConditions = async () => {
    try {
      const response = await $api.get('/conditions');
      let conditionsData: Record<number, Condition> = {};
      if (Array.isArray(response.data)) {
        response.data.forEach((item: any) => {
          conditionsData[item.pk_condition || item.id] = {
            id: item.pk_condition || item.id,
            pk_condition: item.pk_condition,
            content: item.content
          };
        });
      } else if (response.data && response.data.conditions) {
        response.data.conditions.forEach((item: any) => {
          conditionsData[item.pk_condition || item.id] = {
            id: item.pk_condition || item.id,
            pk_condition: item.pk_condition,
            content: item.content
          };
        });
      }
      return conditionsData;
    } catch (e) {
      console.error('Ошибка загрузки условий:', e);
      return {};
    }
  };
  const loadAllSellableProducts = async () => {
    setLoadingProducts(true);
    try {
      const productsByCategory: Record<string, Product[]> = {};
      for (const cat of sellableCategories.filter(c => c.id !== null)) {
        try {
          const response = await $api.get(`/categories/${cat.id}/products`);
          const categoryData = response.data.category;
          if (categoryData && categoryData.products) {
            const filteredProducts = categoryData.products
              .filter((p: any) => p.on_sale === true)
              .map((item: any) => ({
                id: item.pk_product || item.id,
                pk_product: item.pk_product,
                name: item.name,
                price: Number(item.price) || 0,
                description: item.description || '',
                on_sale: item.on_sale || false,
                manufacture: item.manufacture,
                image: item.image || null,
                image_list: item.image_list || null,
                fk_category: cat.id,
                categoryName: cat.name,
                fk_pizza_size: item.fk_pizza_size || null,
                weight: item.weight || null
              }));
            productsByCategory[cat.name] = filteredProducts;
          }
        } catch (err) {
          productsByCategory[cat.name] = [];
        }
      }
      setAllProducts(productsByCategory);
    } catch (error) {
      console.error('Ошибка загрузки всех продуктов:', error);
      setAllProducts(getFallbackProducts());
    } finally {
      setLoadingProducts(false);
    }
  };
  const loadProductsByCategory = async (categoryId: number) => {
    setLoadingProducts(true);
    try {
      const response = await $api.get(`/categories/${categoryId}/products`);
      const categoryData = response.data.category;
      const productsByCategory: Record<string, Product[]> = {};
      if (categoryData && categoryData.products) {
        const productsData = categoryData.products
          .filter((p: any) => p.on_sale === true)
          .map((item: any) => ({
            id: item.pk_product || item.id,
            pk_product: item.pk_product,
            name: item.name,
            price: Number(item.price) || 0,
            description: item.description || '',
            on_sale: item.on_sale || false,
            manufacture: item.manufacture,
            image: item.image || null,
            image_list: item.image_list || null,
            fk_category: categoryId,
            categoryName: categoryData.name,
            fk_pizza_size: item.fk_pizza_size || null,
            weight: item.weight || null
          }));
        productsByCategory[categoryData.name] = productsData;
      } else {
        productsByCategory[categoryData?.name || 'Категория'] = [];
      }
      setAllProducts(productsByCategory);
    } catch (error) {
      console.error('Ошибка загрузки продуктов по категории:', error);
      const categoryName = sellableCategories.find(c => c.id === categoryId)?.name || 'Категория';
      setAllProducts({
        [categoryName]: getFallbackProductsForCategory(categoryName)
      });
    } finally {
      setLoadingProducts(false);
    }
  };
  const getFallbackProducts = (): Record<string, Product[]> => {
    return {
      'Пиццы': [
        {
          id: 1, pk_product: 1, name: 'Пепперони', price: 599,
          description: 'Пикантная пепперони, увеличенная порция моцареллы, фирменный томатный соус',
          on_sale: true, fk_category: 1, categoryName: 'Пиццы', weight: 550, fk_pizza_size: 2,
          image: 'https://dodopizza-a.akamaihd.net/static/Img/Products/03c840b1ab824ccb8c05e38d29dbfbap_584x584.jpeg',
          image_list: null
        },
        {
          id: 2, pk_product: 2, name: 'Маргарита', price: 450,
          description: 'Увеличенная порция моцареллы, томаты, итальянские травы, фирменный томатный соус',
          on_sale: true, fk_category: 1, categoryName: 'Пиццы', weight: 550, fk_pizza_size: 2,
          image: 'https://dodopizza-a.akamaihd.net/static/Img/Products/3f695679f2e3423788a1e355c453051f_584x584.jpeg',
          image_list: null
        },
        {
          id: 3, pk_product: 3, name: 'Четыре сыра', price: 650,
          description: 'Сочетание моцареллы, горгонзолы, пармезана и феты',
          on_sale: true, fk_category: 1, categoryName: 'Пиццы', weight: 550, fk_pizza_size: 2,
          image: 'https://dodopizza-a.akamaihd.net/static/Img/Products/6d5c8d597f7e494b923d6c7ab2b13b12_584x584.jpeg',
          image_list: null
        }
      ],
    };
  };
  const getFallbackProductsForCategory = (categoryName: string): Product[] => {
    const allFallbackProducts = getFallbackProducts();
    return allFallbackProducts[categoryName] || [];
  };
  const getFallbackConditions = (): Record<number, Condition> => {
    return { 1: { id: 1, pk_condition: 1, content: 'Регистрация' } };
  };
  const getFallbackPromotions = (conditionsData: Record<number, Condition>): Promotion[] => {
    return [
      {
        id: 1, pk_promotion: 1, promocode: 'ABOBA', discount_percentage: 10,
        start_date: '2026-01-01 00:00:00', end_date: null, fk_condition: 1, is_active: 1,
        condition_content: conditionsData[1]?.content || 'Регистрация', isActive: true
      },
      {
        id: 3, pk_promotion: 3, promocode: 'DSA', discount_percentage: 12,
        start_date: '2026-01-01 00:00:00', end_date: null, fk_condition: 1, is_active: 1,
        condition_content: conditionsData[1]?.content || 'Регистрация', isActive: true
      },
      {
        id: 4, pk_promotion: 4, promocode: 'ZXC', discount_percentage: 13,
        start_date: '2026-01-01 00:00:00', end_date: null, fk_condition: 1, is_active: 1,
        condition_content: conditionsData[1]?.content || 'Регистрация', isActive: true
      }
    ];
  };
  useEffect(() => {
    const fetchCategoriesAndPromotions = async () => {
      try {
        const [catRes, promoRes] = await Promise.all([
          $api.get('/categories'),
          $api.get('/promotions')
        ]);
        const conditionsData = await fetchConditions();
        await fetchPizzaSizes();
        let categoriesData = catRes.data;
        if (Array.isArray(catRes.data)) {
          categoriesData = catRes.data.map((item: any) => ({
            id: item.pk_category || item.id,
            pk_category: item.pk_category,
            name: item.name
          }));
        } else if (catRes.data && catRes.data.categories) {
          categoriesData = catRes.data.categories.map((item: any) => ({
            id: item.pk_category || item.id,
            pk_category: item.pk_category,
            name: item.name
          }));
        }
        const sellableCats = (categoriesData || [])
          .filter((cat: Category) => SELLABLE_CATEGORIES.includes(cat.name))
          .map((cat: Category) => ({ id: cat.id, name: cat.name }));
        const categoriesWithAll = [
          { id: null, name: 'Все' },
          ...sellableCats
        ];
        setSellableCategories(categoriesWithAll);
        let promotionsData: Promotion[] = [];
        if (promoRes.data) {
          const rawData = promoRes.data;
          if (Array.isArray(rawData)) {
            promotionsData = rawData.map((item: any) => ({
              id: item.pk_promotion || item.id,
              pk_promotion: item.pk_promotion,
              promocode: item.promocode || 'ПРОМОКОД',
              discount_percentage: item.discount_percentage || 0,
              start_date: item.start_date,
              end_date: item.end_date,
              fk_condition: item.fk_condition,
              is_active: item.is_active === undefined ? 1 : item.is_active,
              condition_content: conditionsData[item.fk_condition]?.content || null,
              isActive: (item.is_active === 1 || item.is_active === undefined) && (
                item.end_date ? new Date(item.end_date) > new Date() : true
              )
            }));
          } else if (rawData && rawData.promotions) {
            promotionsData = rawData.promotions.map((item: any) => ({
              id: item.pk_promotion || item.id,
              pk_promotion: item.pk_promotion,
              promocode: item.promocode || 'ПРОМОКОД',
              discount_percentage: item.discount_percentage || 0,
              start_date: item.start_date,
              end_date: item.end_date,
              fk_condition: item.fk_condition,
              is_active: item.is_active === undefined ? 1 : item.is_active,
              condition_content: conditionsData[item.fk_condition]?.content || null,
              isActive: (item.is_active === 1 || item.is_active === undefined) && (
                item.end_date ? new Date(item.end_date) > new Date() : true
              )
            }));
          }
        }
        const activePromotions = promotionsData.filter(promo =>
          promo.isActive === true && promo.discount_percentage > 0
        );
        setPromotions(activePromotions);
        setSelectedCategoryId(null);
        setSelectedCategoryName('Все');
      } catch (e) {
        console.error('Ошибка загрузки данных, используем fallback:', e);
        const MOCK_CATEGORIES = [
          { id: null, name: 'Все' },
          { id: 1, name: 'Пиццы' },
          { id: 2, name: 'Напитки' },
          { id: 3, name: 'Закуски' },
          { id: 4, name: 'Комбо' }
        ];
        setSellableCategories(MOCK_CATEGORIES);
        setPizzaSizes([
          { id: 1, pk_pizza_size: 1, size_name: 'Small', size: 25 },
          { id: 2, pk_pizza_size: 2, size_name: 'Medium', size: 30 },
          { id: 3, pk_pizza_size: 3, size_name: 'Big', size: 35 }
        ]);
        const mockConditions = getFallbackConditions();
        const mockPromotions = getFallbackPromotions(mockConditions)
          .filter(p => p.isActive === true);
        setPromotions(mockPromotions);
        setSelectedCategoryId(null);
        setSelectedCategoryName('Все');
        setAllProducts(getFallbackProducts());
      } finally {
        setLoading(false);
      }
    };
    fetchCategoriesAndPromotions();
  }, []);
  useEffect(() => {
    if (sellableCategories.length > 0 && !loading) {
      if (selectedCategoryId === null) {
        loadAllSellableProducts();
      } else {
        loadProductsByCategory(selectedCategoryId);
      }
    }
  }, [selectedCategoryId, sellableCategories, loading]);
  useEffect(() => {
    if (!loading && sellableCategories.length > 0) {
      const hash = location.hash.replace('#', '');
      if (hash) {
        const categoryName = HASH_CATEGORY_MAP[hash];
        if (categoryName) {
          const category = sellableCategories.find(c => c.name === categoryName);
          if (category && category.id != null) {
            setSelectedCategoryId(category.id);
            setSelectedCategoryName(category.name);
          }
        } else {
          setSelectedCategoryId(null);
          setSelectedCategoryName('Все');
        }
      } else {
        setSelectedCategoryId(null);
        setSelectedCategoryName('Все');
      }
    }
  }, [loading, sellableCategories, location.hash]);
  const handleCategorySelect = (categoryId: number | null, categoryName: string) => {
    if (categoryId === null) {
      window.location.hash = '';
    } else {
      const hashKey = CATEGORY_HASH_MAP[categoryName] || categoryName.toLowerCase();
      window.location.hash = hashKey;
    }
  };
  const totalProductsCount = Object.values(allProducts).reduce(
    (total, products) => total + products.length, 0
  );
  const renderPromotions = () => {
    if (!promotions.length) return null;
    const sortedPromotions = [...promotions].sort(
      (a, b) => (b.discount_percentage || 0) - (a.discount_percentage || 0)
    );
    const PROMOS_PER_PAGE = 4;
    const totalSlides = Math.ceil(sortedPromotions.length / PROMOS_PER_PAGE);
    const startIndex = currentPromoSlide * PROMOS_PER_PAGE;
    const visiblePromotions = sortedPromotions.slice(startIndex, startIndex + PROMOS_PER_PAGE);
    const goToSlide = (slideIndex: number) => {
      setCurrentPromoSlide(slideIndex);
    };
    const nextSlide = () => {
      setCurrentPromoSlide((prev) => (prev + 1) % totalSlides);
    };
    const prevSlide = () => {
      setCurrentPromoSlide((prev) => (prev - 1 + totalSlides) % totalSlides);
    };
    return (
      <section className="promotions-section">
        <h2 className="section-title">Акции</h2>
        <div className="promotions-carousel-container">
          {totalSlides > 1 && (
            <button className="carousel-nav carousel-prev" onClick={prevSlide} aria-label="Предыдущие акции">‹</button>
          )}
          <div className="promotions-grid">
            {visiblePromotions.map(promo => (
              <div key={promo.id} className="promotion-card">
                {promo.condition_content && (
                  <div className="promotion-header">
                    <h3 className="condition-text">{promo.condition_content}</h3>
                  </div>
                )}
                <div className="promotion-condition">
                  <span className="promotion-code">Промокод: {promo.promocode}</span>
                </div>
                <p className="promotion-description">Скидка {promo.discount_percentage}% на весь заказ</p>
                {promo.end_date && (
                  <div className="promotion-expiry">
                    Действует до: {new Date(promo.end_date).toLocaleDateString('ru-RU', {
                      day: 'numeric', month: 'long', year: 'numeric'
                    })}
                  </div>
                )}
                <div className="promotion-decoration">%</div>
              </div>
            ))}
          </div>
          {totalSlides > 1 && (
            <button className="carousel-nav carousel-next" onClick={nextSlide} aria-label="Следующие акции">›</button>
          )}
        </div>
        {totalSlides > 1 && (
          <div className="carousel-dots">
            {Array.from({ length: totalSlides }).map((_, index) => (
              <button key={index} className={`carousel-dot ${currentPromoSlide === index ? 'active' : ''}`} onClick={() => goToSlide(index)} aria-label={`Перейти к слайду ${index + 1}`}/>
            ))}
          </div>
        )}
      </section>
    );
  };
  const renderProducts = () => {
    if (loadingProducts) {
      return (
        <div className="loading-container">
          <div className="spinner"></div>
          <p>Загрузка товаров...</p>
        </div>
      );
    }
    if (totalProductsCount === 0) {
      return (
        <div className="empty-state">
          <div className="empty-state-icon"><ShoppingCart size={20} /></div>
          <h3>
            {selectedCategoryName === 'Все'
              ? 'Нет доступных товаров'
              : `Товары в категории "${selectedCategoryName}" отсутствуют`}
          </h3>
          <p>
            {selectedCategoryName === 'Все'
              ? 'Все товары временно недоступны'
              : 'Попробуйте выбрать другую категорию'}
          </p>
        </div>
      );
    }
    if (selectedCategoryId === null) {
      return (
        <>
          {sellableCategories
            .filter(cat => cat.id !== null && allProducts[cat.name]?.length > 0)
            .map(category => (
              <div key={category.id} className="category-section">
                <h2 className="category-title">{category.name}</h2>
                <div className="products-grid">
                  {allProducts[category.name]?.map(product => (
                    <ProductCard key={product.id} product={product} pizzaSizes={pizzaSizes} />
                  ))}
                </div>
              </div>
            ))
          }
        </>
      );
    } else {
      const currentCategory = sellableCategories.find(cat => cat.id === selectedCategoryId);
      const products = allProducts[currentCategory?.name || ''] || [];
      return (
        <>
          <div className="category-section">
            <h2 className="category-title">{currentCategory?.name}</h2>
            <div className="products-grid">
              {products.map(product => (
                <ProductCard key={product.id} product={product} pizzaSizes={pizzaSizes} />
              ))}
            </div>
          </div>
        </>
      );
    }
  };
  if (loading) {
    return (
      <div className="loading-container">
        <div className="spinner"></div>
        <p>Загрузка меню...</p>
      </div>
    );
  }
  return (
    <div className="home-page">
      <section className="hero-banner container">
        <div className="hero-content">
          <h1 className="hero-title">Пицца, которая заставит тебя <span className="gradient-text">забыть про сетевики</span></h1>
          <div className="hero-subtitle">
            <p className="subtitle-primary">Готовим с любовью. Доставляем с заботой. Каждый день <br />- как в первый раз.</p>
            <p className="subtitle-secondary">Круглое совершенство в каждом укусе!</p>
          </div>
          <Link to="/#menu-section" className="order-button" onClick={scrollToMenu}>Сделать заказ!</Link>
        </div>
        <div className="hero-images">
          <img src={BannerPizzaBehind} alt="Фон пиццы" className="hero-bg-image float-up-down" />
          <img src={BannerPizza} alt="Вкусная пицца" className="hero-main-image rotate-pizza" />
        </div>
      </section>
      <div className="container">
        <section id="menu-section" className="menu-section">
          <div className="container">
            <div className="menu-header">
              <h2 className="menu-title">Меню</h2>
              <p className="menu-subtitle">Выбери свой идеальный круг</p>
            </div>
            <div className="category-tabs">
              {sellableCategories.map(cat => (
                <button key={cat.id || 'all'} className={`category-tab ${selectedCategoryId === cat.id ? 'active' : ''}`} onClick={() => handleCategorySelect(cat.id, cat.name)} disabled={loadingProducts}>{cat.name}</button>
              ))}
            </div>
            {renderProducts()}
          </div>
        </section>
        {renderPromotions()}
      </div>
    </div>
  );
};