import { describe, expect, it } from "vitest";
import fs from "fs";
import path from "path";
import {
  assertGuestDoesNotOwnUserId,
  buildPowParticipantIdentity,
  canvasCursorLabel,
  learnerCanvasDisplayName,
  powAttributionColumns,
  resolveGuestLinkAttribution,
  resolveMapSessionAttribution,
  studentCanvasCommandActor,
} from "@/lib/session-participant-identity";
import { participantAuthFromSession } from "@/lib/verify-session/verify-session-auth";

const ROOT = process.cwd();

describe("session-participant-identity", () => {
  it("guest links never fall back to owner", () => {
    expect(resolveGuestLinkAttribution({ guestUserId: "g1", assignedUserId: null })).toEqual({
      userId: null,
      guestUserId: "g1",
    });
    expect(resolveGuestLinkAttribution({ guestUserId: null, assignedUserId: "u1" })).toEqual({
      userId: "u1",
      guestUserId: null,
    });
    // Missing guest — no owner fallback
    expect(resolveGuestLinkAttribution({ guestUserId: null, assignedUserId: null })).toEqual({
      userId: null,
      guestUserId: null,
    });
  });

  it("map sessions attribute to signed-in user only", () => {
    expect(resolveMapSessionAttribution("member-1")).toEqual({
      userId: "member-1",
      guestUserId: null,
    });
  });

  it("powAttributionColumns never dual-stamps guest with user_id", () => {
    const guest = buildPowParticipantIdentity({ guestUserId: "g-abc" });
    expect(powAttributionColumns(guest)).toEqual({ user_id: null, guest_user_id: "g-abc" });
    expect(
      assertGuestDoesNotOwnUserId({ user_id: "owner", guest_user_id: "g1" }),
    ).toEqual({ user_id: null, guest_user_id: "g1" });
  });

  it("student canvas cursor uses display name or You, never Unknown participant", () => {
    expect(learnerCanvasDisplayName({ displayName: "Ada Lovelace" })).toBe("Ada Lovelace");
    expect(learnerCanvasDisplayName({ identity: "bev" })).toBe("bev");
    expect(
      learnerCanvasDisplayName({ identity: "lti:https://moodle.example.edu:user-9" }),
    ).toBeNull();
    expect(canvasCursorLabel({ isLocal: true, displayName: "Ada Lovelace" })).toBe("Ada Lovelace");
    expect(canvasCursorLabel({ isLocal: true })).toBe("You");
    expect(canvasCursorLabel({ isLocal: false })).toBe("Learner");
    expect(studentCanvasCommandActor({ isLocal: true }).label).toBe("You");
    expect(
      studentCanvasCommandActor({
        actorId: "lti:https://moodle.example.edu:user-9",
        displayName: "Ada Lovelace",
        isLocal: true,
      }),
    ).toEqual({ id: "lti:https://moodle.example.edu:user-9", label: "Ada Lovelace" });
    expect(JSON.stringify(studentCanvasCommandActor({ isLocal: true }))).not.toContain(
      "Unknown participant",
    );
  });

  it("participantAuthFromSession does not use workspace owner when guest missing", () => {
    const p = participantAuthFromSession({
      user_id: "owner",
      guest_user_id: null,
      assigned_user_id: null,
      workspaces: { user_id: "owner" },
    });
    expect(p).toEqual({ userId: null, guestUserId: null, assignedUserId: null });
  });
});

describe("guest-link attribution wiring", () => {
  it("Verify speech inserts force null user_id when guest present", () => {
    const auth = fs.readFileSync(
      path.join(ROOT, "lib/verify-session/verify-session-auth.ts"),
      "utf8",
    );
    expect(auth).toContain("user_id: access.guestUserId ? null : access.userId");
    const canvas = fs.readFileSync(
      path.join(ROOT, "app/api/verify/session/canvas/route.ts"),
      "utf8",
    );
    expect(canvas).toContain("authContextFromTapAccess");
    const tapSpeech = fs.readFileSync(
      path.join(ROOT, "app/api/verify/session/speech/route.ts"),
      "utf8",
    );
    expect(tapSpeech).toMatch(/guestUserId \? null/);
  });
});
