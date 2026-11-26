import { getApiKeys, incrementApiKeyUsage } from "@/lib/supabase/services";
import { decryptApiKey } from "@/lib/encryption";

/**
 * Loads the user's own BYO provider keys (if any), decrypted server-side
 * only, grouped by provider. Never logged -- returned only for a single
 * request's outbound call to the Python ensemble over the internal-secret
 * channel, never persisted or echoed back to the client.
 *
 * Shared by /api/query and /api/check so the two can never disagree about
 * which keys a request runs on. `fetchedRows` lets a caller that already read
 * the rows (to decide the key policy) avoid a second query.
 */
export async function loadUserProviderKeys(
  userId: string,
  fetchedRows?: Awaited<ReturnType<typeof getApiKeys>>,
): Promise<Record<string, string[]> | null> {
  const rows = fetchedRows ?? (await getApiKeys(userId));
  if (!rows.length) return null;

  const grouped: Record<string, string[]> = {};
  const usedRowIds: string[] = [];
  for (const row of rows) {
    try {
      const plaintext = await decryptApiKey(row.encrypted_key);
      grouped[row.provider] = [...(grouped[row.provider] || []), plaintext];
      usedRowIds.push(row.id);
    } catch {
      // Skip a key that fails to decrypt (e.g. rotated ENCRYPTION_KEY)
      // rather than failing the whole query.
    }
  }
  if (!Object.keys(grouped).length) return null;

  // Best-effort usage tracking -- a key that's included in this request's
  // provider stack counts as "used" even if the ensemble ends up not
  // drawing a candidate from it; never block the actual query on this.
  Promise.all(usedRowIds.map((id) => incrementApiKeyUsage(id))).catch(() => {});

  return grouped;
}
