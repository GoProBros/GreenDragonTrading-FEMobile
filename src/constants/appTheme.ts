/**
 * App Theme — semantic color tokens for dark / light mode
 * All screens should use these tokens instead of hardcoded hex values.
 */

export type AppColors = {
  // ─── Backgrounds ──────────────────────────────────────────────────
  bgScreen: string;       // outermost screen background
  bgHeader: string;       // header / sticky bars
  bgCard: string;         // main card surface
  bgCardAlt: string;      // secondary card surface
  bgElevated: string;     // inputs, modals inner surface
  bgModal: string;        // bottom-sheet / modal backdrop content
  bgSubtle: string;       // very light tint overlay (e.g. active rows)

  // ─── Text ─────────────────────────────────────────────────────────
  textPrimary: string;
  textSecondary: string;  // e.g. Neutral.gray400 equivalent
  textMuted: string;      // e.g. Neutral.gray500 equivalent
  textDisabled: string;   // e.g. Neutral.gray600 equivalent
  textPlaceholder: string;

  // ─── Borders ──────────────────────────────────────────────────────
  borderFaint: string;    // divider lines between rows
  borderSubtle: string;   // card / section borders
  borderMedium: string;   // focused inputs, active borders
  borderStrong: string;   // explicit borders on highlighted elements

  // ─── Icon tint (neutral) ──────────────────────────────────────────
  iconMuted: string;

  // ─── Gradients (passed directly to LinearGradient colors prop) ───
  gradientScreen: readonly [string, string];
  gradientHeader: readonly [string, string];
  gradientTabBar: readonly [string, string];

  // ─── Status bar ───────────────────────────────────────────────────
  statusBarStyle: 'light-content' | 'dark-content';
  statusBarBg: string;

  // ─── Handle bar (modal drag indicator) ───────────────────────────
  handleBar: string;

  // ─── Skeleton / loading ───────────────────────────────────────────
  skeletonBase: string;
};

// ─── Dark ─────────────────────────────────────────────────────────────────────

export const darkColors: AppColors = {
  bgScreen: '#0d0d0d',
  bgHeader: '#111111',
  bgCard: '#111111',
  bgCardAlt: '#1a1a1a',
  bgElevated: '#1e1e2e',
  bgModal: '#111111',
  bgSubtle: 'rgba(255,255,255,0.04)',

  textPrimary: '#ffffff',
  textSecondary: '#9ca3af',  // Neutral.gray400
  textMuted: '#6b7280',       // Neutral.gray500
  textDisabled: '#4b5563',    // Neutral.gray600
  textPlaceholder: '#374151', // Neutral.gray700

  borderFaint: 'rgba(255,255,255,0.04)',
  borderSubtle: 'rgba(255,255,255,0.07)',
  borderMedium: 'rgba(255,255,255,0.10)',
  borderStrong: 'rgba(255,255,255,0.15)',

  iconMuted: '#9ca3af',

  gradientScreen: ['#0d0d0d', '#1a1a1a'],
  gradientHeader: ['#111111', '#0d0d0d'],
  gradientTabBar: ['#0d0d0d', '#1a1a1a'],

  statusBarStyle: 'light-content',
  statusBarBg: '#0d0d0d',

  handleBar: '#333333',
  skeletonBase: '#1e1e2e',
};

// ─── Light ────────────────────────────────────────────────────────────────────

export const lightColors: AppColors = {
  bgScreen: '#f0f2f7',
  bgHeader: '#ffffff',
  bgCard: '#ffffff',
  bgCardAlt: '#f7f8fc',
  bgElevated: '#eaecf5',
  bgModal: '#ffffff',
  bgSubtle: 'rgba(0,0,0,0.03)',

  textPrimary: '#0d0d0d',
  textSecondary: '#4b5563',   // darker for light bg
  textMuted: '#6b7280',
  textDisabled: '#9ca3af',
  textPlaceholder: '#9ca3af',

  borderFaint: 'rgba(0,0,0,0.06)',
  borderSubtle: 'rgba(0,0,0,0.09)',
  borderMedium: 'rgba(0,0,0,0.13)',
  borderStrong: 'rgba(0,0,0,0.18)',

  iconMuted: '#6b7280',

  gradientScreen: ['#f0f2f7', '#e8eaf4'],
  gradientHeader: ['#ffffff', '#f5f6fb'],
  gradientTabBar: ['#ffffff', '#f5f6fb'],

  statusBarStyle: 'dark-content',
  statusBarBg: '#ffffff',

  handleBar: '#d1d5db',
  skeletonBase: '#eaecf5',
};

// ─── Gradient Pairs (pass directly to LinearGradient `colors` prop) ──────────

export const Gradients = {
  primaryTeal:      ['#16a34a', '#14b8a6'] as const,  // Primary[600] → teal
  dangerDeep:       ['#ef4444', '#dc2626'] as const,  // Semantic.danger → deep red
  accentPink:       ['#a855f7', '#ec4899'] as const,  // Accent[500] → pink
  cyanTeal:         ['#06b6d4', '#14b8a6'] as const,  // Stock.floor → teal
  advisorGreen:     ['#34C85E', '#2ab84d'] as const,  // Brand.advisor → deep green
  disabledDark:     ['#333333', '#444444'] as const,  // disabled states
  dashboardPurple:  ['#9333ea', '#a855f7'] as const,  // Accent[600] → Accent[500] – Dashboard tab
} as const;

// ─── Avatar Gradient Pool ─────────────────────────────────────────────────────
// Round-robin through these pairs to color user avatars consistently.

export const AvatarGradients = [
  ['#7c3aed', '#a855f7'] as const,  // purple
  ['#db2777', '#ec4899'] as const,  // pink
  ['#dc2626', '#f87171'] as const,  // red
  ['#d97706', '#fbbf24'] as const,  // amber
  ['#059669', '#34d399'] as const,  // emerald
  ['#0891b2', '#22d3ee'] as const,  // cyan
  ['#2563eb', '#60a5fa'] as const,  // blue
] as const;
