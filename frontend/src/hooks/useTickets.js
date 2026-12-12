// Fetches paginated tickets with AbortController cleanup to prevent stale responses.
// Used by TicketList page.
import { useCallback, useEffect, useState } from 'react';
import { fetchTickets } from '../api/tickets';
import { getApiError } from '../api/client';

export function useTickets(filters) {
  const [tickets, setTickets] = useState([]);
  const [meta, setMeta] = useState({ page: 1, limit: 10, total: 0, totalPages: 1 });
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState(null);
  const [refreshIndex, setRefreshIndex] = useState(0);

  const refetch = useCallback(() => {
    setRefreshIndex((prev) => prev + 1);
  }, []);

  useEffect(() => {
    const controller = new AbortController();
    setIsLoading(true);
    setError(null);

    fetchTickets(filters, controller.signal)
      .then((result) => {
        setTickets(result.tickets);
        setMeta(result.meta);
      })
      .catch((err) => {
        if (err.name === 'CanceledError' || err.code === 'ERR_CANCELED') {
          return;
        }
        setError(getApiError(err));
      })
      .finally(() => {
        if (!controller.signal.aborted) {
          setIsLoading(false);
        }
      });

    return () => controller.abort();
  }, [JSON.stringify(filters), refreshIndex]);

  return { tickets, meta, isLoading, error, refetch };
}
