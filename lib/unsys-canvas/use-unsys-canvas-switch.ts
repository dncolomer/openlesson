"use client";

import { useEffect, useState } from "react";
import { parseUnsysCanvasSwitch } from "@/lib/unsys-canvas/unsys-canvas-switch";

/** Client read of `?unsysCanvas=1`. Default off until the query is present. */
export function useUnsysCanvasSwitch(): boolean {
  const [enabled, setEnabled] = useState(false);
  useEffect(() => {
    setEnabled(parseUnsysCanvasSwitch(window.location.search));
  }, []);
  return enabled;
}
