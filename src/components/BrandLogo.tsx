'use client';

import Image from 'next/image';
import * as React from 'react';
import { cn } from '@/lib/utils';

interface BrandLogoProps {
  className?: string;
  alt?: string;
}

export function BrandLogo({ className, alt = 'Trippo logo' }: BrandLogoProps) {
  return (
    <Image
      src="/images/trippo-logo.png"
      alt={alt}
      width={40}
      height={40}
      style={{ backgroundColor: '#ffffff' }}
      className={cn(
        'shrink-0 rounded-full object-cover ring-1 ring-cyan-400/65 shadow-[0_0_12px_rgba(34,211,238,0.3)]',
        className
      )}
    />
  );
}
