import { createCanvas, Path2D } from "@napi-rs/canvas";
import { mkdirSync, writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { sampleLtiActivityResults } from "@/lib/lti/activity-results-fixture";
import { placeLtiClusterWheel } from "@/lib/lti/activity-results-layout";
import { formatStudioHighDimDistance } from "@/lib/regions/knowledge-region-view";

const THEMES = {
  dark: { bg: "#0b0b0b", fg: "#fafafa", muted: "#a3a3a3", panel: "#111111", mark: "#ffffff", markFg: "#000000" },
  light: { bg: "#f4f4f5", fg: "#18181b", muted: "#52525b", panel: "#ffffff", mark: "#18181b", markFg: "#fafafa" },
} as const;

function formatDistance(value: number | null): string {
  if (value == null || !Number.isFinite(value)) return "—";
  return formatStudioHighDimDistance(value);
}

function paint(themeName: keyof typeof THEMES, outPath: string) {
  const theme = THEMES[themeName];
  const model = sampleLtiActivityResults();
  const layout = placeLtiClusterWheel({ clusters: model.clusters, learners: model.learners });
  const width = 1200;
  const height = 720;
  const canvas = createCanvas(width, height);
  const ctx = canvas.getContext("2d");
  ctx.fillStyle = theme.bg;
  ctx.fillRect(0, 0, width, height);
  ctx.fillStyle = theme.fg;
  ctx.font = "16px sans-serif";
  ctx.fillText("Uncertain Systems", 40, 44);
  ctx.font = "32px serif";
  ctx.fillText("Verify your learning", 40, 88);
  ctx.font = "16px sans-serif";
  ctx.fillStyle = theme.muted;
  ctx.fillText(model.protocolName, 40, 116);

  ctx.save();
  ctx.translate(40, 160);
  ctx.strokeStyle = theme.fg;
  ctx.globalAlpha = 0.45;
  for (const section of layout.sections) {
    const path = new Path2D(section.path);
    ctx.stroke(path);
  }
  ctx.globalAlpha = 1;
  ctx.translate(0, 0);
  for (const section of layout.sections) {
    ctx.fillStyle = theme.fg;
    ctx.font = "12px sans-serif";
    ctx.textAlign = "center";
    ctx.fillText(
      `${section.index + 1}. ${section.label}`,
      layout.cx + Math.cos(section.midAngle) * (layout.radius + 18),
      layout.cy + Math.sin(section.midAngle) * (layout.radius + 18),
    );
  }
  for (const mark of layout.marks) {
    ctx.beginPath();
    ctx.fillStyle = theme.mark;
    ctx.arc(mark.x, mark.y, 10, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = theme.markFg;
    ctx.font = "11px sans-serif";
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.fillText(mark.letter, mark.x, mark.y);
  }
  ctx.restore();

  ctx.textAlign = "left";
  ctx.textBaseline = "alphabetic";
  ctx.fillStyle = theme.fg;
  ctx.font = "14px sans-serif";
  let y = 180;
  ctx.fillText("Mark", 460, y);
  ctx.fillText("Learner", 510, y);
  ctx.fillText("Sessions", 680, y);
  ctx.fillText("Latest", 780, y);
  ctx.fillText("Average", 880, y);
  ctx.fillText("Nearest cluster", 980, y);
  y += 28;
  const letterByIdentity = new Map(layout.marks.map((mark) => [mark.identity, mark.letter]));
  for (const row of model.learners) {
    ctx.fillStyle = theme.fg;
    ctx.fillText(letterByIdentity.get(row.identity) || "—", 460, y);
    ctx.fillText(row.displayName, 510, y);
    ctx.fillText(String(row.sessionCount), 680, y);
    ctx.fillText(formatDistance(row.latestDistance), 780, y);
    ctx.fillText(formatDistance(row.averageDistance), 880, y);
    ctx.fillText(row.nearestClusterName || "—", 980, y);
    y += 28;
  }

  y += 24;
  ctx.fillStyle = theme.muted;
  ctx.fillText("Distance distribution (latest)", 460, y);
  y += 16;
  const maxBar = Math.max(1, ...model.histogram.map((bin) => bin.count));
  for (const bin of model.histogram) {
    ctx.fillStyle = theme.muted;
    ctx.font = "12px sans-serif";
    ctx.fillText(bin.label, 460, y + 10);
    ctx.fillStyle = theme.fg;
    ctx.fillRect(620, y, (bin.count / maxBar) * 280, 12);
    ctx.fillText(String(bin.count), 910, y + 10);
    y += 22;
  }

  mkdirSync(dirname(outPath), { recursive: true });
  writeFileSync(outPath, canvas.toBuffer("image/png"));
}

const destDir = process.env.LTI_RESULTS_FIXTURE_DIR || "/opt/cursor/artifacts";
paint("dark", join(destDir, "lti-activity-results-dark.png"));
paint("light", join(destDir, "lti-activity-results-light.png"));
console.log(`wrote fixtures to ${destDir}`);
