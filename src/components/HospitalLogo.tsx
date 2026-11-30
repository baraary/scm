import React from 'react';

export const HOSPITAL_LOGO_PATH = `${import.meta.env.BASE_URL}assets/aistudio/Layer-1__1__64c7d528.svg`;

interface HospitalLogoProps {
  variant?: 'app' | 'print';
  className?: string;
  style?: React.CSSProperties;
}

export const HospitalLogo: React.FC<HospitalLogoProps> = ({
  variant = 'app',
  className = 'h-7 w-7',
  style,
}) => {
  if (variant === 'print') {
    return (
      <img
        src={HOSPITAL_LOGO_PATH}
        alt="لوگوی بیمارستان"
        width={48}
        height={48}
        className={className}
        style={{
          objectFit: 'contain',
          filter:
            'brightness(0) saturate(100%) invert(31%) sepia(67%) saturate(912%) hue-rotate(142deg) brightness(91%) contrast(94%)',
          ...style,
        }}
      />
    );
  }

  return (
    <img
      src={HOSPITAL_LOGO_PATH}
      alt="لوگوی بیمارستان"
      width={36}
      height={36}
      decoding="async"
      className={`block max-w-full max-h-full object-contain hospital-logo-teal select-none ${className}`}
      style={style}
    />
  );
};

let cachedLogoPngBase64: string | null = null;

/**
 * Loads the hospital SVG logo, tints it to the app's teal brand color,
 * and renders it to a crisp transparent PNG base64 string for Excel (.xlsx) exports.
 */
export async function loadTintedLogoPngBase64(
  tintHex = '#0f766e'
): Promise<string | null> {
  if (cachedLogoPngBase64) return cachedLogoPngBase64;
  if (typeof window === 'undefined' || typeof document === 'undefined') {
    return null;
  }

  try {
    const res = await fetch(HOSPITAL_LOGO_PATH);
    if (!res.ok) return null;
    const svgText = await res.text();
    const tintedSvg = svgText.replace(/fill="#000000"/gi, `fill="${tintHex}"`);
    const svgBlob = new Blob([tintedSvg], {
      type: 'image/svg+xml;charset=utf-8',
    });
    const url = URL.createObjectURL(svgBlob);

    const pngBase64 = await new Promise<string | null>((resolve) => {
      const img = new Image();
      img.onload = () => {
        try {
          const canvas = document.createElement('canvas');
          canvas.width = 220;
          canvas.height = 254;
          const ctx = canvas.getContext('2d');
          if (!ctx) {
            URL.revokeObjectURL(url);
            resolve(null);
            return;
          }
          ctx.clearRect(0, 0, canvas.width, canvas.height);
          ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
          const dataUrl = canvas.toDataURL('image/png');
          URL.revokeObjectURL(url);
          resolve(dataUrl.replace(/^data:image\/png;base64,/, ''));
        } catch {
          URL.revokeObjectURL(url);
          resolve(null);
        }
      };
      img.onerror = () => {
        URL.revokeObjectURL(url);
        resolve(null);
      };
      img.src = url;
    });

    if (pngBase64) {
      cachedLogoPngBase64 = pngBase64;
    }
    return pngBase64;
  } catch {
    return null;
  }
}
