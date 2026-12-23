import 'server-only';
import { revalidatePath } from 'next/cache';
import { getDb, COLLECTIONS } from '@/lib/mongodb';
import {
  SLOT_KEY_REGEX,
  isImageDisplayDefault,
  sanitizeImageDisplayConfig,
  type ImageDisplayConfig,
} from '@/lib/validation/image-display';

export async function getAllImageDisplayConfigsFromDb(): Promise<ImageDisplayConfig[]> {
  try {
    const db = await getDb();
    if (!db) return [];

    const docs = await db
      .collection(COLLECTIONS.IMAGE_DISPLAY)
      .find({})
      .toArray();

    const configs: ImageDisplayConfig[] = [];
    for (const doc of docs) {
      const sanitized = sanitizeImageDisplayConfig(doc);
      if (sanitized && !isImageDisplayDefault(sanitized)) {
        configs.push(sanitized);
      }
    }
    return configs;
  } catch (err) {
    console.warn('[image-display-server] Failed to load image display configs:', err);
    return [];
  }
}

export async function upsertImageDisplayConfigInDb(
  rawConfig: ImageDisplayConfig,
  updatedBy: string
): Promise<{ success: boolean; isDefault: boolean; config: ImageDisplayConfig | null }> {
  const sanitized = sanitizeImageDisplayConfig(rawConfig);
  if (!sanitized) {
    return { success: false, isDefault: false, config: null };
  }

  const db = await getDb();
  if (!db) {
    return { success: false, isDefault: false, config: null };
  }

  if (isImageDisplayDefault(sanitized)) {
    await db.collection(COLLECTIONS.IMAGE_DISPLAY).deleteOne({ slotKey: sanitized.slotKey });
    try {
      revalidatePath('/', 'layout');
    } catch {
      // Non-fatal in non-request contexts
    }
    return { success: true, isDefault: true, config: sanitized };
  }

  const now = new Date();
  await db.collection(COLLECTIONS.IMAGE_DISPLAY).updateOne(
    { slotKey: sanitized.slotKey },
    {
      $set: {
        slotKey: sanitized.slotKey,
        imageUrl: sanitized.imageUrl || '',
        renderMode: sanitized.renderMode,
        width: sanitized.width,
        height: sanitized.height,
        aspectRatio: sanitized.aspectRatio,
        customRatioW: sanitized.customRatioW,
        customRatioH: sanitized.customRatioH,
        objectFit: sanitized.objectFit,
        backgroundSize: sanitized.backgroundSize,
        backgroundRepeat: sanitized.backgroundRepeat,
        position: sanitized.position,
        positionX: sanitized.positionX,
        positionY: sanitized.positionY,
        containerFit: sanitized.containerFit,
        resolution: sanitized.resolution,
        updatedBy,
        updatedAt: now,
      },
      $setOnInsert: {
        createdAt: now,
      },
    },
    { upsert: true }
  );

  try {
    revalidatePath('/', 'layout');
  } catch {
    // Non-fatal in non-request contexts
  }

  return {
    success: true,
    isDefault: false,
    config: { ...sanitized, updatedAt: now.toISOString() },
  };
}

export async function deleteImageDisplayConfigInDb(slotKey: string): Promise<boolean> {
  const clean = typeof slotKey === 'string' ? slotKey.trim() : '';
  if (!SLOT_KEY_REGEX.test(clean)) return false;

  const db = await getDb();
  if (!db) return false;

  await db.collection(COLLECTIONS.IMAGE_DISPLAY).deleteOne({ slotKey: clean });
  try {
    revalidatePath('/', 'layout');
  } catch {
    // Non-fatal in non-request contexts
  }
  return true;
}
