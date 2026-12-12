// Debounces a changing value by the given delay in milliseconds.
// Used by TicketFilters for search input (400 ms).
import { useEffect, useState } from 'react';

export function useDebounce(value, delayMs = 400) {
  const [debounced, setDebounced] = useState(value);

  useEffect(() => {
    const timer = setTimeout(() => setDebounced(value), delayMs);
    return () => clearTimeout(timer);
  }, [value, delayMs]);

  return debounced;
}
