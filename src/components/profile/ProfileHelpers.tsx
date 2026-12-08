'use client';

import Image from 'next/image';
import * as React from 'react';
import { getDefaultAvatarForName } from '@/lib/avatars';

/** Compresses an uploaded image file to a bounded PNG data URL using an offscreen canvas. */
export async function compressImageToDataUrl(
  file: File,
  maxDimension: number
): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onerror = () => reject(new Error('Failed to read image file'));
    reader.onload = () => {
      const img = new window.Image();
      img.onerror = () => reject(new Error('Unsupported image format'));
      img.onload = () => {
        const scale = Math.min(
          1,
          maxDimension / Math.max(img.width, img.height)
        );
        const w = Math.max(1, Math.round(img.width * scale));
        const h = Math.max(1, Math.round(img.height * scale));
        const canvas = document.createElement('canvas');
        canvas.width = w;
        canvas.height = h;
        const ctx = canvas.getContext('2d');
        if (!ctx) {
          resolve(String(reader.result));
          return;
        }
        ctx.drawImage(img, 0, 0, w, h);
        resolve(canvas.toDataURL('image/png', 0.85));
      };
      img.src = String(reader.result);
    };
    reader.readAsDataURL(file);
  });
}

/** Standardized two-column profile editor row. */
export function ProfileFieldRow({
  label,
  hint,
  children,
}: {
  label: string;
  hint?: string;
  children: React.ReactNode;
}) {
  return (
    <div className="flex flex-col gap-1 py-3.5 sm:flex-row sm:items-center sm:justify-between sm:gap-6">
      <div className="flex shrink-0 items-center gap-2">
        <span className="text-sm font-medium text-white/80">{label}</span>
        {hint && (
          <span className="rounded-full border border-emerald-400/35 bg-emerald-500/15 px-2 py-0.5 text-[10px] font-semibold text-emerald-300">
            {hint}
          </span>
        )}
      </div>
      <div className="flex-1 sm:max-w-xs">{children}</div>
    </div>
  );
}

/** Circular profile avatar preview rendered via Next Image without unoptimized lint suppressions. */
export function AvatarCircle({
  name,
  avatarData,
  size,
}: {
  name: string;
  avatarData: string | null;
  size: 'md' | 'lg';
}) {
  const dim = size === 'lg' ? 'h-14 w-14 text-lg' : 'h-11 w-11 text-sm';
  const px = size === 'lg' ? 56 : 44;
  const effectiveAvatar = avatarData || getDefaultAvatarForName(name);
  return (
    <Image
      src={effectiveAvatar}
      alt={name}
      width={px}
      height={px}
      unoptimized
      className={`${dim} rounded-full border border-cyan-400/65 object-cover shadow-[0_0_12px_rgba(34,211,238,0.22)]`}
    />
  );
}
