export const SIGNED_LAUNCH_PURPOSE = "signed-launch" as const;
export const SIGNED_LAUNCH_PATH = "/launch";

export const SIGNED_LAUNCH_ROLES = ["author", "user", "reviewer"] as const;
export type SignedLaunchRole = (typeof SIGNED_LAUNCH_ROLES)[number];
/** Older cookies stored the user role as candidate. */
export type SignedLaunchSessionRole = SignedLaunchRole | "candidate";

export const SIGNED_LAUNCH_DEFAULT_TTL_MS = 15 * 60 * 1000;
export const SIGNED_LAUNCH_MAX_TTL_MS = 60 * 60 * 1000;
export const SIGNED_LAUNCH_MIN_TTL_MS = 60 * 1000;

export const SIGNED_LAUNCH_PLATFORM_ID = "signed";
export const SIGNED_LAUNCH_DEPLOYMENT_ID = "signed";

export type SignedLaunchClaims = {
  purpose: typeof SIGNED_LAUNCH_PURPOSE;
  jti: string;
  organizationId: string;
  role: SignedLaunchRole;
  externalUserId: string;
  displayName: string;
  externalContextId: string;
  activityId: string | null;
  returnUrl: string | null;
  returnLabel: string | null;
  webhookUrl: string | null;
  exp: number;
};

export type SignedLaunchSessionExtras = {
  role: SignedLaunchSessionRole;
  externalUserId: string;
  externalContextId: string;
  returnUrl: string | null;
  returnLabel?: string | null;
  webhookUrl: string | null;
  webhookSecret: string;
  activityId: string | null;
};
