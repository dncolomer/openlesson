"use client";

import { useEffect, useMemo, useState } from "react";
import {
  fetchAestheticPackages,
  pickRandomAestheticPackage,
  resolveFlowAestheticPackages,
  type AestheticPackage,
} from "@/lib/aesthetics";

export type FlowAestheticScope = {
  /** When true, use only this flow's protocol still and org custom URLs. */
  scopedToFlow: boolean;
  protocolStill?: string | null;
  orgCustomUrls?: readonly string[] | null;
};

export function useAestheticPackages(scope?: FlowAestheticScope) {
  const [aestheticPackages, setAestheticPackages] = useState<AestheticPackage[]>([]);
  const [aestheticsLoading, setAestheticsLoading] = useState(true);
  const [selectedAestheticId, setSelectedAestheticId] = useState<string | null>(null);

  const scopedToFlow = scope?.scopedToFlow === true;
  const protocolStill = String(scope?.protocolStill || "").trim();
  const orgCustomKey = (scope?.orgCustomUrls ?? []).map((url) => String(url || "").trim()).filter(Boolean).join("\n");

  useEffect(() => {
    let cancelled = false;
    setAestheticsLoading(true);

    const applyPackages = (packages: AestheticPackage[], locked: boolean) => {
      if (cancelled) return;
      const chosen = locked
        ? packages[0]
        : pickRandomAestheticPackage(packages);
      setAestheticPackages(
        chosen
          ? packages.map((pkg) => (pkg.id === chosen.id ? chosen : pkg))
          : packages,
      );
      setSelectedAestheticId((current) => {
        if (locked) return chosen?.id ?? null;
        return current ?? chosen?.id ?? null;
      });
    };

    if (scopedToFlow) {
      const resolved = resolveFlowAestheticPackages({
        protocolStill,
        orgCustomUrls: orgCustomKey ? orgCustomKey.split("\n") : [],
      });
      if (resolved.source !== "system") {
        applyPackages(resolved.packages, resolved.locked);
        setAestheticsLoading(false);
        return () => {
          cancelled = true;
        };
      }
    }

    fetchAestheticPackages()
      .then((packages) => {
        applyPackages(packages, false);
      })
      .catch(() => {
        if (cancelled) return;
        setAestheticPackages([]);
      })
      .finally(() => {
        if (!cancelled) setAestheticsLoading(false);
      });
    return () => {
      cancelled = true;
    };
  }, [scopedToFlow, protocolStill, orgCustomKey]);

  const selectedAesthetic = useMemo(
    () =>
      aestheticPackages.find((pkg) => pkg.id === selectedAestheticId) ?? aestheticPackages[0],
    [aestheticPackages, selectedAestheticId],
  );

  return {
    aestheticPackages,
    aestheticsLoading,
    selectedAestheticId,
    setSelectedAestheticId,
    selectedAesthetic,
  };
}
