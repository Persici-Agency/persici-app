'use client';

import React, {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useRef,
  useState,
} from 'react';
import {
  createDefaultImageDisplayConfig,
  isImageDisplayDefault,
  sanitizeImageDisplayConfig,
  type ImageDisplayConfig,
  type ImageRenderMode,
} from '@/lib/validation/image-display';

export type ImageDisplaySaveStatus = 'idle' | 'saving' | 'saved' | 'error';

interface ImageDisplayAdminContextValue {
  loaded: boolean;
  getConfig: (
    slotKey: string,
    renderMode?: ImageRenderMode,
    imageUrl?: string
  ) => ImageDisplayConfig;
  updateConfig: (nextConfig: ImageDisplayConfig) => void;
  resetConfig: (slotKey: string, renderMode?: ImageRenderMode) => void;
  getSlotStatus: (slotKey: string) => ImageDisplaySaveStatus;
}

const ImageDisplayAdminContext = createContext<ImageDisplayAdminContextValue | null>(null);

export function ImageDisplayAdminProvider({ children }: { children: React.ReactNode }) {
  const [configsBySlot, setConfigsBySlot] = useState<Record<string, ImageDisplayConfig>>({});
  const [statusBySlot, setStatusBySlot] = useState<Record<string, ImageDisplaySaveStatus>>({});
  const [loaded, setLoaded] = useState(false);

  const pendingRef = useRef<Map<string, ImageDisplayConfig>>(new Map());
  const timersRef = useRef<Map<string, ReturnType<typeof setTimeout>>>(new Map());
  const mountedRef = useRef(true);

  const setSlotStatus = useCallback((slotKey: string, status: ImageDisplaySaveStatus) => {
    if (!mountedRef.current) return;
    setStatusBySlot((prev) => ({ ...prev, [slotKey]: status }));
    if (status === 'saved') {
      setTimeout(() => {
        if (!mountedRef.current) return;
        setStatusBySlot((prev) =>
          prev[slotKey] === 'saved' ? { ...prev, [slotKey]: 'idle' } : prev
        );
      }, 2200);
    }
  }, []);

  const persistSlot = useCallback(
    (slotKey: string, payload: ImageDisplayConfig) => {
      const existingTimer = timersRef.current.get(slotKey);
      if (existingTimer) {
        clearTimeout(existingTimer);
        timersRef.current.delete(slotKey);
      }
      pendingRef.current.delete(slotKey);

      setSlotStatus(slotKey, 'saving');

      void fetch('/api/image-display', {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          slotKey: payload.slotKey,
          imageUrl: payload.imageUrl || '',
          renderMode: payload.renderMode,
          width: payload.width,
          height: payload.height,
          aspectRatio: payload.aspectRatio,
          customRatioW: payload.customRatioW,
          customRatioH: payload.customRatioH,
          objectFit: payload.objectFit,
          backgroundSize: payload.backgroundSize,
          backgroundRepeat: payload.backgroundRepeat,
          position: payload.position,
          positionX: payload.positionX,
          positionY: payload.positionY,
          containerFit: payload.containerFit,
        }),
        keepalive: true,
      })
        .then(async (res) => {
          if (!res.ok) {
            setSlotStatus(slotKey, 'error');
            return;
          }
          const data = await res.json().catch(() => null);
          if (!mountedRef.current) return;
          if (!data?.isDefault && data?.config && !pendingRef.current.has(slotKey)) {
            const clean = sanitizeImageDisplayConfig(data.config);
            if (clean) {
              setConfigsBySlot((prev) => ({ ...prev, [slotKey]: clean }));
            }
          }
          setSlotStatus(slotKey, 'saved');
        })
        .catch(() => {
          setSlotStatus(slotKey, 'error');
        });
    },
    [setSlotStatus]
  );

  useEffect(() => {
    mountedRef.current = true;
    let ignore = false;
    const timersMap = timersRef.current;
    const pendingMap = pendingRef.current;

    const loadAll = async () => {
      try {
        const res = await fetch('/api/image-display', { cache: 'no-store' });
        if (!res.ok) return;
        const data = await res.json();
        if (ignore || !data?.success || !Array.isArray(data.configs)) return;

        const nextMap: Record<string, ImageDisplayConfig> = {};
        for (const item of data.configs) {
          const clean = sanitizeImageDisplayConfig(item);
          if (clean && !isImageDisplayDefault(clean)) {
            nextMap[clean.slotKey] = clean;
          }
        }
        setConfigsBySlot(nextMap);
      } catch {
        // Non-blocking initial load
      } finally {
        if (!ignore) setLoaded(true);
      }
    };

    void loadAll();

    return () => {
      ignore = true;
      mountedRef.current = false;
      timersMap.forEach((timer) => clearTimeout(timer));
      timersMap.clear();
      pendingMap.forEach((cfg, key) => {
        void fetch('/api/image-display', {
          method: 'PUT',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            slotKey: cfg.slotKey,
            imageUrl: cfg.imageUrl || '',
            renderMode: cfg.renderMode,
            width: cfg.width,
            height: cfg.height,
            aspectRatio: cfg.aspectRatio,
            customRatioW: cfg.customRatioW,
            customRatioH: cfg.customRatioH,
            objectFit: cfg.objectFit,
            backgroundSize: cfg.backgroundSize,
            backgroundRepeat: cfg.backgroundRepeat,
            position: cfg.position,
            positionX: cfg.positionX,
            positionY: cfg.positionY,
            containerFit: cfg.containerFit,
          }),
          keepalive: true,
        }).catch(() => {});
        pendingMap.delete(key);
      });
    };
  }, []);

  const getConfig = useCallback(
    (slotKey: string, renderMode: ImageRenderMode = 'image', imageUrl?: string) => {
      const existing = configsBySlot[slotKey];
      if (existing) {
        return {
          ...existing,
          renderMode,
          ...(imageUrl ? { imageUrl } : {}),
        };
      }
      return createDefaultImageDisplayConfig(slotKey, renderMode, imageUrl);
    },
    [configsBySlot]
  );

  const updateConfig = useCallback(
    (nextConfig: ImageDisplayConfig) => {
      const slotKey = nextConfig.slotKey;
      // Always retain the draft config in client state so selecting a unit before entering a number never snaps back to 'default'
      setConfigsBySlot((prev) => ({ ...prev, [slotKey]: nextConfig }));

      pendingRef.current.set(slotKey, nextConfig);
      const prevTimer = timersRef.current.get(slotKey);
      if (prevTimer) clearTimeout(prevTimer);

      const timer = setTimeout(() => {
        persistSlot(slotKey, nextConfig);
      }, 350);
      timersRef.current.set(slotKey, timer);
    },
    [persistSlot]
  );

  const resetConfig = useCallback(
    (slotKey: string, renderMode: ImageRenderMode = 'image') => {
      const prevTimer = timersRef.current.get(slotKey);
      if (prevTimer) {
        clearTimeout(prevTimer);
        timersRef.current.delete(slotKey);
      }
      pendingRef.current.delete(slotKey);

      setConfigsBySlot((prev) => {
        const copy = { ...prev };
        delete copy[slotKey];
        return copy;
      });
      setSlotStatus(slotKey, 'saving');

      void fetch(`/api/image-display?slotKey=${encodeURIComponent(slotKey)}`, {
        method: 'DELETE',
        keepalive: true,
      })
        .then((res) => {
          setSlotStatus(slotKey, res.ok ? 'saved' : 'error');
        })
        .catch(() => {
          setSlotStatus(slotKey, 'error');
        });
      void renderMode;
    },
    [setSlotStatus]
  );

  const getSlotStatus = useCallback(
    (slotKey: string): ImageDisplaySaveStatus => statusBySlot[slotKey] || 'idle',
    [statusBySlot]
  );

  return (
    <ImageDisplayAdminContext.Provider
      value={{ loaded, getConfig, updateConfig, resetConfig, getSlotStatus }}
    >
      {children}
    </ImageDisplayAdminContext.Provider>
  );
}

export function useImageDisplayAdmin() {
  return useContext(ImageDisplayAdminContext);
}
