import type { Product, PizzaSize } from '../../../types/models';
import {
  getPizzaWeightBySizeId,
  getPizzaWeightString,
  getPizzaSizeInCm,
  getDefaultImage,
  calculateProductWeight,
  PIZZA_SIZE_CONFIG
} from '../../../types/models';
import { useCart } from '../../../context/CartContext';
import { useState, useEffect } from 'react';
import $api from '../../../api/clientAxios';
import { useProductWeights } from '../../../hooks/useProductWeights';
import { Link } from 'react-router-dom';

interface PriceBySize {
  [sizeId: number]: number;
}
interface ProductCardProps {
  product: Product;
  pizzaSizes?: PizzaSize[];
}
const ProductCard = ({ product, pizzaSizes = [] }: ProductCardProps) => {
  const { addToCart } = useCart();
  const [recipe, setRecipe] = useState<string[]>([]);
  const [loadingRecipe, setLoadingRecipe] = useState(false);
  const [selectedSize, setSelectedSize] = useState<number>(2);
  const [pricesBySize, setPricesBySize] = useState<PriceBySize>({});
  const [loadingPrices, setLoadingPrices] = useState(false);
  const { weights, loading: loadingWeights } = useProductWeights(product.id);
  const [isAvailable, setIsAvailable] = useState<boolean>(true);
  const [checkingAvailability, setCheckingAvailability] = useState<boolean>(false);
  const isPizza = product.categoryName === 'Пиццы';

  const loadRecipe = async () => {
    if (!product.id) return;
    setLoadingRecipe(true);
    try {
      const response = await $api.get(`/products/${product.id}/recipe`, {
        params: { size: selectedSize },
      });
      let recipeData = [];
      if (response.data.recipe && Array.isArray(response.data.recipe)) {
        recipeData = response.data.recipe;
      }
      if (recipeData.length > 0) {
        const formattedRecipe = recipeData.map((item: any) => {
          const ingredientName = item.ingredient?.name ||
            item.fk_product_product?.name ||
            'Ингредиент';
          return `${ingredientName}`;
        });
        setRecipe(formattedRecipe);
      } else {
        setRecipe([]);
      }
    } catch (error) {
      console.error('Ошибка загрузки рецепта:', error);
      setRecipe([]);
    } finally {
      setLoadingRecipe(false);
    }
  };

  useEffect(() => {
    if (isPizza && product.on_sale && product.id) {
      loadRecipe();
    } else {
      setRecipe([]);
    }
  }, [product.id, product.on_sale, isPizza, selectedSize]);

  useEffect(() => {
    if (isPizza && product.on_sale && product.id) {
      loadPricesBySize();
    }
  }, [product.id, product.on_sale, isPizza]);

  const loadPricesBySize = async () => {
    if (!product.id) return;
    setLoadingPrices(true);
    try {
      const response = await $api.get(`/pizza-prices/product/${product.id}`);
      if (response.data.prices && Array.isArray(response.data.prices)) {
        const prices: PriceBySize = {};
        response.data.prices.forEach((priceItem: any) => {
          const sizeId = priceItem.fk_pizza_size;
          const priceValue = parseInt(priceItem.price_by_size, 10);
          if (!isNaN(priceValue)) {
            prices[sizeId] = priceValue;
          }
        });
        setPricesBySize(prices);
      }
    } catch (error) {
      console.error('Ошибка загрузки цен:', error);
      setPricesBySize({});
    } finally {
      setLoadingPrices(false);
    }
  };

  const checkProductAvailability = async () => {
    if (!product.id || !isPizza) return;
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
    if (product.id && isPizza) {
      checkProductAvailability();
    }
  }, [product.id, selectedSize, isPizza]);

  const getProductWeightBySize = (sizeId?: number | null): number => {
    if (!sizeId) return getPizzaWeightBySizeId(2);
    if (weights[sizeId]) {
      return weights[sizeId];
    }
    return getPizzaWeightBySizeId(sizeId);
  };

  const getPriceForSize = (sizeId: number): number => {
    if (pricesBySize[sizeId] && !isNaN(pricesBySize[sizeId])) {
      return pricesBySize[sizeId];
    }
    const basePrice = typeof product.price === 'string'
      ? parseFloat(product.price)
      : Number(product.price);
    const multipliers: Record<number, number> = {
      1: 0.8,
      2: 1.0,
      3: 1.2
    };
    const multiplier = multipliers[sizeId] || 1.0;
    return Math.round(basePrice * multiplier);
  };

  const handleAddToCart = () => {
    if (!product.on_sale) {
      alert('Этот продукт временно не продается');
      return;
    }
    if (!isAvailable) {
      alert('Товар временно недоступен из-за отсутствия ингредиентов');
      return;
    }
    const currentSize = selectedSize;
    const finalPrice = isPizza ? getPriceForSize(currentSize) : Number(product.price);
    const productToAdd: Product = {
      id: product.id,
      pk_product: product.pk_product,
      name: product.name,
      price: finalPrice,
      description: product.description,
      on_sale: product.on_sale,
      image: product.image,
      categoryName: product.categoryName,
      fk_category: product.fk_category,
      fk_pizza_size: isPizza ? currentSize : product.fk_pizza_size,
      weight: isPizza ? getProductWeightBySize(currentSize) : product.weight
    };
    addToCart(productToAdd);
  };

  const availableSizes = pizzaSizes
    .filter(size => [1, 2, 3].includes(size.id))
    .map(size => {
      const dbWeight = weights[size.id];
      const configWeight = PIZZA_SIZE_CONFIG[size.id]?.weight || 550;
      const price = getPriceForSize(size.id);
      return {
        ...size,
        sizeCm: getPizzaSizeInCm(size.id),
        price: price,
        weight: dbWeight || configWeight,
        weightString: dbWeight ? `${dbWeight} г` : getPizzaWeightString(size.id),
        isFromDb: !!dbWeight
      };
    });
  const currentPrice = getPriceForSize(selectedSize);
  const currentWeight = isPizza
    ? `${getProductWeightBySize(selectedSize)} г`
    : calculateProductWeight(product, null);
  const showRecipe = isPizza && product.on_sale && recipe.length > 0 && !loadingRecipe;
  const canAddToCart = product.on_sale && isAvailable && !checkingAvailability;

  if ((isPizza && loadingWeights) || (isPizza && loadingPrices)) {
    return (
      <div className="product-card">
        <div className="product-image-container">
          <img src={product.image || getDefaultImage(product.categoryName)} alt={product.name} className="product-image" onError={(e) => {
              const target = e.target as HTMLImageElement;
              target.src = getDefaultImage(product.categoryName);
            }}/>
        </div>
        <div className="product-content">
          <h3 className="product-title">{product.name}</h3>
          <div className="recipe-loading">
            <span className="spinner-small"></span>
            Загрузка данных...
          </div>
        </div>
      </div>
    );
  }
  return (
    <div className="product-card">
      <Link to={`/product/${product.id}`} className="product-card-link">
        <div className="product-image-container">
          <img src={product.image || getDefaultImage(product.categoryName)} alt={product.name} className="product-image" onError={(e) => {
              const target = e.target as HTMLImageElement;
              target.src = getDefaultImage(product.categoryName);
            }}/>
        </div>
      </Link>
      <div className="product-content">
        <h3 className="product-title">{product.name}</h3>
        {isPizza && (
          <div className="product-recipe">
            {loadingRecipe ? (
              <div className="recipe-loading">
                <span className="spinner-small"></span>
                Загрузка состава...
              </div>
            ) : showRecipe && (
              <div className="recipe-content">
                <span className="recipe-ingredients">
                  {recipe.slice(0, 3).map((ingredient, index) => (
                    <span key={index} className="recipe-ingredient">
                      {ingredient}
                    </span>
                  ))}
                  {recipe.length > 3 && (
                    <span className="recipe-more">
                      {' '}и ещё {recipe.length - 3}
                    </span>
                  )}
                </span>
              </div>
            )}
          </div>
        )}
        {isPizza && product.on_sale && availableSizes.length > 0 && (
          <div className="size-selector">
            {availableSizes.map(size => (
              <button key={size.id} className={`size-btn ${selectedSize === size.id ? 'active' : ''}`} onClick={() => setSelectedSize(size.id)} title={`${size.sizeCm}см · ${size.weight}г · ${size.price}₽`}>
                <div className="size-btn-text">{size.sizeCm} см</div>
              </button>
            ))}
          </div>
        )}
        <div className="product-footer-compact">
          <div className="price-section">
            <span className="product-price">{currentPrice} ₽</span>
            <span className="product-weight">{currentWeight}</span>
          </div>
          <button className="add-to-cart-btn gradient-btn" onClick={handleAddToCart} disabled={!canAddToCart}>
            {checkingAvailability ? <span className="spinner-small"></span> : (canAddToCart ? 'В корзину' : 'Раскупили')}
          </button>
        </div>
      </div>
    </div>
  );
};

export default ProductCard;