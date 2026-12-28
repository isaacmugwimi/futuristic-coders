"use client";

import { useQuery } from "@tanstack/react-query";

import {
  getAnalytics,
  getProgression,
} from "@/src/services/analytics/analytics.service";

const STALE_TIME = 1000 * 60;

// ============================================================================
// DASHBOARD ANALYTICS
// params: { from?, to? }
// ============================================================================

export const useAnalytics = (params = {}) =>
  useQuery({
    queryKey: ["analytics", params],
    queryFn: () => getAnalytics(params),
    staleTime: STALE_TIME,
  });

// ============================================================================
// PROGRESSION
// params: { fromProgramId, toProgramId, from?, to? }
// ============================================================================

export const useProgression = (params = {}) => {
  const { fromProgramId, toProgramId } = params;

  return useQuery({
    queryKey: ["analytics", "progression", params],
    queryFn: () => getProgression(params),
    enabled: Boolean(
      fromProgramId && toProgramId && fromProgramId !== toProgramId,
    ),
    staleTime: STALE_TIME,
  });
};