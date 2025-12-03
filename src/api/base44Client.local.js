/**
 * LOCAL DEVELOPMENT VERSION of base44Client
 *
 * Creates a new client with requiresAuth: false to prevent SDK's
 * automatic auth check and redirect.
 *
 * Used only when running with vite.config.local.js
 *
 * This file is a PERMANENT addition - it does not conflict with Base44
 * because Base44 doesn't track it.
 */

import { createClient } from '@base44/sdk';

console.log('🔧 LOCAL DEV MODE: Using mocked auth');

// Create client WITHOUT requiresAuth to prevent automatic redirect
const base44 = createClient({
  appId: "6930253296b5c3b67b593b70",  // app_home_v3's app ID
  requiresAuth: false  // CRITICAL: Prevents SDK's auto-redirect
});

// Mock user for local development
const mockLocalUser = {
  email: 'localdev@test.com',
  full_name: 'Local Developer',
  role: 'admin'
};

// Override auth methods for local dev
base44.auth = {
  ...base44.auth,
  isAuthenticated: async () => true,
  me: async () => mockLocalUser,
  redirectToLogin: (returnUrl) => {
    console.log('🔧 LOCAL DEV: Skipping SSO redirect to:', returnUrl);
  },
  logout: async () => {
    console.log('🔧 LOCAL DEV: Mock logout');
    localStorage.removeItem('currentUser');
    localStorage.removeItem('isAdmin');
  }
};

// Re-export
export { base44 };
