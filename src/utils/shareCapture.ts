import { toBlob, toPng } from 'html-to-image';

/**
 * Generates a crisp 2x branded PNG from any element and triggers native Web Share API
 * (direct to WhatsApp on iOS/Android) with automatic PNG download fallback on desktop.
 */
export async function shareOrDownloadElement(
  element: HTMLElement | null,
  filename: string,
  shareTitle = 'La carrera más surrealist · F1'
): Promise<'shared' | 'downloaded'> {
  if (!element) throw new Error('Elemento de captura no encontrado');

  element.classList.add('capture-active');
  try {
    if (typeof document !== 'undefined' && document.fonts?.ready) {
      await document.fonts.ready;
    }
    const filter = (node: HTMLElement) => {
      if (!node.classList) return true;
      return !node.classList.contains('capture-hide');
    };

    const needsFullWidth = element.scrollWidth > element.clientWidth + 4;
    const options = {
      backgroundColor: '#0e0e13',
      pixelRatio: 2,
      cacheBust: true,
      filter,
      ...(needsFullWidth ? { width: element.scrollWidth + 40 } : {}),
    };

    // Try native Web Share API with File (works great on mobile Safari/Chrome -> WhatsApp!)
    if (typeof navigator !== 'undefined' && typeof navigator.share === 'function') {
      try {
        const blob = await toBlob(element, options);
        if (blob) {
          const file = new File([blob], `${filename}.png`, { type: 'image/png' });
          if (navigator.canShare && navigator.canShare({ files: [file] })) {
            await navigator.share({
              title: shareTitle,
              files: [file],
            });
            return 'shared';
          }
        }
      } catch (err: unknown) {
        // User cancelled share sheet -> stop silently; otherwise fall back to download
        if ((err as { name?: string })?.name === 'AbortError') {
          return 'shared';
        }
      }
    }

    const dataUrl = await toPng(element, options);
    const link = document.createElement('a');
    link.download = `${filename}.png`;
    link.href = dataUrl;
    link.click();
    return 'downloaded';
  } finally {
    element.classList.remove('capture-active');
  }
}
