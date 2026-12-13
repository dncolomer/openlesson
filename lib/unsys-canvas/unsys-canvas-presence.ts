/**
 * Presence pass-through for UnsysCanvas.
 * OpenLesson does not draw cursors. When the package exports
 * `canvas.presence.upsert` / `travelTo`, the host forwards them.
 */

export type CanvasPresenceActor = {
  actorId: string;
  label?: string;
  kind?: string;
  color?: string;
  x?: number;
  y?: number;
};

export type CanvasPresenceApi = {
  upsert: (actor: CanvasPresenceActor) => void;
  travelTo: (actorId: string, target: string) => void;
};

export function sidePanelRunTarget(commandName: string): string {
  return `sidepanel.${String(commandName || "").trim()}.run`;
}

/** No-op until unsys-canvas ships presence; hosts may replace the impl. */
export function createCanvasPresencePassThrough(
  impl?: Partial<CanvasPresenceApi>,
): CanvasPresenceApi {
  return {
    upsert(actor) {
      impl?.upsert?.(actor);
    },
    travelTo(actorId, target) {
      impl?.travelTo?.(actorId, target);
    },
  };
}
