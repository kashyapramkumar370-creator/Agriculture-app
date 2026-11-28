export async function compressImageFileToDataUrl(
  file: File,
  maxDimension = 1280,
  quality = 0.82
): Promise<{ url: string; mimeType: string }> {
  const rawDataUrl = await new Promise<string>((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(String(reader.result));
    reader.onerror = () => reject(new Error('Could not read selected image file'));
    reader.readAsDataURL(file);
  });

  if (typeof document === 'undefined' || !file.type.startsWith('image/')) {
    return { url: rawDataUrl, mimeType: file.type || 'image/jpeg' };
  }

  try {
    const img = await new Promise<HTMLImageElement>((resolve, reject) => {
      const el = new Image();
      el.onload = () => resolve(el);
      el.onerror = () => reject(new Error('Image decode failed'));
      el.src = rawDataUrl;
    });

    const width = img.naturalWidth || img.width;
    const height = img.naturalHeight || img.height;
    if (!width || !height) {
      return { url: rawDataUrl, mimeType: file.type || 'image/jpeg' };
    }

    const needsResize = width > maxDimension || height > maxDimension || file.size > 450_000;
    if (!needsResize) {
      return { url: rawDataUrl, mimeType: file.type || 'image/jpeg' };
    }

    const scale = Math.min(1, maxDimension / Math.max(width, height));
    const targetW = Math.max(1, Math.round(width * scale));
    const targetH = Math.max(1, Math.round(height * scale));

    const canvas = document.createElement('canvas');
    canvas.width = targetW;
    canvas.height = targetH;
    const ctx = canvas.getContext('2d');
    if (!ctx) {
      return { url: rawDataUrl, mimeType: file.type || 'image/jpeg' };
    }

    ctx.drawImage(img, 0, 0, targetW, targetH);
    const compressedUrl = canvas.toDataURL('image/jpeg', quality);
    return { url: compressedUrl, mimeType: 'image/jpeg' };
  } catch {
    return { url: rawDataUrl, mimeType: file.type || 'image/jpeg' };
  }
}

export function readFileAsDataUrl(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(String(reader.result));
    reader.onerror = () => reject(new Error('Could not read file'));
    reader.readAsDataURL(file);
  });
}
