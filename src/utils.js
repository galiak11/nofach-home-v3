/**
 * Utility functions for page navigation
 *
 * This file provides a createPageUrl helper for Base44 app navigation.
 */

/**
 * Creates a URL for navigating to a page in the app.
 * @param {string} pageName - The name of the page (e.g., 'AppPlatform')
 * @returns {string} The URL path for the page
 */
export function createPageUrl(pageName) {
  // For Base44 apps, pages are typically at the root or under /pages/
  // AppPlatform is usually the main page at root
  if (pageName === 'AppPlatform') {
    return '/';
  }
  return `/${pageName}`;
}
