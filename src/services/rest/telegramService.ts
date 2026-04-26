/**
 * telegramService — Telegram account linking for mobile.
 * Mirrors the web's getTelegramStartLink pattern.
 */

import apiService from '@/services/api';
import type { ApiResponse } from '@/types';

export interface TelegramStartLinkDto {
  startToken: string;
  deepLink: string | null;
  botUsername: string | null;
  expiresInMinutes: number;
}

/**
 * Fetch a one-time start token from the backend, then return the deep link URL
 * that opens the Telegram bot with the token pre-filled.
 */
export async function getTelegramStartLink(): Promise<TelegramStartLinkDto> {
  const res = await apiService.get<TelegramStartLinkDto>('/telegram/start-token');
  if (!res.isSuccess || !res.data) {
    throw new Error(res.message ?? 'Không lấy được liên kết Telegram');
  }
  return res.data;
}

/**
 * Build the URL to open in Linking / browser.
 * Prefers deepLink (tg://), falls back to https://t.me/...
 */
export function buildTelegramUrl(dto: TelegramStartLinkDto): string | null {
  if (dto.deepLink) return dto.deepLink;
  if (dto.botUsername) return `https://t.me/${dto.botUsername}?start=${dto.startToken}`;
  return null;
}
