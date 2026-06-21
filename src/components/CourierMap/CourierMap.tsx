import React, { useEffect, useRef, useState } from 'react';

const YANDEX_API_KEY = 'be694208-e321-4d1c-9829-c1d733b64ea0';

declare global {
  interface Window {
    ymaps: any;
  }
}

type Props = {
  address?: string;
  onEtaChange?: (minutes: number | null) => void;
};

const getCourierPosition = (): Promise<[number, number] | null> =>
  new Promise((resolve) => {
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        resolve([
          pos.coords.latitude,
          pos.coords.longitude
        ]);
      },
      () => resolve(null),
      {
        enableHighAccuracy: true,
        timeout: 10000
      }
    );
  });

const geocodeAddress = async (
  address: string
): Promise<[number, number] | null> => {
  try {
    const response = await fetch(
      `https://geocode-maps.yandex.ru/1.x/?apikey=${YANDEX_API_KEY}&geocode=${encodeURIComponent(address)}&format=json`
    );

    const data = await response.json();

    const member =
      data.response.GeoObjectCollection.featureMember?.[0];

    if (!member) return null;

    const pos =
      member.GeoObject.Point.pos.split(' ');

    return [
      parseFloat(pos[1]),
      parseFloat(pos[0])
    ];
  } catch {
    return null;
  }
};

export const CourierMap: React.FC<Props> = ({
  address,
  onEtaChange
}) => {
  const mapRef = useRef<HTMLDivElement>(null);

  const mapInstance = useRef<any>(null);

  const [loaded, setLoaded] = useState(false);

  useEffect(() => {
    if (window.ymaps) {
      setLoaded(true);
      return;
    }

    const existing = document.querySelector(
      'script[src*="api-maps.yandex.ru"]'
    );

    if (existing) {
      existing.addEventListener('load', () => {
        setLoaded(true);
      });

      return;
    }

    const script = document.createElement('script');

    script.src =
      `https://api-maps.yandex.ru/2.1/?apikey=${YANDEX_API_KEY}&lang=ru_RU`;

    script.async = true;

    script.onload = () => {
      setLoaded(true);
    };

    document.body.appendChild(script);

  }, []);

useEffect(() => {
  if (!loaded) return;

  if (!mapRef.current) return;

  if (mapInstance.current) return;

  let destroyed = false;

  window.ymaps.ready(async () => {

    const ymaps = window.ymaps;

    // Сначала получаем координаты
    const courierPos =
      await getCourierPosition();

    const deliveryPos =
      address
        ? await geocodeAddress(address)
        : null;

    if (destroyed) return;

    // Выбираем стартовую точку
    let initialCenter: [number, number] = [67.5675, 33.4060]; // Апатиты

    if (courierPos) {
      initialCenter = courierPos;
    } else if (deliveryPos) {
      initialCenter = deliveryPos;
    }

    // СОЗДАЕМ КАРТУ ТОЛЬКО ПОСЛЕ ПОЛУЧЕНИЯ КООРДИНАТ
    const map = new ymaps.Map(mapRef.current, {
      center: initialCenter,
      zoom: 13,
      controls: ['zoomControl']
    });

    mapInstance.current = map;

    const points: [number, number][] = [];

    // Курьер
    if (courierPos) {

      const courierPlacemark =
        new ymaps.Placemark(
          courierPos,
          {
            hintContent: 'Курьер'
          },
          {
            preset: 'islands#blueCircleDotIcon'
          }
        );

      map.geoObjects.add(courierPlacemark);

      points.push(courierPos);
    }

    // Клиент
    if (deliveryPos) {

      const deliveryPlacemark =
        new ymaps.Placemark(
          deliveryPos,
          {
            hintContent: address
          },
          {
            preset: 'islands#redCircleDotIcon'
          }
        );

      map.geoObjects.add(deliveryPlacemark);

      points.push(deliveryPos);
    }

    // Маршрут
    if (courierPos && deliveryPos) {

      const multiRoute =
        new ymaps.multiRouter.MultiRoute(
          {
            referencePoints: [
              courierPos,
              deliveryPos
            ]
          },
          {
            boundsAutoApply: false
          }
        );

      map.geoObjects.add(multiRoute);

      multiRoute.model.events.add(
        'requestsuccess',
        () => {

          const route =
            multiRoute.getRoutes().get(0);

          if (!route) return;

          const time =
            Math.round(
              route.properties
                .get('duration')
                .value / 60
            );

          onEtaChange?.(time);
        }
      );
    }

    // Подгон карты
    if (points.length > 1) {

      map.setBounds(
        ymaps.util.bounds.fromPoints(points),
        {
          checkZoomRange: true,
          zoomMargin: 40
        }
      );

    } else if (points.length === 1) {

      map.setCenter(points[0], 15);

    }

  });

  return () => {

    destroyed = true;

    if (mapInstance.current) {

      mapInstance.current.destroy();

      mapInstance.current = null;
    }
  };

}, [loaded, address]);

  return (
    <div
      ref={mapRef}
      style={{
        width: '100%',
        height: '100%'
      }}
    />
  );
};