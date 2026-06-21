import { useState, useEffect } from 'react';
import $api from '../src/api/clientAxios';

interface ProductWeight {
  pk_weight: number;
  count: number;
  fk_product: number;
  fk_pizza_size: number;
  pizza_size?: {
    pk_pizza_size: number;
    size_name: string;
    size: number;
  };
}

export const useProductWeights = (productId?: number) => {
  const [weights, setWeights] = useState<Record<number, number>>({});
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!productId) return;

    const fetchWeights = async () => {
      setLoading(true);
      try {
        const response = await $api.get(`/weights/product/${productId}`);
        
        const weightsMap: Record<number, number> = {};
        if (response.data.weights && Array.isArray(response.data.weights)) {
          response.data.weights.forEach((item: ProductWeight) => {
            weightsMap[item.fk_pizza_size] = item.count;
          });
        }
        
        setWeights(weightsMap);
        setError(null);
      } catch (err) {
        console.error(`Ошибка загрузки весов для продукта ${productId}:`, err);
        setError('Не удалось загрузить веса');
      } finally {
        setLoading(false);
      }
    };

    fetchWeights();
  }, [productId]);

  return { weights, loading, error };
};