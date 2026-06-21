import React, { useEffect, useMemo, useState } from 'react';
import './ProductPreviewCard.css';

interface ProductPreviewData {
  name: string;
  description: string;
  image: string;
  isPizza: boolean;
  sizes: { size: number; sizeName: string; price: number }[];
  price: string;
  categoryName?: string;
}

const PIZZA_WEIGHT_BY_CM: Record<number, number> = {
  25: 260,
  30: 420,
  35: 580,
};

const getPizzaWeightBySizeCm = (sizeCm: number) => {
  return PIZZA_WEIGHT_BY_CM[sizeCm] || Math.round(sizeCm * 14);
};

const parseDescriptionToRecipe = (description: string) => {
  if (!description.trim()) return [];

  return description
    .split(/[,.]\s*/)
    .map((item) => item.trim())
    .filter(Boolean);
};

export const ProductPreviewCard: React.FC<ProductPreviewData> = ({
  name,
  description,
  image,
  isPizza,
  sizes,
  price,
}) => {
  const [selectedSizeIndex, setSelectedSizeIndex] = useState(0);

  useEffect(() => {
    if (selectedSizeIndex > sizes.length - 1) {
      setSelectedSizeIndex(0);
    }
  }, [sizes.length, selectedSizeIndex]);

  const recipe = useMemo(() => parseDescriptionToRecipe(description), [description]);

  const selectedSize = sizes[selectedSizeIndex];

  const currentPrice =
    isPizza && selectedSize ? `${selectedSize.price} ₽` : price || '— ₽';

  const currentWeight =
    isPizza && selectedSize
      ? `${getPizzaWeightBySizeCm(selectedSize.size)} г`
      : '';

  const showRecipe = recipe.length > 0;

  return (
    <div className="ppc-preview-shell">
      <div className="product-card">
        <div className="product-card-link">
          <div className="product-image-container">
            {image ? (
              <img
                src={image}
                alt={name || 'Товар'}
                className="product-image"
              />
            ) : (
              <div className="ppc-image-placeholder">
                <svg
                  width="56"
                  height="56"
                  viewBox="0 0 24 24"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="1.5"
                >
                  <rect x="3" y="3" width="18" height="18" rx="2" ry="2" />
                  <circle cx="8.5" cy="8.5" r="1.5" />
                  <polyline points="21 15 16 10 5 21" />
                </svg>
                <span>Нет фото</span>
              </div>
            )}
          </div>
        </div>

        <div className="product-content">
          <h3 className="product-title">{name || 'Название товара'}</h3>

          {isPizza && (
            <div className="product-recipe">
              {showRecipe ? (
                <div className="recipe-content">
                  <span className="recipe-ingredients">
                    {recipe.slice(0, 3).map((ingredient, index) => (
                      <span key={`${ingredient}-${index}`} className="recipe-ingredient">
                        {ingredient}
                      </span>
                    ))}
                    {recipe.length > 3 && (
                      <span className="recipe-more"> и ещё {recipe.length - 3}</span>
                    )}
                  </span>
                </div>
              ) : (
                <div className="recipe-content">
                  <span className="recipe-ingredients">
                    <span className="recipe-ingredient">Описание товара...</span>
                  </span>
                </div>
              )}
            </div>
          )}

          {isPizza && sizes.length > 0 && (
            <div className="size-selector">
              {sizes.map((size, index) => {
                const weight = getPizzaWeightBySizeCm(size.size);

                return (
                  <button
                    key={`${size.size}-${size.sizeName}-${index}`}
                    className={`size-btn ${selectedSizeIndex === index ? 'active' : ''}`}
                    onClick={() => setSelectedSizeIndex(index)}
                    title={`${size.size}см · ${weight}г · ${size.price}₽`}
                    type="button"
                  >
                    <div className="size-btn-text">{size.size} см</div>
                  </button>
                );
              })}
            </div>
          )}

          <div className="product-footer-compact">
            <div className="price-section">
              <span className="product-price">{currentPrice}</span>
              {currentWeight && (
                <span className="product-weight">{currentWeight}</span>
              )}
            </div>

            <button className="add-to-cart-btn gradient-btn" type="button" disabled>
              В корзину
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};