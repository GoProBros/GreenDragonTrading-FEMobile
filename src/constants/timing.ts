/**
 * Timing constants — centralised magic-number durations used across services and UI.
 * Import from @/constants instead of using inline literals.
 */

/** Delay before reconnecting SignalR hubs after a drop (ms). */
export const RECONNECT_DELAY_MS = 5000;

/** Short delay before scrolling a list to end after new content renders (ms). */
export const SCROLL_TO_END_DELAY_MS = 80;

/** Initial settle delay after SignalR connect before subscribing (ms). */
export const SIGNALR_CONNECT_DELAY_MS = 120;

/** Debounce wait time for search inputs (ms). */
export const SEARCH_DEBOUNCE_MS = 500;
