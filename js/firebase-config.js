// Firebase initialisation (Authentication and optional App Check only — the game never writes to Firestore directly).

import { CONFIG, FIREBASE_SDK } from './config.js';

const { initializeApp } = await import(`${FIREBASE_SDK}/firebase-app.js`);
const authSdk = await import(`${FIREBASE_SDK}/firebase-auth.js`);

export const app = initializeApp(CONFIG.firebase);
export const auth = authSdk.getAuth(app);
export const sdk = authSdk;

let appCheck = null;
let appCheckSdk = null;
if (CONFIG.appCheckSiteKey) {
  appCheckSdk = await import(`${FIREBASE_SDK}/firebase-app-check.js`);
  appCheck = appCheckSdk.initializeAppCheck(app, {
    provider: new appCheckSdk.ReCaptchaV3Provider(CONFIG.appCheckSiteKey),
    isTokenAutoRefreshEnabled: true,
  });
}

/** Returns an App Check token, or null when App Check is not configured. */
export async function getAppCheckToken() {
  if (!appCheck) return null;
  try {
    const { token } = await appCheckSdk.getToken(appCheck, false);
    return token;
  } catch {
    return null;
  }
}
