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
export type ImageDisplayDraftEntry = ImageDisplayConfig | 'RESET';

interface ImageDisplayAdminContextValue {
  loaded: boolean;
  hasAnyDirty: boolean;
  dirtyCount: number;
  getConfig: (
    slotKey: string,
    renderMode?: ImageRenderMode,
    imageUrl?: string
  ) => ImageDisplayConfig;
  isSlotDirty: (slotKey: string) => boolean;
  hasSavedOverride: (slotKey: string) => boolean;
  updateConfig: (nextConfig: ImageDisplayConfig) => void;
  resetConfig: (slotKey: string, renderMode?: ImageRenderMode) => void;
  discardDraft: (slotKey: string) => void;
  discardAllDrafts: () => void;
  savePendingChanges: (slotKeys?: string[]) => Promise<boolean>;
  getSlotStatus: (slotKey: string) => ImageDisplaySaveStatus;
}

const ImageDisplayAdminContext = createContext<ImageDisplayAdminContextValue | null>(null);

export function ImageDisplayAdminProvider({ children }: { children: React.ReactNode }) {
  const [savedConfigsBySlot, setSavedConfigsBySlot] = useState<
    Record<string, ImageDisplayConfig>
  >({});
  const [draftConfigsBySlot, setDraftConfigsBySlot] = useState<
    Record<string, ImageDisplayDraftEntry>
  >({});
  const [statusBySlot, setStatusBySlot] = useState<Record<string, ImageDisplaySaveStatus>>({});
  const [loaded, setLoaded] = useState(false);

  const savedRef = useRef<Record<string, ImageDisplayConfig>>({});
  const draftsRef = useRef<Record<string, ImageDisplayDraftEntry>>({});
  const mountedRef = useRef(true);

  useEffect(() => {
    savedRef.current = savedConfigsBySlot;
  }, [savedConfigsBySlot]);

  useEffect(() => {
    draftsRef.current = draftConfigsBySlot;
  }, [draftConfigsBySlot]);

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

  useEffect(() => {
    mountedRef.current = true;
    let ignore = false;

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
        savedRef.current = nextMap;
        setSavedConfigsBySlot(nextMap);
      } catch {
        // Non-blocking initial load
      } finally {
        if (!ignore) setLoaded(true);
      }
    };

    void loadAll();

    // Never auto-save drafts on unmount — edits only persist on explicit Save Section / Save & Publish
    return () => {
      ignore = true;
      mountedRef.current = false;
    };
  }, []);

  const getConfig = useCallback(
    (slotKey: string, renderMode: ImageRenderMode = 'image', imageUrl?: string) => {
      const hasDraft = Object.prototype.hasOwnProperty.call(draftConfigsBySlot, slotKey);
      if (hasDraft) {
        const draft = draftConfigsBySlot[slotKey];
        if (draft === 'RESET') {
          return createDefaultImageDisplayConfig(slotKey, renderMode, imageUrl);
        }
        return {
          ...draft,
          renderMode,
          ...(imageUrl ? { imageUrl } : {}),
        };
      }

      const existing = savedConfigsBySlot[slotKey];
      if (existing) {
        return {
          ...existing,
          renderMode,
          ...(imageUrl ? { imageUrl } : {}),
        };
      }

      return createDefaultImageDisplayConfig(slotKey, renderMode, imageUrl);
    },
    [draftConfigsBySlot, savedConfigsBySlot]
  );

  const isSlotDirty = useCallback(
    (slotKey: string) => Object.prototype.hasOwnProperty.call(draftConfigsBySlot, slotKey),
    [draftConfigsBySlot]
  );

  const hasSavedOverride = useCallback(
    (slotKey: string) => Boolean(savedConfigsBySlot[slotKey]),
    [savedConfigsBySlot]
  );

  const updateConfig = useCallback((nextConfig: ImageDisplayConfig) => {
    const slotKey = nextConfig.slotKey;
    const nextDrafts: Record<string, ImageDisplayDraftEntry> = {
      ...draftsRef.current,
      [slotKey]: nextConfig,
    };
    draftsRef.current = nextDrafts;
    setDraftConfigsBySlot(nextDrafts);
  }, []);

  const resetConfig = useCallback((slotKey: string, renderMode: ImageRenderMode = 'image') => {
    const hasSaved = Boolean(savedRef.current[slotKey]);
    const nextDrafts = { ...draftsRef.current };
    if (hasSaved) {
      nextDrafts[slotKey] = 'RESET';
    } else {
      delete nextDrafts[slotKey];
    }
    draftsRef.current = nextDrafts;
    setDraftConfigsBySlot(nextDrafts);
    void renderMode;
  }, []);

  const discardDraft = useCallback((slotKey: string) => {
    if (!Object.prototype.hasOwnProperty.call(draftsRef.current, slotKey)) return;
    const nextDrafts = { ...draftsRef.current };
    delete nextDrafts[slotKey];
    draftsRef.current = nextDrafts;
    setDraftConfigsBySlot(nextDrafts);
    setStatusBySlot((prev) => ({ ...prev, [slotKey]: 'idle' }));
  }, []);

  const discardAllDrafts = useCallback(() => {
    draftsRef.current = {};
    setDraftConfigsBySlot({});
    setStatusBySlot({});
  }, []);

  const savePendingChanges = useCallback(
    async (slotKeys?: string[]): Promise<boolean> => {
      const currentDrafts = draftsRef.current;
      const targetKeys = (slotKeys && slotKeys.length > 0 ? slotKeys : Object.keys(currentDrafts)).filter(
        (key) => Object.prototype.hasOwnProperty.call(currentDrafts, key)
      );

      if (targetKeys.length === 0) {
        return true;
      }

      targetKeys.forEach((key) => setSlotStatus(key, 'saving'));

      const results = await Promise.all(
        targetKeys.map(async (slotKey) => {
          const entry = currentDrafts[slotKey];
          try {
            if (entry === 'RESET' || isImageDisplayDefault(entry)) {
              const res = await fetch(`/api/image-display?slotKey=${encodeURIComponent(slotKey)}`, {
                method: 'DELETE',
              });
              if (!res.ok) {
                setSlotStatus(slotKey, 'error');
                return false;
              }

              const nextSaved = { ...savedRef.current };
              delete nextSaved[slotKey];
              savedRef.current = nextSaved;

              const nextDrafts = { ...draftsRef.current };
              delete nextDrafts[slotKey];
              draftsRef.current = nextDrafts;

              if (mountedRef.current) {
                setSavedConfigsBySlot(nextSaved);
                setDraftConfigsBySlot(nextDrafts);
              }
              setSlotStatus(slotKey, 'saved');
              return true;
            }

            const res = await fetch('/api/image-display', {
              method: 'PUT',
              headers: { 'Content-Type': 'application/json' },
              body: JSON.stringify({
                slotKey: entry.slotKey,
                imageUrl: entry.imageUrl || '',
                renderMode: entry.renderMode,
                width: entry.width,
                height: entry.height,
                aspectRatio: entry.aspectRatio,
                customRatioW: entry.customRatioW,
                customRatioH: entry.customRatioH,
                objectFit: entry.objectFit,
                backgroundSize: entry.backgroundSize,
                backgroundRepeat: entry.backgroundRepeat,
                position: entry.position,
                positionX: entry.positionX,
                positionY: entry.positionY,
                containerFit: entry.containerFit,
                resolution: entry.resolution,
              }),
            });

            if (!res.ok) {
              setSlotStatus(slotKey, 'error');
              return false;
            }

            const data = await res.json().catch(() => null);
            const nextSaved = { ...savedRef.current };
            if (data?.isDefault) {
              delete nextSaved[slotKey];
            } else if (data?.config) {
              const clean = sanitizeImageDisplayConfig(data.config);
              if (clean) nextSaved[slotKey] = clean;
            } else {
              nextSaved[slotKey] = entry;
            }
            savedRef.current = nextSaved;

            const nextDrafts = { ...draftsRef.current };
            delete nextDrafts[slotKey];
            draftsRef.current = nextDrafts;

            if (mountedRef.current) {
              setSavedConfigsBySlot(nextSaved);
              setDraftConfigsBySlot(nextDrafts);
            }
            setSlotStatus(slotKey, 'saved');
            return true;
          } catch {
            setSlotStatus(slotKey, 'error');
            return false;
          }
        })
      );

      return results.every(Boolean);
    },
    [setSlotStatus]
  );

  const getSlotStatus = useCallback(
    (slotKey: string): ImageDisplaySaveStatus => statusBySlot[slotKey] || 'idle',
    [statusBySlot]
  );

  const dirtyCount = Object.keys(draftConfigsBySlot).length;

  return (
    <ImageDisplayAdminContext.Provider
      value={{
        loaded,
        hasAnyDirty: dirtyCount > 0,
        dirtyCount,
        getConfig,
        isSlotDirty,
        hasSavedOverride,
        updateConfig,
        resetConfig,
        discardDraft,
        discardAllDrafts,
        savePendingChanges,
        getSlotStatus,
      }}
    >
      {children}
    </ImageDisplayAdminContext.Provider>
  );
}

export function useImageDisplayAdmin() {
  return useContext(ImageDisplayAdminContext);
}
