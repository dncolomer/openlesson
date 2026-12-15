import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { existsSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import { SessionDataCard } from "@/components/session-view/session-data-card";
import {
  SessionTopicCard,
  sessionSidebarTopic,
} from "@/components/session-view/work-canvas-dock-bar";
import {
  LEARN_ELAPSED_CLOCK_MAX_SECONDS,
  SESSION_DATA_CARD_REM,
  SESSION_SIDEBAR_COLLAPSED_REM,
  SESSION_SIDEBAR_EXPANDED_REM,
  SESSION_TOPIC_CARD_REM,
  SESSION_TOPIC_DOCK_CHIP_REM,
  formatLearnElapsedClock,
  ileSidebarSignalCount,
  sessionSidebarHasSection,
  sessionSidebarRailStyle,
  sessionSidebarSections,
  sessionSidebarWidthRem,
  type SessionSidebarSection,
} from "@/lib/session-sidebar";
import { formatIleWorkCanvasTimer } from "@/lib/work-canvas/work-canvas-timer";
import { parseSessionSidebarStyle, sessionSidebarStyleCssVars } from "@/lib/session-sidebar-style";

const ROOT = join(__dirname, "../..");

const ILE_SECTIONS: SessionSidebarSection[] = ["focus", "chapters", "signals", "save"];
const TAP_SECTIONS: SessionSidebarSection[] = ["focus", "chapters", "signals", "clock", "save"];
const TOPIC_TITLE = "Just war";

describe("session sidebar mode configuration", () => {
  it("keeps TAP Learning, TAP, and verification TAP section sets", () => {
    expect(sessionSidebarSections("ile")).toEqual(ILE_SECTIONS);
    expect(sessionSidebarSections("tap")).toEqual(TAP_SECTIONS);
    expect(sessionSidebarSections("verification-tap")).toEqual(TAP_SECTIONS);
    expect(sessionSidebarSections("calibrate")).toEqual([
      "focus",
      "chapters",
      "signals",
      "clock",
      "save",
    ]);
    expect(sessionSidebarHasSection("calibrate", "clock")).toBe(true);
    expect(sessionSidebarHasSection("calibrate", "transcript")).toBe(false);

    for (const mode of ["tap", "verification-tap"] as const) {
      const sections = sessionSidebarSections(mode);
      expect(sections).toContain("focus");
      expect(sections).toContain("chapters");
      expect(sections).toContain("signals");
      expect(sections.join(",")).not.toContain("data");
      expect(sections).not.toContain("transcript");
      expect(sections).toContain("clock");
      expect(sessionSidebarHasSection(mode, "signals")).toBe(true);
      expect(sections).not.toContain("logs");
      expect(sessionSidebarHasSection(mode, "save")).toBe(true);
    }

    expect(sessionSidebarHasSection("ile", "focus")).toBe(true);
    expect(sessionSidebarHasSection("ile", "chapters")).toBe(true);
    expect(sessionSidebarHasSection("ile", "signals")).toBe(true);
    expect(sessionSidebarSections("ile").join(",")).not.toContain("data");
    expect(sessionSidebarHasSection("ile", "clock")).toBe(false);
  });

  it("locks the rail and expanded column widths", () => {
    expect(SESSION_SIDEBAR_COLLAPSED_REM).toBeGreaterThanOrEqual(5.5);
    expect(SESSION_SIDEBAR_COLLAPSED_REM).toBeLessThanOrEqual(7.5);
    expect(SESSION_SIDEBAR_EXPANDED_REM).toBe(16);
    expect(SESSION_SIDEBAR_EXPANDED_REM).toBeLessThanOrEqual(24);
    expect(SESSION_SIDEBAR_COLLAPSED_REM).toBeLessThan(SESSION_SIDEBAR_EXPANDED_REM);
    expect(sessionSidebarWidthRem(true)).toBe(SESSION_SIDEBAR_COLLAPSED_REM);
    expect(sessionSidebarWidthRem(false)).toBe(SESSION_SIDEBAR_EXPANDED_REM);

    const collapsed = sessionSidebarRailStyle(true);
    const expanded = sessionSidebarRailStyle(false);
    expect(collapsed.width).toBe(`${SESSION_SIDEBAR_COLLAPSED_REM}rem`);
    expect(collapsed.minWidth).toBe(collapsed.width);
    expect(collapsed.maxWidth).toBe(collapsed.width);
    expect(collapsed.flexShrink).toBe(0);
    expect(expanded.width).toBe(`${SESSION_SIDEBAR_EXPANDED_REM}rem`);
    expect(expanded.width).not.toBe("0");
    expect(collapsed.width).not.toBe("0");
    expect(Number.parseFloat(collapsed.width)).toBeGreaterThan(0);
  });

  it("maps org sidebar tokens for Unsys Canvas and the loading rail", () => {
    const parsed = parseSessionSidebarStyle({
      prompt: "brass on ink",
      backgroundImage: "https://cdn.example/sidebar.jpg",
      tokens: {
        background: "#120800",
        border: "rgba(255,200,80,0.4)",
        text: "#f4e1b0",
      },
    });
    const vars = sessionSidebarStyleCssVars(parsed);
    expect(vars["--session-sidebar-bg"]).toBe("#120800");
    expect(vars["--session-sidebar-wash"]).toBe("url(https://cdn.example/sidebar.jpg)");
    expect(readFileSync(join(ROOT, "app/globals.css"), "utf8")).toContain(
      "./session-sidebar-theme.css",
    );
    expect(readFileSync(join(ROOT, "app/globals.css"), "utf8")).toContain(
      "./unsys-canvas-sidebar.css",
    );
    expect(readFileSync(join(ROOT, "app/globals.css"), "utf8")).toContain(
      "./hosted-appearance.css",
    );
  });

  it("keeps the topic card as the org logo bar with a light/dark toggle", () => {
    const card = renderToStaticMarkup(
      createElement(SessionTopicCard, {
        id: "chapter-1",
        title: TOPIC_TITLE,
      }),
    );
    expect(SESSION_TOPIC_CARD_REM).toBeGreaterThan(SESSION_TOPIC_DOCK_CHIP_REM);
    expect(SESSION_TOPIC_CARD_REM).toBeGreaterThan(SESSION_DATA_CARD_REM);
    expect(card).toContain("data-canvas-org-logo-bar");
    expect(card).toContain("data-hosted-appearance-toggle");
    expect(card).not.toContain("data-session-topic-card-image");
  });

  it("renders the Data card as four monochrome stream tabs", () => {
    const cardSource = readFileSync(
      join(ROOT, "components/session-view/session-data-card.tsx"),
      "utf8",
    );
    expect(cardSource).toContain('audio: { index: "01", label: "Audio" }');
    expect(cardSource).toContain('muse: { index: "02", label: "EEG" }');
    expect(cardSource).toContain('video: { index: "03", label: "Video" }');
    expect(cardSource).toContain('screen: { index: "04", label: "Screen" }');
    expect(cardSource).toContain("data-session-data-enable");
    expect(cardSource).toContain("data-session-data-audio");
    expect(cardSource).not.toMatch(/text-(red|green|amber|emerald|yellow|blue|orange|rose|lime)-/);
    expect(cardSource).not.toMatch(/bg-(red|green|amber|emerald|yellow|blue|orange)-/);

    const standby = renderToStaticMarkup(
      createElement(SessionDataCard, {
        audioEnabled: false,
        museEnabled: false,
        videoEnabled: false,
        screenEnabled: false,
      }),
    );
    expect(standby).toContain("data-session-data-card");
    expect(standby).toContain("data-session-data-tabs");
    expect(standby).toContain('data-session-data-standby="audio"');
    expect(standby).toContain('data-session-data-active="audio"');
    expect(standby).toContain('data-session-data-tab="audio"');
    expect(standby).toContain('data-session-data-tab="muse"');
    expect(standby).toContain(">EEG<");
    expect(standby).not.toContain("Muse (EEG)");
    expect(standby).toContain('data-session-data-tab="video"');
    expect(standby).toContain('data-session-data-tab="screen"');
    expect(standby).toContain('data-session-data-enable="audio"');
    expect(standby).toContain(">Enable<");
    expect(standby).not.toContain("data-session-data-audio");

    const live = renderToStaticMarkup(
      createElement(SessionDataCard, {
        audioEnabled: true,
        museEnabled: false,
        videoEnabled: false,
        screenEnabled: false,
        audioStream: null,
      }),
    );
    expect(live).toContain("data-session-data-audio");
    expect(live).toContain(">MIC-01<");
    expect(live).not.toContain('data-session-data-enable="audio"');

    const muse = renderToStaticMarkup(
      createElement(SessionDataCard, {
        defaultTab: "muse",
        audioEnabled: false,
        museEnabled: false,
        videoEnabled: false,
        screenEnabled: false,
        museNote: "No headset on this mode.",
      }),
    );
    expect(muse).toContain('data-session-data-active="muse"');
    expect(muse).toContain('data-session-data-enable="muse"');
    expect(muse).toContain("No headset on this mode.");
  });

  it("counts live signal tiles with audio always included", () => {
    expect(
      ileSidebarSignalCount({
        eegStreaming: false,
        screenCapturing: false,
        webcamEnabled: false,
      }),
    ).toBe(1);
    expect(
      ileSidebarSignalCount({
        eegStreaming: true,
        screenCapturing: true,
        webcamEnabled: false,
      }),
    ).toBe(3);
    expect(
      ileSidebarSignalCount({
        eegStreaming: true,
        screenCapturing: true,
        webcamEnabled: true,
      }),
    ).toBe(4);
  });

  it("caps the Learn elapsed clock so stale starts cannot paint four-digit hours", () => {
    expect(formatLearnElapsedClock(0)).toBe("0:00");
    expect(formatLearnElapsedClock(125_000)).toBe("2:05");
    expect(formatLearnElapsedClock(3_600_000)).toBe("1:00:00");
    expect(formatLearnElapsedClock(-5_000)).toBe("0:00");
    expect(formatLearnElapsedClock(Number.NaN)).toBe("0:00");
    expect(formatLearnElapsedClock(8369 * 3600 * 1000)).toBe("99:59:59");
    expect(formatLearnElapsedClock((LEARN_ELAPSED_CLOCK_MAX_SECONDS + 12) * 1000)).toBe(
      "99:59:59",
    );
  });

  it("formats the work-canvas clock as m:ss", () => {
    expect(formatIleWorkCanvasTimer(125)).toBe("2:05");
    expect(formatIleWorkCanvasTimer(15)).toBe("0:15");
    expect(formatIleWorkCanvasTimer(16)).toBe("0:16");
  });

  it("mounts Unsys Canvas for conversational TAP and verification TAP", () => {
    expect(existsSync(join(ROOT, "components/exercise-tap/ExerciseTapShell.tsx"))).toBe(false);
    expect(existsSync(join(ROOT, "components/session-view/session-work-surface.tsx"))).toBe(false);
    expect(existsSync(join(ROOT, "components/session-view/session-sidebar.tsx"))).toBe(false);

    const tap = readFileSync(join(ROOT, "components/verify-session/verify-session-phases.tsx"), "utf8");
    const client = readFileSync(join(ROOT, "components/VerifySessionClient.tsx"), "utf8");
    const verify = readFileSync(join(ROOT, "components/VerificationFlowRunner.tsx"), "utf8");
    expect(tap).toContain("UnsysCanvasHost");
    expect(tap).toContain("data-unsys-canvas-session");
    expect(tap).not.toContain("data-scout-live-split");
    expect(tap).not.toContain("data-tap-convo-live-split");
    expect(tap).not.toContain("data-exercise-tap-live-split");
    expect(client).toContain("kind={kind}");
    expect(verify).toContain('sidebarMode="verification-tap"');
    expect(tap).not.toContain("SessionActionsPanel");
    expect(tap).not.toContain("policyTab");
    expect(tap).toContain("<SessionTopicChapter");
    expect(tap).toContain("<TapSessionSignals");
    expect(tap).toContain("captureAudio={audioEnforced}");
    expect(tap).toContain("enforcedChannels={enforcedChannels}");
    expect(tap).toContain("onLiveChange={onChannelLive}");
    const signals = readFileSync(join(ROOT, "components/session-view/session-signals.tsx"), "utf8");
    expect(signals).toContain("SessionDataCard");
    expect(signals).toContain("getUserMedia");
    expect(signals).toContain("getDisplayMedia");
    expect(signals).toContain("audio: false");
    expect(signals).toContain("echoCancellation: true");
    expect(signals).toContain("MuseAthenaClient");
    expect(signals).toContain("enforcedChannels");
    expect(signals).not.toContain("<AudioMiniPreview");
    expect(signals).not.toContain("stream={null}");
    const mountEffect = signals.slice(
      signals.indexOf("useEffect(() =>"),
      signals.indexOf("const replace"),
    );
    expect(mountEffect).not.toContain("getUserMedia");
    expect(mountEffect).not.toContain("getDisplayMedia");
    expect(signals).toContain("captureAudio");
    expect(signals).toContain("if (!wantAudio) return;");
    expect(signals).toContain("void openMic()");
    expect(readFileSync(join(ROOT, "components/thought-ui/ThoughtMemoryPanel.tsx"), "utf8")).not.toContain(
      "Search traces",
    );
    expect(tap.match(/<SessionTopicChapter/g)).toHaveLength(1);
    expect(tap).not.toContain("data-ile-chapter-dock-chapters");
    expect(tap).not.toContain(">Chapters<");
    const one = sessionSidebarTopic([
      { id: "a", label: "Ch 1", keyword: "Alpha" },
      { id: "b", label: "Ch 2", keyword: "Beta", focused: true },
      { id: "c", label: "Ch 3", keyword: "Gamma" },
    ]);
    expect(one).toEqual({ id: "b", title: "Beta" });
  });
});
