/**
 * Safe wrapper for @react-native-google-signin/google-signin.
 * Prevents the app from crashing when the native module (RNGoogleSignin)
 * is not linked into the native binary (e.g. running JS in an old APK via expo start).
 * When unavailable, isAvailable === false and the Google Sign-In button is disabled.
 */

import { GOOGLE_WEB_CLIENT_ID } from '@env';

// Fallback status codes used when native module is absent
const fallbackStatusCodes = {
  SIGN_IN_CANCELLED: 'SIGN_IN_CANCELLED',
  IN_PROGRESS: 'IN_PROGRESS',
  PLAY_SERVICES_NOT_AVAILABLE: 'PLAY_SERVICES_NOT_AVAILABLE',
  SIGN_IN_REQUIRED: 'SIGN_IN_REQUIRED',
};

type GoogleSigninType = typeof import('@react-native-google-signin/google-signin').GoogleSignin;
type StatusCodesType = typeof import('@react-native-google-signin/google-signin').statusCodes;

let _GoogleSignin: GoogleSigninType | null = null;
let _statusCodes: StatusCodesType = fallbackStatusCodes as unknown as StatusCodesType;

try {
  // This will throw "TurboModuleRegistry.getEnforcing ... could not be found"
  // if the native binary does not include RNGoogleSignin.
  // eslint-disable-next-line @typescript-eslint/no-var-requires
  const mod = require('@react-native-google-signin/google-signin');
  _GoogleSignin = mod.GoogleSignin;
  _statusCodes = mod.statusCodes;

  // Configure with webClientId so we get an idToken for backend verification
  _GoogleSignin?.configure({
    webClientId: GOOGLE_WEB_CLIENT_ID,
    offlineAccess: false,
  });
} catch {
  // Native module not available in this APK build - degrade gracefully
}

export const isGoogleSignInAvailable = _GoogleSignin !== null;
export const GoogleSignin = _GoogleSignin;
export const statusCodes = _statusCodes;
