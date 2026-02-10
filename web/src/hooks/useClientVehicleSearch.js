import { useState, useEffect, useCallback } from 'react';
import { apiRequest } from '../config/api';

// Simple debounce helper
function debounce(fn, delay) {
  let timeoutId;
  return (...args) => {
    if (timeoutId) {
      clearTimeout(timeoutId);
    }
    timeoutId = setTimeout(() => {
      fn(...args);
    }, delay);
  };
}

/**
 * useClientVehicleSearch
 * - Provides debounced live search for clients and vehicles
 * - Uses GET /search/client-vehicle?q=...
 */
export function useClientVehicleSearch(delay = 350) {
  const [query, setQuery] = useState('');
  const [results, setResults] = useState({ clients: [], vehicles: [] });
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  const performSearch = useCallback(
    async (value) => {
      const trimmed = value.trim();
      if (!trimmed) {
        setResults({ clients: [], vehicles: [] });
        setLoading(false);
        setError('');
        return;
      }

      try {
        setLoading(true);
        setError('');
        const data = await apiRequest(
          `/search/client-vehicle?q=${encodeURIComponent(trimmed)}`
        );
        setResults({
          clients: data.clients || [],
          vehicles: data.vehicles || [],
        });
      } catch (err) {
        setError(err.message || 'Failed to search clients/vehicles');
        setResults({ clients: [], vehicles: [] });
      } finally {
        setLoading(false);
      }
    },
    []
  );

  // Debounced version of performSearch
  const debouncedSearch = useCallback(debounce(performSearch, delay), [performSearch, delay]);

  useEffect(() => {
    debouncedSearch(query);
  }, [query, debouncedSearch]);

  return {
    query,
    setQuery,
    results,
    loading,
    error,
  };
}

