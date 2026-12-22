"use client";

import React, { useEffect } from "react";

const POLL_MS = 60_000;

interface ActuatorInfo {
  data?: { buildId?: string | null };
}

export const BuildRefresher: React.FC<{ buildId: string }> = ({ buildId }) => {
  useEffect(() => {
    let cancelled = false;
    const poll = async () => {
      try {
        const res = await fetch("/api/actuator/info", { cache: "no-store" });
        const json = (await res.json()) as ActuatorInfo;
        const current = json.data?.buildId;
        if (!cancelled && current && current !== buildId) {
          window.location.reload();
        }
      } catch {
        // A failed poll means the server did not answer; stay on the
        // current build and let the next poll retry.
      }
    };
    poll();
    const timer = setInterval(poll, POLL_MS);
    return () => {
      cancelled = true;
      clearInterval(timer);
    };
  }, [buildId]);

  return null;
};
