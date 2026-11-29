import {
  isProtocolSettingsError,
  presentProtocolSettingJson,
  ProtocolSettingsError,
} from "@/lib/organization/protocol-settings";
import {
  createProtocolSetting,
  deleteProtocolSetting,
  getProtocolSetting,
  listProtocolSettings,
  updateProtocolSetting,
} from "@/lib/organization/protocol-settings-store";
import { parseProtocolSettingsWriteBody } from "@/lib/organization/protocol-settings-write";
import {
  ORG_AESTHETICS_BUCKET,
  validateCustomAestheticUpload,
} from "@/lib/organization/custom-aesthetics";
import { createdByApiKeyId, errorResponse } from "@/lib/pow-api/auth";
import type { AuthContext } from "@/lib/pow-api/types";
import {
  interfaceTokenUrl,
  mintInterfaceToken,
} from "@/lib/interface-tokens";
import { createAdminClient } from "@/lib/supabase/admin";
import { EMPTY_SESSION_SIDEBAR_STYLE } from "@/lib/session-sidebar-style";
import type { NextResponse } from "next/server";

export function protocolSettingsErrorResponse(error: unknown): NextResponse {
  if (isProtocolSettingsError(error)) {
    const code =
      error.status === 404
        ? "not_found"
        : error.status === 403
          ? "forbidden"
          : error.status >= 500
            ? "internal_error"
            : "validation_error";
    return errorResponse(error.status, code, error.message);
  }
  return errorResponse(
    500,
    "internal_error",
    error instanceof Error ? error.message : "Protocol settings error",
  );
}

export async function listAgentProtocolSettings(organizationId: string) {
  const listed = await listProtocolSettings(createAdminClient(), organizationId);
  return {
    protocol_settings: listed.settings.map(presentProtocolSettingJson),
  };
}

export async function getAgentProtocolSetting(organizationId: string, id: string) {
  const setting = await getProtocolSetting(createAdminClient(), organizationId, id);
  if (!setting?.id) throw new ProtocolSettingsError(404, "Protocol setting not found");
  return { protocol_setting: presentProtocolSettingJson(setting) };
}

export async function createAgentProtocolSetting(
  organizationId: string,
  body: Record<string, unknown>,
) {
  const parsed = parseProtocolSettingsWriteBody(body, EMPTY_SESSION_SIDEBAR_STYLE);
  const created = await createProtocolSetting(createAdminClient(), organizationId, {
    name: parsed.name,
    style: parsed.style,
    isDefault: parsed.isDefault,
  });
  return { protocol_setting: presentProtocolSettingJson(created) };
}

export async function updateAgentProtocolSetting(
  organizationId: string,
  id: string,
  body: Record<string, unknown>,
) {
  const admin = createAdminClient();
  const current = await getProtocolSetting(admin, organizationId, id);
  if (!current?.id) throw new ProtocolSettingsError(404, "Protocol setting not found");
  const parsed = parseProtocolSettingsWriteBody(body, current.style);
  const updated = await updateProtocolSetting(admin, organizationId, id, {
    name: parsed.name,
    style: parsed.style,
    isDefault: parsed.isDefault,
  });
  return { protocol_setting: presentProtocolSettingJson(updated) };
}

export async function deleteAgentProtocolSetting(organizationId: string, id: string) {
  const result = await deleteProtocolSetting(createAdminClient(), organizationId, id);
  return {
    ok: true as const,
    promoted: result.promoted ? presentProtocolSettingJson(result.promoted) : null,
  };
}

export async function uploadAgentProtocolSettingAsset(input: {
  organizationId: string;
  id: string;
  body: Record<string, unknown>;
}): Promise<{ url: string; protocol_setting_id: string }> {
  const admin = createAdminClient();
  const setting = await getProtocolSetting(admin, input.organizationId, input.id);
  if (!setting?.id) throw new ProtocolSettingsError(404, "Protocol setting not found");
  const data = String(input.body.data ?? input.body.base64 ?? "");
  const mimeType = String(input.body.mime_type ?? input.body.mimeType ?? "");
  const fileName =
    typeof input.body.name === "string"
      ? input.body.name
      : typeof input.body.file_name === "string"
        ? input.body.file_name
        : undefined;
  const validated = validateCustomAestheticUpload(
    { data, mimeType, fileName },
    input.organizationId,
    process.env.NEXT_PUBLIC_SUPABASE_URL,
  );
  if (!validated.ok) {
    throw new ProtocolSettingsError(validated.status, validated.error);
  }
  const storagePath = `${input.organizationId}/protocol-settings/${setting.id}/${validated.image.storagePath.split("/").pop()}`;
  const { error: uploadError } = await admin.storage
    .from(ORG_AESTHETICS_BUCKET)
    .upload(storagePath, validated.image.bytes, {
      contentType: validated.image.contentType,
      upsert: true,
      cacheControl: "3600",
    });
  if (uploadError) {
    throw new ProtocolSettingsError(500, "Failed to upload image");
  }
  const { data: publicData } = admin.storage
    .from(ORG_AESTHETICS_BUCKET)
    .getPublicUrl(storagePath);
  const url = publicData.publicUrl || validated.image.url;
  return { url, protocol_setting_id: setting.id };
}

export async function deleteAgentProtocolSettingAsset(input: {
  organizationId: string;
  id: string;
  url: unknown;
}): Promise<{ ok: true; protocol_setting: ReturnType<typeof presentProtocolSettingJson> }> {
  const admin = createAdminClient();
  const setting = await getProtocolSetting(admin, input.organizationId, input.id);
  if (!setting?.id) throw new ProtocolSettingsError(404, "Protocol setting not found");
  const url = String(input.url || "").trim();
  if (!url) throw new ProtocolSettingsError(400, "url is required");
  const marker = `/${ORG_AESTHETICS_BUCKET}/`;
  const idx = url.indexOf(marker);
  if (idx >= 0) {
    const storagePath = decodeURIComponent(url.slice(idx + marker.length).split("?")[0] || "");
    if (storagePath) {
      await admin.storage.from(ORG_AESTHETICS_BUCKET).remove([storagePath]);
    }
  }
  if (setting.style.backgroundImage === url) {
    const updated = await updateProtocolSetting(admin, input.organizationId, setting.id, {
      style: { ...setting.style, backgroundImage: null },
    });
    return { ok: true, protocol_setting: presentProtocolSettingJson(updated) };
  }
  return { ok: true, protocol_setting: presentProtocolSettingJson(setting) };
}

export async function mintProtocolSettingPreview(input: {
  origin: string;
  auth: AuthContext;
  organizationId: string;
  id: string;
  body: Record<string, unknown>;
}) {
  const setting = await getProtocolSetting(
    createAdminClient(),
    input.organizationId,
    input.id,
  );
  if (!setting?.id) throw new ProtocolSettingsError(404, "Protocol setting not found");
  const minted = await mintInterfaceToken({
    kind: "settings_preview",
    organizationId: input.organizationId,
    protocolSettingId: setting.id,
    createdByApiKeyId: createdByApiKeyId(input.auth),
    expiresInHours: input.body.expires_in_hours ?? input.body.expiresInHours,
  });
  return {
    url: interfaceTokenUrl(input.origin, "settings_preview", minted.token),
    token: minted.token,
    expires_at: minted.record.expiresAt,
    protocol_setting_id: setting.id,
  };
}
