import type { SupabaseClient } from "@supabase/supabase-js";

export type OrganizationBranding = {
  id: string;
  name: string;
  logoUrl: string | null;
};

/** Branding fields that used to paint the canvas. Accepted and ignored. */
export const IGNORED_ACCOUNT_BRANDING_KEYS = [
  "palette",
  "palettes",
  "colors",
  "color",
  "theme",
  "themes",
  "aesthetic",
  "aesthetics",
  "custom_aesthetic_urls",
  "customAestheticUrls",
  "sidebar_style",
  "sidebarStyle",
  "style",
  "preset",
  "background_image",
  "backgroundImage",
  "loading_logo",
  "loadingLogo",
  "loading_screen_logo",
  "loadingScreenLogo",
] as const;

export function presentOrganizationBranding(row: {
  id?: unknown;
  name?: unknown;
  logo_url?: unknown;
  logoUrl?: unknown;
}): OrganizationBranding {
  const logo = String(row.logo_url ?? row.logoUrl ?? "").trim();
  return {
    id: String(row.id || "").trim(),
    name: String(row.name || "").trim(),
    logoUrl: logo || null,
  };
}

export function presentOrganizationBrandingJson(branding: OrganizationBranding) {
  return {
    id: branding.id,
    name: branding.name,
    logo_url: branding.logoUrl,
  };
}

export async function loadOrganizationBranding(
  admin: SupabaseClient,
  organizationId: string,
): Promise<OrganizationBranding | null> {
  const { data, error } = await admin
    .from("organizations")
    .select("id, name, logo_url")
    .eq("id", organizationId)
    .maybeSingle();
  if (error || !data) return null;
  return presentOrganizationBranding(data);
}

export function accountWriteWantsClearLogo(body: Record<string, unknown>): boolean {
  if (body.logo === null) return true;
  if (body.logo_url === null || body.logoUrl === null) return true;
  if (body.logo_url === "" || body.logoUrl === "") return true;
  return false;
}
