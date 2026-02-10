/**
 * Centralized error handling utilities
 * Provides consistent error handling across the application
 */

/**
 * Formats error messages for display to users
 * @param {Error|string} error - The error object or error message
 * @returns {string} - User-friendly error message
 */
export function formatError(error) {
  if (typeof error === 'string') {
    return error;
  }

  if (error instanceof Error) {
    // Handle network errors
    if (error.message.includes('Failed to fetch') || error.message.includes('NetworkError')) {
      return 'Network error: Please check your internet connection and try again.';
    }

    // Handle API errors
    if (error.message.includes('Cannot connect to server')) {
      return 'Cannot connect to server. Please ensure the API server is running.';
    }

    // Return the error message if it's user-friendly
    if (error.message && !error.message.includes('Error:')) {
      return error.message;
    }

    // Default error message
    return 'An unexpected error occurred. Please try again.';
  }

  return 'An unexpected error occurred. Please try again.';
}

/**
 * Logs error to console in development mode
 * @param {Error|string} error - The error to log
 * @param {string} context - Context where the error occurred
 */
export function logError(error, context = '') {
  if (import.meta.env.DEV) {
    console.error(`[Error${context ? ` in ${context}` : ''}]:`, error);
  }
}

/**
 * Creates a standardized error handler for async operations
 * @param {Function} asyncFn - The async function to wrap
 * @param {string} context - Context for error logging
 * @returns {Function} - Wrapped function with error handling
 */
export function withErrorHandling(asyncFn, context = '') {
  return async (...args) => {
    try {
      return await asyncFn(...args);
    } catch (error) {
      logError(error, context);
      throw error;
    }
  };
}
