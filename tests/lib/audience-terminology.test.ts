import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";
import { ActivityEditor } from "@/components/activity-editor/activity-editor";
import { AudienceProvider } from "@/components/audience/audience-provider";
import { LtiActivityResultsView } from "@/components/lti/lti-activity-results";
import { VerificationFlowRunner } from "@/components/VerificationFlowRunner";
import { audienceFromSession } from "@/lib/audience/session";
import {
  parseProductAudience,
  teacherTabLabel,
  termsFor,
} from "@/lib/audience/terminology";
import { sampleLtiActivityResults } from "@/lib/lti/activity-results-fixture";
import { ltiAgsComment } from "@/lib/lti/unsys-score";
import type { LtiLaunchSession } from "@/lib/lti/session";
import { parseSignedLaunchRole } from "@/lib/signed-launch/token";

const BANNED = /\b(scoring|profiling|landed|anonymous|proctor|cheat)\b/i;

function signedSession(): LtiLaunchSession {
  return {
    launchId: "jti-1",
    platformId: "signed",
    organizationId: "org-1",
    issuer: "https://signed.uncertain.systems/org-1",
    clientId: "org-1",
    sub: "u-1",
    identity: "lti:https://signed.uncertain.systems/org-1:u-1",
    displayName: "Jordan",
    email: "",
    instructor: false,
    contextId: "job-1",
    deploymentId: "signed",
    resourceLinkId: "act-1",
    signedLaunch: {
      role: "user",
      externalUserId: "u-1",
      externalContextId: "job-1",
      returnUrl: "https://app.example/return",
      webhookUrl: null,
      webhookSecret: "whsec_test",
      activityId: "act-1",
    },
  };
}

describe("audience terminology", () => {
  it("treats signed launch sessions as the signed audience and defaults to lti", () => {
    expect(parseProductAudience("signed")).toBe("signed");
    expect(parseProductAudience("lti")).toBe("lti");
    expect(parseProductAudience(null)).toBe("lti");
    expect(audienceFromSession(null)).toBe("lti");
    expect(audienceFromSession(signedSession())).toBe("signed");
    expect(audienceFromSession({ ...signedSession(), signedLaunch: undefined })).toBe("lti");
  });

  it("keeps LTI university wording and uses author/user wording for signed launches", () => {
    const lti = termsFor("lti");
    const signed = termsFor("signed");
    expect(lti.whatUsersSolve).toBe("What students solve");
    expect(lti.overviewTitle).toBe("Class overview");
    expect(lti.giveStartingPoint).toBe("Optional reference solve");
    expect(lti.addActivity).toBe("Add to course");
    expect(lti.canvasNeedCodeTitle).toBe("Open this from your course link");
    expect(signed.whatUsersSolve).toBe("What users solve");
    expect(signed.overviewTitle).toBe("Group overview");
    expect(signed.giveStartingPoint).toBe("Optional reference solve");
    expect(signed.addActivity).toBe("Add activity");
    expect(signed.author).toBe("author");
    expect(signed.user).toBe("user");
    expect(signed.reviewer).toBe("reviewer");
    expect(signed.canvasNeedCodeBody).not.toMatch(/university/i);
    expect(teacherTabLabel("lti", "learners")).toBe("Learners");
    expect(teacherTabLabel("signed", "learners")).toBe("Users");
    expect(teacherTabLabel("signed", "drift")).toBe("Group drift");
    expect(teacherTabLabel("signed", "approaches")).toBe("Skills");
    expect(signed.howWorkDevelopsHint).toMatch(/Skills/);
    expect(signed.individualPathsHint).toMatch(/Skills/);
    expect(`${signed.classMapBody} ${signed.classMapEmpty}`).not.toMatch(/\bland/i);
    expect(JSON.stringify(signed)).not.toMatch(BANNED);
    expect(JSON.stringify(signed)).not.toMatch(/openlesson/i);
    expect(JSON.stringify(signed)).not.toMatch(/full privacy/i);
    expect(JSON.stringify(signed)).not.toContain("\u2014");
    expect(JSON.stringify(lti)).not.toContain("\u2014");
    expect(JSON.stringify(lti)).not.toMatch(/skills embeddings model/i);
    expect(JSON.stringify(lti)).toContain("Reference (distance to the reference embeddings and Uncertainty reduction)");
    expect(JSON.stringify(signed)).not.toMatch(/individual users/i);
    expect(JSON.stringify(lti)).not.toMatch(/individual students/i);
  });

  it("stores user on the wire and accepts candidate as an alias", () => {
    expect(parseSignedLaunchRole("user")).toBe("user");
    expect(parseSignedLaunchRole("USER")).toBe("user");
    expect(parseSignedLaunchRole("candidate")).toBe("user");
    expect(parseSignedLaunchRole("author")).toBe("author");
  });

  it("uses typical-path feedback on signed launches and class-path text for LTI", () => {
    const scores = { latest: 0, average: 0, observationCount: 1, scoredCount: 1 };
    expect(ltiAgsComment(scores)).toContain("the class's typical path");
    expect(ltiAgsComment(scores, "signed")).toContain("On track. This work sits on the typical path.");
    expect(ltiAgsComment(scores, "signed")).not.toMatch(/\bclass\b/i);
    expect(ltiAgsComment({ latest: 80, average: 70, observationCount: 2, scoredCount: 2 }, "signed")).toContain(
      "Well off the typical path",
    );
  });

  it("renders the editor, canvas, and overview with signed copy without forking the screens", () => {
    const editor = renderToStaticMarkup(
      createElement(AudienceProvider, { audience: "signed" }, createElement(ActivityEditor)),
    );
    expect(editor).toContain("What users solve");
    expect(editor).toContain("Instructions for users");
    expect(editor).toContain("Optional reference solve");
    expect(editor).toContain("Add activity");
    expect(editor).not.toContain("What students solve");
    expect(editor).not.toContain("Add to course");
    expect(editor).not.toContain("Give your class a starting point");

    const ltiEditor = renderToStaticMarkup(createElement(ActivityEditor));
    expect(ltiEditor).toContain("What students solve");
    expect(ltiEditor).toContain("Add to course");

    const canvas = renderToStaticMarkup(
      createElement(VerificationFlowRunner, {
        token: "tok",
        lti: true,
        audience: "signed",
      }),
    );
    expect(canvas).toContain("data-audience=\"signed\"");

    const overview = renderToStaticMarkup(
      createElement(
        AudienceProvider,
        { audience: "signed" },
        createElement(LtiActivityResultsView, { model: sampleLtiActivityResults() }),
      ),
    );
    expect(overview).toContain("Three readings");
    expect(overview).toContain("Preview as a user");
    expect(overview).not.toContain("Class overview");
    expect(overview).not.toMatch(/reference solutions/i);
  });
});
