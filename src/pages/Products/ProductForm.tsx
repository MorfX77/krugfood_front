import React, { useEffect, useMemo, useRef, useState } from 'react';

import type {
  Product,
  PizzaSize,
  Category,
  CreateProductData,
  Unit,
} from '../../types';

import {
  productsApi,
  pizzaSizesApi,
  categoriesApi,
  unitsApi,
} from '../../api';

import { ProductPreviewCard } from './ProductPreviewCard';
import { useFeedback } from '../../components/shared/feedback/FeedbackProvider';

import './Products.css';
import './ProductPreviewCard.css';

interface Props {
  isOpen: boolean;
  product: Product | null;
  onSubmit: (data: CreateProductData) => Promise<void>;
  onClose: () => void;
}

interface RecipeEntry {
  pk_structure?: number;
  fk_product: number;
  fk_unit: number;
  fk_pizza_size: number;
  count: number;
}

interface ProductWithRecipe extends Product {
  recipe?: RecipeEntry[];
}

interface RecipeRow {
  id: string;
  ingredientProductId: string;
  unitId: string;
  amounts: Record<number, string>;
}

const IconUpload = () => (
  <svg
    width="32"
    height="32"
    viewBox="0 0 24 24"
    fill="none"
    stroke="currentColor"
    strokeWidth="2"
    strokeLinecap="round"
    strokeLinejoin="round"
    style={{ color: 'var(--text-secondary)', marginBottom: '8px' }}
  >
    <path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4" />
    <polyline points="17 8 12 3 7 8" />
    <line x1="12" y1="3" x2="12" y2="15" />
  </svg>
);

const IconEye = () => (
  <svg
    width="20"
    height="20"
    viewBox="0 0 24 24"
    fill="none"
    stroke="currentColor"
    strokeWidth="2"
    strokeLinecap="round"
    strokeLinejoin="round"
  >
    <path d="M1 12s4-8 11-8 11 8 11 8-4 8-11 8-11-8-11-8z" />
    <circle cx="12" cy="12" r="3" />
  </svg>
);

const createRecipeRowId = () =>
  `${Date.now()}-${Math.random().toString(36).slice(2, 10)}`;

const createEmptyRecipeRow = (defaultUnitId = ''): RecipeRow => ({
  id: createRecipeRowId(),
  ingredientProductId: '',
  unitId: defaultUnitId,
  amounts: {},
});

const buildRecipeRowsFromProduct = (
  sourceProduct: ProductWithRecipe | null,
  fallbackUnitId = ''
): RecipeRow[] => {
  const recipe = sourceProduct?.recipe ?? [];

  if (!recipe.length) {
    return [createEmptyRecipeRow(fallbackUnitId)];
  }

  const map = new Map<string, RecipeRow>();

  for (const item of recipe) {
    const ingredientId = String(item.fk_product || '');
    const unitId = String(item.fk_unit || fallbackUnitId || '');
    const sizeId = Number(item.fk_pizza_size);

    if (!ingredientId || !unitId || !sizeId) continue;

    const key = `${ingredientId}-${unitId}`;

    if (!map.has(key)) {
      map.set(key, {
        id: createRecipeRowId(),
        ingredientProductId: ingredientId,
        unitId,
        amounts: {},
      });
    }

    const row = map.get(key)!;
    row.amounts[sizeId] = String(item.count ?? '');
  }

  return map.size ? Array.from(map.values()) : [createEmptyRecipeRow(fallbackUnitId)];
};

export const ProductForm: React.FC<Props> = ({
  isOpen,
  product,
  onSubmit,
  onClose,
}) => {
  const { toast } = useFeedback();

  const [name, setName] = useState('');
  const [price, setPrice] = useState('');
  const [criticalStock, setCriticalStock] = useState('');
  const [description, setDescription] = useState('');
  const [selectedUnitId, setSelectedUnitId] = useState<string>('');
  const [selectedCategoryId, setSelectedCategoryId] = useState<string>('');
  const [onSale, setOnSale] = useState(true);
  const [manufacture, setManufacture] = useState(true);
  const [loading, setLoading] = useState(false);

  const [pizzaSizes, setPizzaSizes] = useState<PizzaSize[]>([]);
  const [categories, setCategories] = useState<Category[]>([]);
  const [units, setUnits] = useState<Unit[]>([]);
  const [allProducts, setAllProducts] = useState<Product[]>([]);

  const [pizzaPrices, setPizzaPrices] = useState<Record<number, string>>({});
  const [recipeRows, setRecipeRows] = useState<RecipeRow[]>([]);
  const [image, setImage] = useState<string>('');
  const [isDragging, setIsDragging] = useState(false);

  const [showPreview, setShowPreview] = useState(true);

  const fileInputRef = useRef<HTMLInputElement>(null);

  const defaultRecipeUnitId = useMemo(() => {
    const preferred =
      units.find((u) => {
        const name = String(u.name || '').trim().toLowerCase();
        return name === 'г' || name === 'гр' || name === 'грамм';
      }) ||
      units.find((u) => {
        const name = String(u.name || '').trim().toLowerCase();
        return name === 'кг' || name === 'килограмм';
      }) ||
      units[0];

    return preferred ? String(preferred.pk_unit) : '';
  }, [units]);

  useEffect(() => {
    const fetchData = async () => {
      try {
        const [sizes, cats, unitList, productsList] = await Promise.all([
          pizzaSizesApi.getAll().catch(() => []),
          categoriesApi.getAll().catch(() => []),
          unitsApi.getAll().catch(() => []),
          productsApi.getAll().catch(() => []),
        ]);

        setPizzaSizes(Array.isArray(sizes) ? sizes : []);
        setCategories(Array.isArray(cats) ? cats : []);
        setUnits(Array.isArray(unitList) ? unitList : []);
        setAllProducts(Array.isArray(productsList) ? productsList : []);
      } catch (err) {
        console.error('Критическая ошибка загрузки справочников:', err);
        toast.error('Не удалось загрузить справочники товаров');
      }
    };

    void fetchData();
  }, [toast]);

  useEffect(() => {
    if (!isOpen) return;

    const currentProduct = (product as ProductWithRecipe | null) ?? null;

    if (currentProduct) {
      setName(currentProduct.name || '');
      setPrice(currentProduct.price?.toString() || '');
      setCriticalStock(currentProduct.critical_stock?.toString() || '');
      setDescription(currentProduct.description || '');
      setSelectedUnitId(currentProduct.fk_unit ? String(currentProduct.fk_unit) : '');
      setSelectedCategoryId(
        currentProduct.categories?.[0]?.pk_category?.toString() || ''
      );
      setOnSale(Boolean(currentProduct.on_sale));
      setManufacture(Boolean(currentProduct.manufacture));
      setImage(currentProduct.image || '');

      const pricesMap: Record<number, string> = {};
      if (currentProduct.pizzaPrices) {
        currentProduct.pizzaPrices.forEach((pp) => {
          pricesMap[pp.fk_pizza_size] = pp.price_by_size.toString();
        });
      }
      setPizzaPrices(pricesMap);

      setRecipeRows(buildRecipeRowsFromProduct(currentProduct, defaultRecipeUnitId));
    } else {
      setName('');
      setPrice('');
      setCriticalStock('');
      setDescription('');
      setSelectedUnitId('');
      setSelectedCategoryId('');
      setOnSale(true);
      setManufacture(true);
      setPizzaPrices({});
      setRecipeRows([createEmptyRecipeRow(defaultRecipeUnitId)]);
      setImage('');
    }
  }, [isOpen, product, defaultRecipeUnitId]);

  useEffect(() => {
    if (!isOpen) return;

    const handleEsc = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };

    document.addEventListener('keydown', handleEsc);
    document.body.style.overflow = 'hidden';

    return () => {
      document.removeEventListener('keydown', handleEsc);
      document.body.style.overflow = 'auto';
    };
  }, [isOpen, onClose]);

  const selectedCategory = useMemo(() => {
    return categories.find((c) => String(c.pk_category) === selectedCategoryId) || null;
  }, [categories, selectedCategoryId]);

  const isPizza = useMemo(() => {
    if (!selectedCategory) return false;
    const lower = selectedCategory.name.toLowerCase();
    return lower.includes('пицц') || lower.includes('pizza');
  }, [selectedCategory]);

  const selectedUnit = useMemo(() => {
    return units.find((u) => String(u.pk_unit) === selectedUnitId) || null;
  }, [units, selectedUnitId]);

  const selectedIngredientIds = useMemo(() => {
    return new Set(
      recipeRows
        .map((row) => Number(row.ingredientProductId))
        .filter((id) => Number.isFinite(id) && id > 0)
    );
  }, [recipeRows]);

  const ingredientOptions = useMemo(() => {
    return [...allProducts]
      .filter((p) => {
        const sameAsEdited = product ? p.pk_product === product.pk_product : false;
        if (sameAsEdited) return false;

        return Boolean(p.manufacture) || selectedIngredientIds.has(p.pk_product);
      })
      .sort((a, b) => a.name.localeCompare(b.name, 'ru'));
  }, [allProducts, product, selectedIngredientIds]);

  const previewSizes = useMemo(() => {
    if (!isPizza) return [];

    return pizzaSizes
      .filter(
        (ps) =>
          pizzaPrices[ps.pk_pizza_size] &&
          Number(pizzaPrices[ps.pk_pizza_size]) > 0
      )
      .map((ps) => ({
        size: ps.size,
        sizeName: ps.size_name,
        price: Number(pizzaPrices[ps.pk_pizza_size]),
      }));
  }, [isPizza, pizzaPrices, pizzaSizes]);

  const priceRange = useMemo(() => {
    if (previewSizes.length === 0) return undefined;

    const values = previewSizes.map((s) => s.price);
    return {
      min: Math.min(...values),
      max: Math.max(...values),
    };
  }, [previewSizes]);

  const displayPrice = useMemo(() => {
    if (isPizza) {
      if (!priceRange) return '— ₽';
      return `${
        priceRange.min === priceRange.max
          ? priceRange.min
          : `${priceRange.min} – ${priceRange.max}`
      } ₽`;
    }

    return price ? `${Number(price).toLocaleString('ru-RU')} ₽` : '— ₽';
  }, [isPizza, price, priceRange]);

  useEffect(() => {
    if (isPizza && recipeRows.length === 0) {
      setRecipeRows([createEmptyRecipeRow(defaultRecipeUnitId)]);
    }
  }, [isPizza, recipeRows.length, defaultRecipeUnitId]);

  const handlePizzaPriceChange = (sizeId: number, value: string) => {
    setPizzaPrices((prev) => ({ ...prev, [sizeId]: value }));
  };

  const onDragOver = (e: React.DragEvent) => {
    e.preventDefault();
    setIsDragging(true);
  };

  const onDragLeave = (e: React.DragEvent) => {
    e.preventDefault();
    setIsDragging(false);
  };

  const onDrop = (e: React.DragEvent) => {
    e.preventDefault();
    setIsDragging(false);

    if (e.dataTransfer.files && e.dataTransfer.files[0]) {
      processFile(e.dataTransfer.files[0]);
    }
  };

  const onFileSelect = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files && e.target.files[0]) {
      processFile(e.target.files[0]);
    }
  };

  const processFile = (file: File) => {
    if (!file.type.startsWith('image/')) {
      toast.warning('Пожалуйста, загрузите картинку (JPG, PNG, WEBP)');
      return;
    }

    const reader = new FileReader();
    reader.onload = (event) => {
      setImage((event.target?.result as string) || '');
    };
    reader.readAsDataURL(file);
  };

  const clearImage = (e: React.MouseEvent) => {
    e.stopPropagation();
    setImage('');
    if (fileInputRef.current) fileInputRef.current.value = '';
  };

  const addRecipeRow = () => {
    setRecipeRows((prev) => [...prev, createEmptyRecipeRow(defaultRecipeUnitId)]);
  };

  const removeRecipeRow = (rowId: string) => {
    setRecipeRows((prev) => prev.filter((row) => row.id !== rowId));
  };

  const updateRecipeRow = (rowId: string, patch: Partial<RecipeRow>) => {
    setRecipeRows((prev) =>
      prev.map((row) => (row.id === rowId ? { ...row, ...patch } : row))
    );
  };

  const updateRecipeAmount = (rowId: string, sizeId: number, value: string) => {
    setRecipeRows((prev) =>
      prev.map((row) =>
        row.id === rowId
          ? {
              ...row,
              amounts: {
                ...row.amounts,
                [sizeId]: value,
              },
            }
          : row
      )
    );
  };

  const findIngredient = (productId: string) => {
    return ingredientOptions.find((p) => String(p.pk_product) === productId) || null;
  };

  const buildRecipePayload = (): RecipeEntry[] => {
    if (!isPizza) return [];

    return recipeRows.flatMap((row) => {
      const ingredientId = Number(row.ingredientProductId);
      const unitId = Number(row.unitId);

      if (!ingredientId || !unitId) return [];

      return pizzaSizes.flatMap((size) => {
        const rawValue = row.amounts[size.pk_pizza_size];

        if (rawValue === undefined || rawValue === null || rawValue === '') {
          return [];
        }

        const count = Number(rawValue);

        if (!Number.isFinite(count) || count <= 0) {
          return [];
        }

        return [
          {
            fk_product: ingredientId,
            fk_unit: unitId,
            fk_pizza_size: size.pk_pizza_size,
            count,
          },
        ];
      });
    });
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();

    if (!name.trim()) {
      toast.warning('Введите название');
      return;
    }

    if (!selectedUnitId) {
      toast.warning('Выберите единицу измерения');
      return;
    }

    if (isPizza) {
      const hasIncompleteRecipeRow = recipeRows.some((row) => {
        const hasAmount = Object.values(row.amounts).some(
          (value) => value !== '' && value !== undefined && Number(value) > 0
        );

        return hasAmount && (!row.ingredientProductId || !row.unitId);
      });

      if (hasIncompleteRecipeRow) {
        toast.warning('Заполните ингредиент и единицу измерения у рецепта');
        return;
      }
    }

    const data: CreateProductData & {
      recipe?: RecipeEntry[];
    } = {
      name: name.trim(),
      description: description.trim() || undefined,
      on_sale: onSale ? 1 : 0,
      manufacture: manufacture ? 1 : 0,
      category_id: selectedCategoryId ? Number(selectedCategoryId) : undefined,
      promotion_id: 1,
      image,
      critical_stock: criticalStock ? Number(criticalStock) : undefined,
      fk_unit: Number(selectedUnitId),
      recipe: isPizza ? buildRecipePayload() : [],
    };

    if (isPizza) {
      const prices = Object.entries(pizzaPrices)
        .filter(([, val]) => val && Number(val) > 0)
        .map(([sizeId, val]) => ({
          pizza_size_id: Number(sizeId),
          price: Number(val),
        }));

      if (pizzaSizes.length > 0 && prices.length === 0) {
        toast.warning('Укажите хотя бы одну цену для размера пиццы');
        return;
      }

      data.pizza_prices = prices;
    } else {
      if (!price) {
        toast.warning('Укажите цену');
        return;
      }

      data.price = parseFloat(price);
      data.pizza_prices = [];
    }

    try {
      setLoading(true);
      await onSubmit(data as CreateProductData);
      onClose();
    } catch (err) {
      console.error('Ошибка в handleSubmit:', err);
      toast.error('Ошибка сохранения');
    } finally {
      setLoading(false);
    }
  };

  if (!isOpen) return null;

  return (
    <div
      className="pr-overlay"
      onClick={(e) => e.target === e.currentTarget && onClose()}
    >
      <div className={`pr-modal ${showPreview ? 'pr-modal--wide' : ''}`}>
        <div className="pr-modal__form-side">
          <form className="pr-modal__form" onSubmit={handleSubmit}>
            <div className="pr-modal__header">
              <h3>{product ? 'Изменение товара' : 'Создание товара'}</h3>
              <p>Заполните данные о товаре</p>
            </div>

            <div className="pr-modal__body">
              <div className="pr-form-grid">
                <div className="pr-form-group pr-form-group--full">
                  <label className="pr-label">Фотография товара</label>

                  <div
                    className={`pr-dropzone ${isDragging ? 'pr-dropzone--dragging' : ''}`}
                    onDragOver={onDragOver}
                    onDragLeave={onDragLeave}
                    onDrop={onDrop}
                    onClick={() => fileInputRef.current?.click()}
                  >
                    <input
                      type="file"
                      accept="image/*"
                      ref={fileInputRef}
                      onChange={onFileSelect}
                      style={{ display: 'none' }}
                    />

                    {image ? (
                      <div className="pr-image-preview-wrap">
                        <img src={image} alt="Preview" className="pr-image-preview" />
                        <button
                          type="button"
                          className="pr-remove-image"
                          onClick={clearImage}
                          title="Удалить фото"
                        >
                          ✕
                        </button>
                      </div>
                    ) : (
                      <div className="pr-dropzone__text">
                        <IconUpload />
                        <span>Нажмите или перетащите фото сюда</span>
                        <small>Поддерживаются JPG, PNG, WEBP</small>
                      </div>
                    )}
                  </div>
                </div>

                <div className="pr-form-group">
                  <label className="pr-label">
                    Название <span className="pr-required">*</span>
                  </label>
                  <input
                    className="pr-input"
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    placeholder="Четыре сыра"
                    disabled={loading}
                  />
                </div>

                <div className="pr-form-group">
                  <label className="pr-label">Категория</label>
                  <select
                    className="pr-input"
                    value={selectedCategoryId}
                    onChange={(e) => {
                      setSelectedCategoryId(e.target.value);
                      setPizzaPrices({});
                    }}
                    disabled={loading}
                  >
                    <option value="">Без категории</option>
                    {categories.map((c) => (
                      <option key={c.pk_category} value={c.pk_category}>
                        {c.name}
                      </option>
                    ))}
                  </select>
                </div>

                <div className="pr-form-group pr-form-group--full">
                  <label className="pr-label">Описание</label>
                  <textarea
                    className="pr-input pr-textarea"
                    value={description}
                    onChange={(e) => setDescription(e.target.value)}
                    placeholder="Краткое описание товара..."
                    disabled={loading}
                    rows={4}
                  />
                </div>

                <div className="pr-form-group">
                  <label className="pr-label">
                    Единица измерения <span className="pr-required">*</span>
                  </label>
                  <select
                    className="pr-input"
                    value={selectedUnitId}
                    onChange={(e) => setSelectedUnitId(e.target.value)}
                    disabled={loading}
                  >
                    <option value="">Выберите единицу</option>
                    {units.map((unitItem) => (
                      <option key={unitItem.pk_unit} value={unitItem.pk_unit}>
                        {unitItem.name}
                      </option>
                    ))}
                  </select>
                </div>

                {!isPizza && (
                  <div className="pr-form-group">
                    <label className="pr-label">
                      Цена <span className="pr-required">*</span>
                    </label>
                    <input
                      className="pr-input"
                      type="number"
                      value={price}
                      onChange={(e) => setPrice(e.target.value)}
                      placeholder="999"
                      disabled={loading}
                    />
                  </div>
                )}

                <div className="pr-form-group">
                  <label className="pr-label">
                    Критический запас {selectedUnit ? `(${selectedUnit.name})` : ''}
                  </label>
                  <input
                    className="pr-input"
                    type="number"
                    value={criticalStock}
                    onChange={(e) => setCriticalStock(e.target.value)}
                    placeholder={
                      selectedUnit
                        ? `Напр: 5 ${selectedUnit.name}`
                        : 'Сначала выберите единицу'
                    }
                    disabled={loading}
                  />
                </div>

                <div className="pr-form-group">
                  <label className="pr-label">На продаже</label>
                  <label className="pr-switch">
                    <input
                      type="checkbox"
                      checked={onSale}
                      onChange={(e) => setOnSale(e.target.checked)}
                      disabled={loading}
                    />
                    <span className="pr-switch__slider">
                      <span className="pr-switch__knob" />
                    </span>
                  </label>
                </div>

                {!isPizza && (
                  <div className="pr-form-group">
                    <label className="pr-label">На производстве</label>
                    <label className="pr-switch">
                      <input
                        type="checkbox"
                        checked={manufacture}
                        onChange={(e) => setManufacture(e.target.checked)}
                        disabled={loading}
                      />
                      <span className="pr-switch__slider">
                        <span className="pr-switch__knob" />
                      </span>
                    </label>
                  </div>
                )}
              </div>

              {isPizza && pizzaSizes.length > 0 && (
                <div className="pr-pizza-section">
                  <label className="pr-label">
                    Цены по размерам <span className="pr-required">*</span>
                  </label>

                  <div className="pr-pizza-grid">
                    {pizzaSizes.map((ps) => (
                      <div key={ps.pk_pizza_size} className="pr-pizza-item">
                        <span className="pr-pizza-label">
                          {ps.size_name} ({ps.size} см)
                        </span>

                        <input
                          className="pr-input"
                          type="number"
                          placeholder="Цена"
                          value={pizzaPrices[ps.pk_pizza_size] || ''}
                          onChange={(e) =>
                            handlePizzaPriceChange(ps.pk_pizza_size, e.target.value)
                          }
                          disabled={loading}
                        />
                      </div>
                    ))}
                  </div>

                  <div style={{ marginTop: 14 }}>
                    <label className="pr-label">На производстве</label>
                    <label className="pr-switch">
                      <input
                        type="checkbox"
                        checked={manufacture}
                        onChange={(e) => setManufacture(e.target.checked)}
                        disabled={loading}
                      />
                      <span className="pr-switch__slider">
                        <span className="pr-switch__knob" />
                      </span>
                    </label>
                  </div>

                  <div
                    style={{
                      marginTop: 22,
                      paddingTop: 18,
                      borderTop: '1px solid var(--border)',
                    }}
                  >
                    <div
                      style={{
                        display: 'flex',
                        justifyContent: 'space-between',
                        alignItems: 'flex-start',
                        gap: 12,
                        flexWrap: 'wrap',
                        marginBottom: 14,
                      }}
                    >
                      <div>
                        <label className="pr-label" style={{ display: 'block' }}>
                          Рецепт по размерам
                        </label>
                        <p
                          style={{
                            margin: '6px 0 0',
                            color: 'var(--text-secondary)',
                            fontSize: 13,
                            lineHeight: 1.5,
                          }}
                        >
                          Выберите сырьё и укажите, сколько его тратится на каждый
                          размер пиццы. Это сохранится в таблицу structure.
                        </p>
                      </div>

                      <button
                        type="button"
                        className="pr-btn-preview"
                        onClick={addRecipeRow}
                        disabled={loading}
                      >
                        + Добавить ингредиент
                      </button>
                    </div>

                    {ingredientOptions.length === 0 && (
                      <div className="pr-error-hint" style={{ marginBottom: 12 }}>
                        Нет доступных ингредиентов. Для рецепта выбираются продукты,
                        у которых manufacture = 1.
                      </div>
                    )}

                    <div style={{ display: 'grid', gap: 12 }}>
                      {recipeRows.map((row) => {
                        const selectedIngredient = findIngredient(row.ingredientProductId);

                        return (
                          <div
                            key={row.id}
                            style={{
                              border: '1px solid var(--border)',
                              borderRadius: 16,
                              padding: 16,
                              background: 'var(--bg-card)',
                              display: 'grid',
                              gap: 14,
                            }}
                          >
                            <div
                              style={{
                                display: 'grid',
                                gridTemplateColumns: 'minmax(220px, 1.6fr) minmax(140px, 0.8fr) auto',
                                gap: 12,
                                alignItems: 'end',
                              }}
                            >
                              <div className="pr-form-group" style={{ marginBottom: 0 }}>
                                <label className="pr-label">Ингредиент</label>
                                <select
                                  className="pr-input"
                                  value={row.ingredientProductId}
                                  onChange={(e) => {
                                    const nextProductId = e.target.value;
                                    const ingredient = ingredientOptions.find(
                                      (item) =>
                                        String(item.pk_product) === nextProductId
                                    );

                                    updateRecipeRow(row.id, {
                                      ingredientProductId: nextProductId,
                                      unitId:
                                        row.unitId ||
                                        (ingredient?.fk_unit
                                          ? String(ingredient.fk_unit)
                                          : defaultRecipeUnitId),
                                    });
                                  }}
                                  disabled={loading}
                                >
                                  <option value="">Выберите ингредиент</option>
                                  {ingredientOptions.map((ingredient) => (
                                    <option
                                      key={ingredient.pk_product}
                                      value={ingredient.pk_product}
                                    >
                                      {ingredient.name}
                                      {ingredient.unit?.name
                                        ? ` (${ingredient.unit.name})`
                                        : ''}
                                    </option>
                                  ))}
                                </select>
                              </div>

                              <div className="pr-form-group" style={{ marginBottom: 0 }}>
                                <label className="pr-label">Ед. расхода</label>
                                <select
                                  className="pr-input"
                                  value={row.unitId}
                                  onChange={(e) =>
                                    updateRecipeRow(row.id, {
                                      unitId: e.target.value,
                                    })
                                  }
                                  disabled={loading}
                                >
                                  <option value="">Выберите единицу</option>
                                  {units.map((unitItem) => (
                                    <option
                                      key={unitItem.pk_unit}
                                      value={unitItem.pk_unit}
                                    >
                                      {unitItem.name}
                                    </option>
                                  ))}
                                </select>
                              </div>

                              <button
                                type="button"
                                className="pr-btn-cancel"
                                onClick={() => removeRecipeRow(row.id)}
                                disabled={loading}
                              >
                                Удалить
                              </button>
                            </div>

                            {selectedIngredient && (
                              <div
                                style={{
                                  marginTop: -4,
                                  color: 'var(--text-secondary)',
                                  fontSize: 12,
                                }}
                              >
                                Ингредиент: <strong>{selectedIngredient.name}</strong>
                              </div>
                            )}

                            <div className="pr-pizza-grid">
                              {pizzaSizes.map((ps) => (
                                <div key={ps.pk_pizza_size} className="pr-pizza-item">
                                  <span className="pr-pizza-label">
                                    {ps.size_name} ({ps.size} см)
                                  </span>

                                  <input
                                    className="pr-input"
                                    type="number"
                                    min="0"
                                    step="0.01"
                                    placeholder="Расход"
                                    value={row.amounts[ps.pk_pizza_size] || ''}
                                    onChange={(e) =>
                                      updateRecipeAmount(
                                        row.id,
                                        ps.pk_pizza_size,
                                        e.target.value
                                      )
                                    }
                                    disabled={loading}
                                  />
                                </div>
                              ))}
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  </div>
                </div>
              )}

              {isPizza && pizzaSizes.length === 0 && (
                <div className="pr-error-hint">
                  Размеры пицц не загрузились (ошибка сервера). Сохранение цены
                  недоступно.
                </div>
              )}
            </div>

            <div className="pr-modal__footer">
              <div className="pr-modal__footer-left">
                <button
                  type="button"
                  className="pr-btn-cancel"
                  onClick={onClose}
                  disabled={loading}
                >
                  Отмена
                </button>
              </div>

              <div className="pr-modal__footer-right">
                <button
                  type="button"
                  className="pr-btn-preview"
                  onClick={() => setShowPreview((prev) => !prev)}
                  disabled={loading}
                >
                  <IconEye />
                  {showPreview ? 'Скрыть предпросмотр' : 'Показать предпросмотр'}
                </button>

                <button type="submit" className="pr-btn-submit" disabled={loading}>
                  {loading ? 'Сохранение...' : 'Подтвердить'}
                </button>
              </div>
            </div>
          </form>
        </div>

        {showPreview && (
          <>
            <div className="pr-preview-divider" />

            <aside className="pr-modal__preview-side">
              <div className="pr-modal__header pr-modal__header--preview">
                <h3>Предпросмотр карточки</h3>
                <p>Так карточка будет выглядеть у пользователя</p>
              </div>

              <div className="pr-preview-inner">
                <ProductPreviewCard
                  name={name}
                  description={description}
                  image={image}
                  isPizza={isPizza}
                  sizes={previewSizes}
                  price={displayPrice}
                  categoryName={selectedCategory?.name || 'Без категории'}
                />
              </div>
            </aside>
          </>
        )}
      </div>
    </div>
  );
};