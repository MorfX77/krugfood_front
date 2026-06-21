import React, { useEffect, useMemo, useState } from 'react';

import type { Product, CreateProductData } from '../../types';
import { productsApi } from '../../api';
import { ProductTable } from './ProductTable';
import { ProductForm } from './ProductForm';
import { useFeedback } from '../../components/shared/feedback/FeedbackProvider';

type CategoryFilterKey =
  | 'all'
  | 'pizza'
  | 'snacks'
  | 'drinks'
  | 'addons'
  | 'other';

const CATEGORY_FILTERS: { key: CategoryFilterKey; label: string }[] = [
  { key: 'all', label: 'Все' },
  { key: 'pizza', label: 'Пиццы' },
  { key: 'snacks', label: 'Закуски' },
  { key: 'drinks', label: 'Напитки' },
  { key: 'addons', label: 'Добавки' },
  { key: 'other', label: 'Остальное' },
];

const CATEGORY_ORDER: Record<Exclude<CategoryFilterKey, 'all'>, number> = {
  pizza: 1,
  snacks: 2,
  drinks: 3,
  addons: 4,
  other: 5,
};

const getProductCategoryNames = (product: Product): string[] => {
  if (!product.categories || product.categories.length === 0) return [];
  return product.categories.map((category) => String(category.name || '').toLowerCase());
};

const getProductCategoryKey = (product: Product): Exclude<CategoryFilterKey, 'all'> => {
  const names = getProductCategoryNames(product).join(' ');

  if (names.includes('пицц') || names.includes('pizza')) {
    return 'pizza';
  }

  if (names.includes('закуск')) {
    return 'snacks';
  }

  if (names.includes('напит')) {
    return 'drinks';
  }

  if (
    names.includes('добав') ||
    names.includes('соус') ||
    names.includes('бортик')
  ) {
    return 'addons';
  }

  return 'other';
};

export const ProductsPage: React.FC = () => {
  const { toast } = useFeedback();

  const [products, setProducts] = useState<Product[]>([]);
  const [loading, setLoading] = useState(true);
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editingProduct, setEditingProduct] = useState<Product | null>(null);
  const [activeCategory, setActiveCategory] = useState<CategoryFilterKey>('all');

  const fetchProducts = async () => {
    try {
      setLoading(true);
      const data = await productsApi.getAll();
      setProducts(Array.isArray(data) ? data : []);
    } catch (err) {
      console.error('Ошибка загрузки:', err);
      toast.error('Не удалось загрузить товары');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    void fetchProducts();
  }, []);

  const sortedProducts = useMemo(() => {
    return [...products].sort((a, b) => {
      const categoryA = getProductCategoryKey(a);
      const categoryB = getProductCategoryKey(b);

      const orderDiff = CATEGORY_ORDER[categoryA] - CATEGORY_ORDER[categoryB];
      if (orderDiff !== 0) return orderDiff;

      return a.name.localeCompare(b.name, 'ru');
    });
  }, [products]);

  const filterCounts = useMemo(() => {
    return sortedProducts.reduce(
      (acc, product) => {
        const key = getProductCategoryKey(product);
        acc[key] += 1;
        return acc;
      },
      {
        pizza: 0,
        snacks: 0,
        drinks: 0,
        addons: 0,
        other: 0,
      } as Record<Exclude<CategoryFilterKey, 'all'>, number>
    );
  }, [sortedProducts]);

  const filteredProducts = useMemo(() => {
    if (activeCategory === 'all') return sortedProducts;

    return sortedProducts.filter(
      (product) => getProductCategoryKey(product) === activeCategory
    );
  }, [sortedProducts, activeCategory]);

  const handleAdd = () => {
    setEditingProduct(null);
    setIsModalOpen(true);
  };

  const handleEdit = (product: Product) => {
    setEditingProduct(product);
    setIsModalOpen(true);
  };

  const handleClose = () => {
    setIsModalOpen(false);
    setEditingProduct(null);
  };

  const handleSubmit = async (data: CreateProductData) => {
    try {
      if (editingProduct) {
        await productsApi.update(editingProduct.pk_product, data);
        toast.success('Товар обновлён');
      } else {
        await productsApi.create(data);
        toast.success('Товар создан');
      }

      await fetchProducts();
      handleClose();
    } catch (err) {
      console.error('Ошибка сохранения товара:', err);
      toast.error('Не удалось сохранить товар');
      throw err;
    }
  };

  const handleDelete = async (id: number) => {
    try {
      await productsApi.delete(id);
      setProducts((prev) => prev.filter((p) => p.pk_product !== id));
      toast.success('Товар удалён');
    } catch (err) {
      console.error('Ошибка удаления товара:', err);
      toast.error('Ошибка при удалении товара');
    }
  };

  if (loading) {
    return <div className="pr-loading">Загрузка данных...</div>;
  }

  return (
    <>
      <div className="pr-page-header">
        <h1>Товары</h1>
        <p>Управление продуктами</p>
      </div>

      <div
        style={{
          display: 'flex',
          flexWrap: 'wrap',
          gap: '10px',
          marginBottom: '18px',
        }}
      >
        {CATEGORY_FILTERS.map((filter) => {
          const isActive = activeCategory === filter.key;

          const count =
            filter.key === 'all'
              ? sortedProducts.length
              : filterCounts[filter.key as Exclude<CategoryFilterKey, 'all'>];

          return (
            <button
              key={filter.key}
              type="button"
              className="pr-btn-secondary"
              onClick={() => setActiveCategory(filter.key)}
              style={{
                display: 'inline-flex',
                alignItems: 'center',
                gap: '8px',
                background: isActive ? 'var(--accent)' : undefined,
                color: isActive ? '#fff' : undefined,
                borderColor: isActive ? 'var(--accent)' : undefined,
              }}
            >
              <span>{filter.label}</span>
              <span
                style={{
                  display: 'inline-flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  minWidth: '24px',
                  height: '24px',
                  padding: '0 8px',
                  borderRadius: '999px',
                  fontSize: '12px',
                  fontWeight: 700,
                  background: isActive ? 'rgba(255,255,255,0.18)' : 'var(--bg-hover)',
                  color: isActive ? '#fff' : 'var(--text-secondary)',
                }}
              >
                {count}
              </span>
            </button>
          );
        })}
      </div>

      <ProductTable
        products={filteredProducts}
        onEdit={handleEdit}
        onDelete={handleDelete}
        onAdd={handleAdd}
        onRefresh={fetchProducts}
      />

      <ProductForm
        isOpen={isModalOpen}
        product={editingProduct}
        onSubmit={handleSubmit}
        onClose={handleClose}
      />
    </>
  );
};