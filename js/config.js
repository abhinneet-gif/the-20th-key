// ============================================================================
//  THE 20TH KEY — site configuration. This is the only file you need to edit
//  to connect the game to your own Firebase project and Cloudflare Worker.
//  Nothing in here is secret: Firebase web keys are designed to be public.
// ============================================================================

export const CONFIG = {
  // Where the game lives. Replace GAME_SUBDOMAIN once you have chosen it (see SETUP.md, step 6).
  gameUrl: 'https://GAME_SUBDOMAIN.audigital.in/',

  // Your Worker address from `npx wrangler deploy` (see SETUP.md, step 4). No trailing slash.
  apiBase: 'https://the-20th-key-api.audigital-games.workers.dev',

  // Firebase console → Project settings → General → Your apps → Web app → SDK setup and configuration.
  firebase: {
    apiKey: 'AIzaSyAHurhtb-qnzY7-XMdgAULfsnAOtW8sEug',
    authDomain: 'the-20th-key.firebaseapp.com',
    projectId: 'the-20th-key',
    appId: '1:57426326538:web:57ca8e6e41150267535bf3',
  },

  // Usernames are turned into private sign-in addresses on this domain. Must match the Worker's
  // LOGIN_DOMAIN (by default <project-id>.firebaseapp.com). No email is ever sent to them.
  loginDomain: 'the-20th-key.firebaseapp.com',

  // Optional: reCAPTCHA v3 site key for Firebase App Check (see SETUP.md, step 8). Leave empty to skip.
  appCheckSiteKey: '',

  contactEmail: 'contact@audigital.in',
};

export const FIREBASE_SDK = 'https://www.gstatic.com/firebasejs/10.12.2';
