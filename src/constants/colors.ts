/**
 * KF Stock Design System - Colors
 * Màu sắc cho ứng dụng chứng khoán
 * Tuân thủ WCAG 2.1 AA contrast ratio
 */

// Primary - Green (Màu xanh lá - Tăng giá)
export const Primary = {
  50: '#f0fdf4',
  100: '#dcfce7',
  200: '#bbf7d0',
  300: '#86efac',
  400: '#4ade80',
  500: '#22c55e',  // Main brand color
  600: '#16a34a',
  700: '#15803d',
  800: '#166534',
  900: '#14532d',
};

// Accent - Purple (Màu tím - Phụ)
export const Accent = {
  50: '#faf5ff',
  100: '#f3e8ff',
  200: '#e9d5ff',
  300: '#d8b4fe',
  400: '#c084fc',
  500: '#a855f7',  // Main accent
  600: '#9333ea',
  700: '#7e22ce',
  800: '#6b21a8',
  900: '#581c87',
};

// Semantic Colors
export const Semantic = {
  success: '#22c55e',     // Tăng giá
  danger: '#ef4444',      // Giảm giá
  dangerMid: '#f87171',   // red-400 (AI error / tint mid)
  dangerLight: '#fca5a5', // red-300 (AI error / tint light)
  dangerFaint: '#fecaca', // red-200 (AI error / tint faint)
  warning: '#f59e0b',     // Tham chiếu
  info: '#3b82f6',        // Thông tin
};

// Neutral - Gray Scale
export const Neutral = {
  white: '#ffffff',
  gray50: '#f9fafb',
  gray100: '#f3f4f6',
  gray200: '#e5e7eb',
  gray300: '#d1d5db',
  gray400: '#9ca3af',
  gray500: '#6b7280',
  gray600: '#4b5563',
  gray700: '#374151',
  gray800: '#1f2937',
  gray900: '#111827',
  black: '#000000',
  
  // Dark mode specific
  dark50: '#18181b',
  dark100: '#27272a',
  dark200: '#3f3f46',
  dark300: '#52525b',
  dark400: '#71717a',
  dark500: '#a1a1aa',
};

// Stock Market Specific Colors
export const Stock = {
  increase: '#22c55e',           // Tăng
  decrease: '#ef4444',           // Giảm
  reference: '#f59e0b',          // Tham chiếu
  ceiling: '#a855f7',            // Trần
  floor: '#06b6d4',              // Sàn

  // Chart colors
  candleUp: '#22c55e',
  candleDown: '#ef4444',
  volumeBar: '#a855f7',

  // Order book
  bidBg: 'rgba(34, 197, 94, 0.1)',
  bidText: '#22c55e',
  askBg: 'rgba(239, 68, 68, 0.1)',
  askText: '#ef4444',
  matchedBg: 'rgba(168, 85, 247, 0.1)',
  matchedText: '#a855f7',
};

/**
 * Brand-specific accent colors that fall outside the generic semantic palette.
 * Used by analysis modules (FA / TA / CANSLIM) and other identity surfaces.
 */
export const Brand = {
  /** Vivid green accent used by advisor / scoring modules. */
  advisor: '#34C85E',
  /** Faint background tint of the advisor accent (10% alpha). */
  advisorBgTint: 'rgba(52, 200, 94, 0.1)',
  /** Google brand blue for sign-in buttons. */
  google: '#4285F4',
};


