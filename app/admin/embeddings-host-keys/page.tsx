import { notFound } from "next/navigation";
import { EmbeddingsHostKeysAdmin } from "@/components/admin/embeddings-host-keys-admin";
import { requirePlatformAdmin } from "@/lib/admin/require-platform-admin";
import { listEmbeddingsHostKeyPublic } from "@/lib/embeddings/org-host-key";

export const runtime = "nodejs";

export default async function EmbeddingsHostKeysAdminPage() {
  const auth = await requirePlatformAdmin();
  if (!auth.ok) {
    if (auth.response.status === 401) notFound();
    notFound();
  }
  const organizations = await listEmbeddingsHostKeyPublic();
  return <EmbeddingsHostKeysAdmin organizations={organizations} />;
}
