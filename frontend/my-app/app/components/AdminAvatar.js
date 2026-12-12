'use client';

import { useState } from 'react';

export function getInitials(name) {
  if (!name || typeof name !== 'string') return '?';
  const parts = name.trim().split(/\s+/).filter(Boolean);
  if (parts.length === 0) return '?';
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return `${parts[0][0]}${parts[parts.length - 1][0]}`.toUpperCase();
}

export default function AdminAvatar({
  name = '',
  profileImage = '',
  sizeClass = 'w-9 h-9',
  textClass = 'text-xs',
  ringClass = 'ring-2 ring-indigo-500/20',
}) {
  const [imgFailed, setImgFailed] = useState(false);
  const hasImage = Boolean(profileImage && profileImage.trim()) && !imgFailed;
  const initials = getInitials(name);

  if (hasImage) {
    return (
      <img
        key={profileImage}
        src={profileImage}
        alt={name || 'Admin profile'}
        onError={() => setImgFailed(true)}
        className={`${sizeClass} rounded-full object-cover flex-shrink-0 ${ringClass}`}
      />
    );
  }

  return (
    <div
      aria-label={name || 'Admin avatar'}
      className={`${sizeClass} rounded-full bg-gradient-to-br from-blue-600 via-indigo-600 to-violet-600 text-white font-bold ${textClass} flex items-center justify-center flex-shrink-0 shadow-md shadow-indigo-500/25 select-none ${ringClass}`}
    >
      {initials}
    </div>
  );
}
