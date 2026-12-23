// Converte os dados do protótipo AgencyX 1.0 (localStorage) para o formato do banco.
import { z } from 'zod';
import type { CampaignStatus } from '@/lib/validation';

export const LEGACY_KEYS = {
  clients: 'agencyx_clients',
  campaigns: 'agencyx_campaigns',
  imported: 'agencyx_imported_v2',
} as const;

export const MAX_LEGACY_ITEMS = 500;

export const legacyPayloadSchema = z.object({
  clients: z
    .array(
      z.object({
        name: z.string().trim().min(1).max(160),
        contact: z.string().trim().max(240).nullable(),
        createdAt: z.string().datetime().nullable(),
      }),
    )
    .max(MAX_LEGACY_ITEMS),
  campaigns: z
    .array(
      z.object({
        name: z.string().trim().min(1).max(160),
        clientName: z.string().trim().min(1).max(160),
        note: z.string().trim().max(500).nullable(),
        status: z.enum(['draft', 'in_production', 'done']),
        createdAt: z.string().datetime().nullable(),
      }),
    )
    .max(MAX_LEGACY_ITEMS),
});

export type LegacyPayload = z.infer<typeof legacyPayloadSchema>;

export function mapLegacyStatus(value: unknown): CampaignStatus {
  const s = String(value ?? '').trim().toLowerCase();
  if (s.startsWith('em produ')) return 'in_production';
  if (s.startsWith('conclu')) return 'done';
  return 'draft';
}

/** "18/12/2026" → ISO (meio-dia UTC, para não virar o dia por causa do fuso). */
export function parseLegacyDate(value: unknown): string | null {
  const m = /^(\d{1,2})\/(\d{1,2})\/(\d{4})$/.exec(String(value ?? '').trim());
  if (!m) return null;
  const d = Number(m[1]);
  const mo = Number(m[2]);
  const y = Number(m[3]);
  const date = new Date(Date.UTC(y, mo - 1, d, 12, 0, 0));
  if (date.getUTCFullYear() !== y || date.getUTCMonth() !== mo - 1 || date.getUTCDate() !== d) return null;
  if (date.getTime() > Date.now()) return null;
  return date.toISOString();
}

function safeParse(json: string | null): unknown[] {
  if (!json) return [];
  try {
    const v = JSON.parse(json);
    return Array.isArray(v) ? v : [];
  } catch {
    return [];
  }
}

const str = (v: unknown, max: number) => {
  const s = typeof v === 'string' ? v.trim() : '';
  return s.slice(0, max);
};

export function parseLegacy(clientsJson: string | null, campaignsJson: string | null): LegacyPayload {
  const clients = safeParse(clientsJson)
    .map((c: any) => ({
      name: str(c?.name, 160),
      contact: str(c?.contact, 240) || null,
      createdAt: parseLegacyDate(c?.date),
    }))
    .filter((c) => c.name)
    .slice(0, MAX_LEGACY_ITEMS);

  const campaigns = safeParse(campaignsJson)
    .map((c: any) => ({
      name: str(c?.name, 160),
      clientName: str(c?.client, 160),
      note: str(c?.note, 500) || null,
      status: mapLegacyStatus(c?.status),
      createdAt: parseLegacyDate(c?.date),
    }))
    .filter((c) => c.name && c.clientName)
    .slice(0, MAX_LEGACY_ITEMS);

  return { clients, campaigns };
}
