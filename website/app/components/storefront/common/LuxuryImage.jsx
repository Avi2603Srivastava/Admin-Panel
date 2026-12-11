'use client';

import { useState } from 'react';
import Image from 'next/image';
import { FiImage } from 'react-icons/fi';
import { resolveMediaUrl, isCloudinaryUrl } from '../../../services/storefrontApi';

export default function LuxuryImage({
  src,
  alt = 'Luxury Jewellery',
  className = '',
  containerClassName = '',
  priority = false,
  sizes = '(max-width: 768px) 100vw, (max-width: 1200px) 50vw, 33vw',
}) {
  const [failed, setFailed] = useState(false);
  const resolved = resolveMediaUrl(src);

  if (!resolved || failed) {
    return (
      <div
        className={`flex flex-col items-center justify-center bg-[#FAF7F0] text-[#A6823F]/70 border border-[#E8DDC9] ${containerClassName || className}`}
        aria-label={alt}
      >
        <FiImage className="w-7 h-7 mb-1.5 opacity-60" />
        <span className="text-[11px] uppercase tracking-[0.2em] font-medium text-[#7A6B52]">
          Image Unavailable
        </span>
      </div>
    );
  }

  return (
    <div className={`relative overflow-hidden bg-[#FAF7F0] ${containerClassName}`}>
      <Image
        src={resolved}
        alt={alt}
        fill
        sizes={sizes}
        priority={priority}
        unoptimized={!isCloudinaryUrl(resolved)}
        onError={() => setFailed(true)}
        className={`object-cover ${className}`}
      />
    </div>
  );
}
