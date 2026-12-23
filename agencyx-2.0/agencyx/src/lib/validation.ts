import { z } from 'zod';
import { parseBRL } from '@/lib/products';

const text = (max: number) => z.string().trim().max(max);

export const clientSchema = z.object({
  name: text(160).min(1, 'Informe o nome da empresa.'),
  contact: text(240).optional().transform((v) => v || null),
});

export const CAMPAIGN_STATUSES = ['draft', 'in_production', 'done'] as const;
export type CampaignStatus = (typeof CAMPAIGN_STATUSES)[number];

export const campaignSchema = z.object({
  name: text(160).min(1, 'Informe o nome da campanha.'),
  clientId: z.string().uuid('Selecione um cliente.'),
  note: text(500).optional().transform((v) => v || null),
  status: z.enum(CAMPAIGN_STATUSES).default('draft'),
});

export const passwordSchema = z
  .object({
    password: z.string().min(8, 'A senha precisa ter pelo menos 8 caracteres.').max(72, 'Senha longa demais.'),
    confirm: z.string(),
  })
  .refine((v) => v.password === v.confirm, { message: 'As senhas não coincidem.', path: ['confirm'] });

export const emailSchema = z.string().trim().toLowerCase().email('Informe um e-mail válido.');

export const idSchema = z.string().uuid();

export const STATUS_LABEL: Record<CampaignStatus, string> = {
  draft: 'Rascunho',
  in_production: 'Em produção',
  done: 'Concluída',
};

export const STATUS_CLASS: Record<CampaignStatus, string> = {
  draft: 'draft',
  in_production: 'progress',
  done: 'done',
};

/** Aceita apenas caminhos internos ("/dashboard"), nunca URLs externas (evita open redirect). */
export function safeNext(next: string | null | undefined, fallback = '/dashboard') {
  if (!next || !next.startsWith('/') || next.startsWith('//') || next.includes('\\')) return fallback;
  return next;
}

const money = z
  .string()
  .trim()
  .optional()
  .transform((v, ctx) => {
    if (!v) return null;
    const n = parseBRL(v);
    if (n === null) {
      ctx.addIssue({ code: 'custom', message: 'Preço inválido. Use o formato 29,90.' });
      return z.NEVER;
    }
    return n;
  });

export const productSchema = z
  .object({
    name: text(200).min(1, 'Informe o nome do produto.'),
    price: money,
    oldPrice: money,
    unit: text(12).optional().transform((v) => v?.toLowerCase().replace(/^\//, '') || null),
    campaignId: z
      .string()
      .trim()
      .optional()
      .transform((v) => v || null)
      .pipe(z.string().uuid('Campanha inválida.').nullable()),
  })
  .refine((v) => v.oldPrice === null || v.price === null || v.oldPrice > v.price, {
    message: 'O preço "de" precisa ser maior que o preço "por".',
    path: ['oldPrice'],
  });

export const ASSET_MIME_TYPES = ['image/png', 'image/jpeg', 'image/webp'] as const;
export const ASSET_EXT: Record<(typeof ASSET_MIME_TYPES)[number], string> = {
  'image/png': 'png',
  'image/jpeg': 'jpg',
  'image/webp': 'webp',
};
export const MAX_ASSET_BYTES = 10 * 1024 * 1024;
