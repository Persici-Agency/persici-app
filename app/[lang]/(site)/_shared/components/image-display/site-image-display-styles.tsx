import React from 'react';
import type { ImageDisplayConfig } from '@/lib/validation/image-display';
import { buildAllImageDisplayCss } from '@/lib/media/image-display';

export function SiteImageDisplayStyles({
  configs,
}: {
  configs: ImageDisplayConfig[];
}) {
  const css = buildAllImageDisplayCss(configs);
  if (!css) return null;
  return (
    <style
      id="persici-image-display-ssr"
      dangerouslySetInnerHTML={{ __html: css }}
    />
  );
}
