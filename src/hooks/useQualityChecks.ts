import { useCallback, useEffect, useState } from "react";
import { getQualityChecks } from "../services/lotService";
import type { EventStatus, QualityChecksList, QualityResult } from "../types/types";

export const QUALITY_CHECK_PAGE_SIZE = 20;

export function useQualityChecks(
  status: EventStatus | undefined,
  result: QualityResult | undefined,
  page: number,
  order: "asc" | "desc",
) {
  const [data, setData] = useState<QualityChecksList | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [refreshVersion, setRefreshVersion] = useState(0);

  const refresh = useCallback(() => {
    setRefreshVersion((version) => version + 1);
  }, []);

  useEffect(() => {
    let cancelled = false;

    async function fetchChecks() {
      try {
        setLoading(true);
        setError(null);
        const response = await getQualityChecks({
          status,
          result,
          order,
          limit: QUALITY_CHECK_PAGE_SIZE,
          offset: (page - 1) * QUALITY_CHECK_PAGE_SIZE,
        });
        if (!cancelled) setData(response);
      } catch (err) {
        if (!cancelled) {
          setError(err instanceof Error ? err.message : "Impossible de charger les contrôles qualité.");
        }
      } finally {
        if (!cancelled) setLoading(false);
      }
    }

    fetchChecks();
    return () => { cancelled = true; };
  }, [status, result, page, order, refreshVersion]);

  return {
    items: data?.items ?? [],
    total: data?.total ?? 0,
    statusCounts: data?.status_counts ?? null,
    loading,
    error,
    refresh,
  };
}