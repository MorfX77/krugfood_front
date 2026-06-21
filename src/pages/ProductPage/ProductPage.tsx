import type { Product, PizzaSize } from '../../types/models';
import {
  getPizzaWeightBySizeId,
  getPizzaWeightString,
  getPizzaSizeInCm,
  getDefaultImage,
  calculateProductWeight,
  PIZZA_SIZE_CONFIG
} from '../../types/models';
import { useCart } from '../../context/CartContext';
import { useState, useEffect } from 'react';
import $api from '../../api/clientAxios';
import { useParams, useNavigate } from 'react-router-dom';
import { Plus, Check, ArrowLeft, Loader2 } from 'lucide-react';
import { useAuth } from '../../context/AuthContext';

interface PriceBySize { [sizeId: number]: number; }
interface Topping { id: number; pk_product: number; name: string; price: number; image: string | null; selected: boolean; }
interface SizeScale { [key: number]: number; }

const ProductPage = () => {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const { addToCart, openCart } = useCart();
  const { user } = useAuth();
  const [product, setProduct] = useState<Product | null>(null);
  const [loading, setLoading] = useState(true);
  const [pizzaSizes, setPizzaSizes] = useState<PizzaSize[]>([]);
  const [selectedSize, setSelectedSize] = useState<number>(2);
  const [pricesBySize, setPricesBySize] = useState<PriceBySize>({});
  const [loadingPrices, setLoadingPrices] = useState(false);
  const [weights, setWeights] = useState<Record<number, number>>({});
  const [loadingWeights, setLoadingWeights] = useState(false);
  const [recipe, setRecipe] = useState<any[]>([]);
  const [loadingRecipe, setLoadingRecipe] = useState(false);
  const [toppings, setToppings] = useState<Topping[]>([]);
  const [loadingToppings, setLoadingToppings] = useState(false);
  const [excludedIngredients, setExcludedIngredients] = useState<number[]>([]);
  const [isDeleting, setIsDeleting] = useState<number | null>(null);
  const [imageScale, setImageScale] = useState<number>(1);
  const [isAnimating, setIsAnimating] = useState<boolean>(false);
  const [categoryName, setCategoryName] = useState<string>('');
  const [isAvailable, setIsAvailable] = useState<boolean>(true);
  const [checkingAvailability, setCheckingAvailability] = useState<boolean>(false);

  const isPizza = categoryName === 'Пиццы';
  const sizeScales: SizeScale = { 1: 0.85, 2: 1.0, 3: 1.15 };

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

  const fetchWeights = async (productId: number) => {
    setLoadingWeights(true);
    try {
      const response = await $api.get(`/weights/product/${productId}`);
      const weightsData: Record<number, number> = {};
      if (Array.isArray(response.data)) {
        response.data.forEach((item: any) => {
          if (item.fk_pizza_size) weightsData[item.fk_pizza_size] = parseInt(item.count) || 0;
        });
      } else if (response.data.weights) {
        response.data.weights.forEach((item: any) => {
          if (item.fk_pizza_size) weightsData[item.fk_pizza_size] = parseInt(item.count) || 0;
        });
      }
      setWeights(weightsData);
    } catch (error) {
      console.error('Ошибка загрузки весов:', error);
    } finally {
      setLoadingWeights(false);
    }
  };

  const fetchToppings = async () => {
    setLoadingToppings(true);
    try {
      const catResponse = await $api.get('/categories');
      const categories = catResponse.data.categories || catResponse.data;
      const toppingsCategory = Array.isArray(categories) ? categories.find((c: any) => c.name === 'Добавки') : null;
      if (!toppingsCategory) {
        setToppings([]);
        return;
      }
      const prodResponse = await $api.get(`/categories/${toppingsCategory.pk_category}/products`);
      const products = prodResponse.data?.category?.products || [];
      const toppingsData: Topping[] = products.map((p: any) => ({
        id: p.pk_product,
        pk_product: p.pk_product,
        name: p.name,
        price: Number(p.price) || 0,
        image: p.image || null,
        selected: false,
      }));
      setToppings(toppingsData);
    } catch (error) {
      console.error('Ошибка загрузки добавок:', error);
      setToppings([]);
    } finally {
      setLoadingToppings(false);
    }
  };

  const getProductCategory = async (productId: number): Promise<string> => {
    try {
      const categoriesResponse = await $api.get('/categories');
      const categories = categoriesResponse.data.categories || categoriesResponse.data;
      for (const cat of categories) {
        try {
          const response = await $api.get(`/categories/${cat.pk_category}/products`);
          if (response.data.category?.products) {
            const found = response.data.category.products.find((p: any) => p.pk_product === productId);
            if (found) { setCategoryName(cat.name); return cat.name; }
          }
        } catch (e) { continue; }
      }
    } catch (error) { console.error('Ошибка при получении категорий:', error); }
    const fallbackCat = 'Другое';
    setCategoryName(fallbackCat);
    return fallbackCat;
  };

  const checkProductAvailability = async () => {
    if (!product?.id || !isPizza) return;
    setCheckingAvailability(true);
    try {
      const response = await $api.get(`/products/${product.id}/availability`, {
        params: { size: selectedSize },
      });
      setIsAvailable(response.data.available);
    } catch (err) {
      console.error('Ошибка проверки доступности:', err);
      setIsAvailable(false);
    } finally {
      setCheckingAvailability(false);
    }
  };

  useEffect(() => {
    if (product?.id && isPizza) {
      checkProductAvailability();
    }
  }, [product?.id, selectedSize, isPizza]);

  useEffect(() => {
    const fetchProduct = async () => {
      if (!id) return;
      try {
        setLoading(true);
        await fetchPizzaSizes();
        const productResponse = await $api.get(`/products/${id}`);
        let productData = productResponse.data;
        if (productData.product) productData = productData.product;
        const category = await getProductCategory(parseInt(id));
        if (category === 'Пиццы') {
          try {
            const pricesResponse = await $api.get(`/pizza-prices/product/${id}`);
            if (pricesResponse.data.prices) {
              const prices: PriceBySize = {};
              pricesResponse.data.prices.forEach((priceItem: any) => { prices[priceItem.fk_pizza_size] = priceItem.price_by_size; });
              setPricesBySize(prices);
            }
          } catch (error) { console.error('Ошибка загрузки цен:', error); }
          await fetchWeights(parseInt(id));
          await fetchToppings();
        }
        setProduct({
          id: productData.pk_product,
          pk_product: productData.pk_product,
          name: productData.name,
          price: Number(productData.price) || 0,
          description: productData.description || '',
          on_sale: productData.on_sale === 1 || productData.on_sale === true,
          manufacture: productData.manufacture,
          image: productData.image || null,
          image_list: productData.image_list || null,
          fk_category: null,
          categoryName: category,
          fk_pizza_size: null,
          weight: null
        });
      } catch (error) { console.error('Ошибка загрузки товара:', error); } finally { setLoading(false); }
    };
    fetchProduct();
  }, [id]);

  useEffect(() => {
    const loadRecipe = async () => {
      if (!product?.id || !isPizza || !product?.on_sale) return;
      setLoadingRecipe(true);
      try {
        const response = await $api.get(`/products/${product.id}/recipe`);
        let recipeData = [];
        if (response.data.recipe && Array.isArray(response.data.recipe)) recipeData = response.data.recipe;
        if (recipeData.length > 0) {
          const formattedRecipe = recipeData.map((item: any) => ({
            id: item.id,
            ingredient: item.ingredient,
            count: item.count,
            unit: item.unit
          }));
          setRecipe(formattedRecipe);
        } else setRecipe([]);
      } catch (error) { console.error('Ошибка загрузки рецепта:', error); setRecipe([]); } finally { setLoadingRecipe(false); }
    };
    loadRecipe();
  }, [product?.id, product?.on_sale, isPizza]);

  const handleSizeChange = (sizeId: number) => {
    if (sizeId === selectedSize) return;
    setIsAnimating(true);
    setSelectedSize(sizeId);
    setImageScale(sizeScales[sizeId] * 0.95);
    setTimeout(() => {
      setImageScale(sizeScales[sizeId]);
      setTimeout(() => setIsAnimating(false), 200);
    }, 150);
  };

  const handleToppingToggle = (toppingId: number) => {
    setToppings(prev => prev.map(topping => topping.id === toppingId ? { ...topping, selected: !topping.selected } : topping));
  };

  const handleToggleExclude = (ingredientId: number) => {
    setExcludedIngredients(prev => prev.includes(ingredientId) ? prev.filter(id => id !== ingredientId) : [...prev, ingredientId]);
  };

  const handleDeleteIngredientFromRecipe = async (structureId: number) => {
    const roleId = Number(user?.role_id || user?.fk_role || user?.role);
    if (!user || ![1, 2].includes(roleId)) {
      alert("Нет прав на удаление ингредиента");
      return;
    }
    if (!window.confirm("Удалить ингредиент из рецепта?")) return;
    setIsDeleting(structureId);
    try {
      await $api.delete(`/products/${product!.id}/recipe/ingredients/${structureId}`);
      const response = await $api.get(`/products/${product!.id}/recipe`);
      let recipeData = [];
      if (response.data.recipe && Array.isArray(response.data.recipe)) recipeData = response.data.recipe;
      if (recipeData.length > 0) {
        const formattedRecipe = recipeData.map((item: any) => ({
          id: item.id,
          ingredient: item.ingredient,
          count: item.count,
          unit: item.unit
        }));
        setRecipe(formattedRecipe);
      } else setRecipe([]);
      alert("Ингредиент удалён из рецепта");
    } catch (err) { console.error(err); alert("Ошибка удаления"); } finally { setIsDeleting(null); }
  };

  const handleAddToCart = () => {
    if (!product?.on_sale) { alert('Этот продукт временно не продается'); return; }
    if (!isAvailable) { alert('Товар временно недоступен из-за отсутствия ингредиентов'); return; }
    const currentSize = selectedSize;
    const basePrice = isPizza ? getPriceForSize(currentSize) : Number(product.price);
    const toppingsPrice = getSelectedToppingsPrice();
    const finalPrice = basePrice + toppingsPrice;
    const selectedToppingsList = toppings.filter(t => t.selected).map(t => t.name);
    const selectedToppingsStr = selectedToppingsList.join(', ');
    const productToAdd: Product = {
      id: product.id,
      pk_product: product.pk_product,
      name: product.name + (selectedToppingsList.length > 0 ? ` + ${selectedToppingsStr}` : ''),
      price: finalPrice,
      description: product.description,
      on_sale: product.on_sale,
      image: product.image,
      categoryName: product.categoryName,
      fk_category: product.fk_category ?? null,
      fk_pizza_size: isPizza ? currentSize : product.fk_pizza_size,
      weight: isPizza ? getProductWeightBySize(currentSize) : product.weight,
      _finalPrice: true
    };
    addToCart(productToAdd, true, excludedIngredients);
    setExcludedIngredients([]);
    setToppings(prev => prev.map(t => ({ ...t, selected: false })));
  };

  const getProductWeightBySize = (sizeId?: number | null): number => {
    if (!sizeId) return getPizzaWeightBySizeId(2);
    if (weights[sizeId]) return weights[sizeId];
    return getPizzaWeightBySizeId(sizeId);
  };

  const getPriceForSize = (sizeId: number): number => {
    if (pricesBySize[sizeId] && !isNaN(pricesBySize[sizeId])) return pricesBySize[sizeId];
    const basePrice = product?.price || 0;
    const multipliers: Record<number, number> = { 1: 0.8, 2: 1.0, 3: 1.2 };
    const multiplier = multipliers[sizeId] || 1.0;
    return Math.round(basePrice * multiplier);
  };

  const getSelectedToppingsPrice = (): number => toppings.filter(t => t.selected).reduce((sum, t) => sum + t.price, 0);
  const getSelectedToppingsCount = (): number => toppings.filter(t => t.selected).length;

  const availableSizes = pizzaSizes.filter(size => [1, 2, 3].includes(size.id)).map(size => {
    const dbWeight = weights[size.id];
    const configWeight = PIZZA_SIZE_CONFIG[size.id]?.weight || 550;
    const price = getPriceForSize(size.id);
    return { ...size, sizeCm: getPizzaSizeInCm(size.id), price, weight: dbWeight || configWeight, weightString: dbWeight ? `${dbWeight} г` : getPizzaWeightString(size.id), isFromDb: !!dbWeight };
  });

  const totalPrice = product ? (isPizza ? getPriceForSize(selectedSize) : product.price) + getSelectedToppingsPrice() : 0;
  const currentWeight = product ? (isPizza ? `${getProductWeightBySize(selectedSize)} г` : calculateProductWeight(product, null)) : '';
  const showRecipe = isPizza && product?.on_sale && recipe.length > 0 && !loadingRecipe;

  if (loading) return <div className="loading-container"><div className="spinner"></div><p>Загрузка товара...</p></div>;
  if (!product) return <div className="empty-state"><div className="empty-state-icon">😕</div><h3>Товар не найден</h3></div>;
  if ((isPizza && loadingWeights) || (isPizza && loadingPrices) || (isPizza && loadingToppings)) {
    return <div className="product-page"><div className="product-page-image-container"><img src={product.image || getDefaultImage(product.categoryName)} alt={product.name} className="product-image" onError={(e) => { (e.target as HTMLImageElement).src = getDefaultImage(product.categoryName); }} /></div><div className="product-page-content"><h3 className="product-page-title">{product.name}</h3><p className="product-page-description">{product.description}</p><div className="product-page-loading"><span className="spinner-small"></span>Загрузка данных...</div></div></div>;
  }

  const canAddToCart = product.on_sale && isAvailable && !checkingAvailability;

  return (
    <div className="product-page">
      <div className="product-page-header">
        <button className="product-page-back-btn" onClick={() => navigate(-1)}><ArrowLeft size={20} /><span>Назад</span></button>
        <div className="product-page-breadcrumbs">
          <span className="product-page-breadcrumb" onClick={() => navigate('/')}>Меню</span><span className="product-page-breadcrumb-separator">/</span>
          <span className="product-page-breadcrumb" onClick={() => navigate(`/`)}>{categoryName || 'Категория'}</span><span className="product-page-breadcrumb-separator">/</span>
          <span className="product-page-breadcrumb product-page-breadcrumb-current">{product.name}</span>
        </div>
      </div>
      <div className="product-page-main">
        <div className="product-page-image-container">
          <div className={`product-page-image-wrapper ${isAnimating ? 'animating' : ''}`} style={{ transform: `scale(${imageScale})` }}>
            <img src={product.image || getDefaultImage(product.categoryName)} alt={product.name} className="product-image" onError={(e) => { (e.target as HTMLImageElement).src = getDefaultImage(product.categoryName); }} />
          </div>
        </div>
        <div className="product-page-content">
          <h3 className="product-page-title">{product.name}</h3>
          {product.description && <p className="product-page-description">{product.description}</p>}
          {isPizza && (
            <div className="product-page-recipe">
              <span className="product-page-recipe-label">Состав:</span>
              {loadingRecipe ? <div className="product-page-recipe-loading"><span className="spinner-small"></span>Загрузка состава...</div> : showRecipe ? (
                <div className="product-page-recipe-content">
                  <div className="product-page-recipe-ingredients">
                    {recipe.map(ing => (
                      <div key={ing.id} className="recipe-ingredient-item" style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                        <span>{ing.ingredient?.name}</span>
                        <label style={{ fontSize: '0.8rem', display: 'flex', alignItems: 'center', gap: '0.25rem' }}>
                          <input type="checkbox" checked={excludedIngredients.includes(ing.ingredient.id)} onChange={() => handleToggleExclude(ing.ingredient.id)} /> Без
                        </label>
                        {user && [1,2].includes(user.role) && (
                          <button onClick={() => handleDeleteIngredientFromRecipe(ing.id)} disabled={isDeleting === ing.id} style={{ marginLeft: 'auto', background: 'none', border: 'none', color: '#EF4444', cursor: 'pointer' }}>
                            {isDeleting === ing.id ? <Loader2 size={14} className="animate-spin" /> : '🗑️'}
                          </button>
                        )}
                      </div>
                    ))}
                  </div>
                </div>
              ) : <div className="product-page-recipe-content"><div className="product-page-recipe-ingredients"><span className="product-page-recipe-ingredient">Томатный соус</span><span className="product-page-recipe-ingredient">Моцарелла</span><span className="product-page-recipe-ingredient">Пепперони</span></div></div>}
            </div>
          )}
          {isPizza && product?.on_sale && availableSizes.length > 0 && (
            <div className="product-page-size-selector">
              <span className="product-page-section-label">Выберите размер:</span>
              <div className="product-page-size-buttons">
                {availableSizes.map(size => (
                  <button key={size.id} className={`product-page-size-btn ${selectedSize === size.id ? 'active' : ''}`} onClick={() => handleSizeChange(size.id)}>
                    <div className="product-page-size-btn-text">{size.sizeCm} см</div>
                    <div className="product-page-size-btn-price">{size.price} ₽</div>
                  </button>
                ))}
              </div>
            </div>
          )}
          {isPizza && toppings.length > 0 && (
            <div className="product-page-toppings">
              <div className="product-page-toppings-header"><span className="product-page-section-label">Добавки:</span>{getSelectedToppingsCount() > 0 && <span className="product-page-toppings-count">Выбрано: {getSelectedToppingsCount()}</span>}</div>
              <div className="product-page-toppings-grid">
                {toppings.map(topping => (
                  <button key={topping.id} className={`product-page-topping-btn ${topping.selected ? 'selected' : ''}`} onClick={() => handleToppingToggle(topping.id)}>
                    <div className="product-page-topping-info"><span className="product-page-topping-name">{topping.name}</span><span className="product-page-topping-price">+{topping.price} ₽</span></div>
                    <div className="product-page-topping-icon">{topping.selected ? <Check size={16} /> : <Plus size={16} />}</div>
                  </button>
                ))}
              </div>
            </div>
          )}
          <div className="product-page-footer-compact">
            <div className="product-page-price-section">
              <div className="product-page-price-block"><span className="product-page-price-label">Итого:</span><span className="product-page-price">{totalPrice} ₽</span>{currentWeight && <span className="product-page-weight">{currentWeight}</span>}</div>
              {getSelectedToppingsCount() > 0 && <div className="product-page-toppings-summary"><span className="product-page-toppings-summary-label">Добавки ({getSelectedToppingsCount()}):</span><span className="product-page-toppings-summary-price">+{getSelectedToppingsPrice()} ₽</span></div>}
            </div>
            <button className="product-page-add-to-cart-btn gradient-btn" onClick={handleAddToCart} disabled={!canAddToCart}>
              {checkingAvailability ? <Loader2 size={16} className="animate-spin" /> : (canAddToCart ? 'В корзину' : 'Раскупили')}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};

export default ProductPage;