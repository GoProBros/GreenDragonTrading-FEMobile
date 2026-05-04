/**
 * Shared helpers for GroupHub sub-components.
 */

import { AvatarGradients } from '@/constants';

const AVATAR_GRADIENT_PAIRS: readonly (readonly [string, string])[] = AvatarGradients;

export function getAvatarGradient(name: string): readonly [string, string] {
  let h = 0;
  for (let i = 0; i < name.length; i++) {
    h = name.charCodeAt(i) + ((h << 5) - h);
  }
  return AVATAR_GRADIENT_PAIRS[Math.abs(h) % AVATAR_GRADIENT_PAIRS.length];
}

export function formatRelative(dateStr: string | null | undefined): string {
  if (!dateStr) return '';
  const date = new Date(dateStr);
  const diff = Math.floor((Date.now() - date.getTime()) / 1000);
  if (diff < 3600) {
    return date.toLocaleTimeString('vi-VN', { hour: '2-digit', minute: '2-digit', hour12: false });
  }
  if (diff < 86400) return `${Math.floor(diff / 3600)} giờ trước`;
  if (diff < 604800) return `${Math.floor(diff / 86400)} ngày trước`;
  return date.toLocaleDateString('vi-VN', {
    day: '2-digit',
    month: '2-digit',
    year: 'numeric',
  });
}
