// Tipos e helpers puros: podem ser usados no servidor e no navegador.
export type ClientRow = {
  id: string;
  name: string;
  contact: string | null;
  created_at: string;
  campaigns?: { count: number }[];
};

export type CampaignRow = {
  id: string;
  name: string;
  note: string | null;
  status: 'draft' | 'in_production' | 'done';
  client_id: string;
  created_at: string;
  clients?: { name: string } | { name: string }[] | null;
};

export type ActivityRow = { id: string; message: string; created_at: string };

export const campaignClientName = (c: CampaignRow) =>
  Array.isArray(c.clients) ? (c.clients[0]?.name ?? '—') : (c.clients?.name ?? '—');

export type AssetRow = {
  id: string;
  storage_path: string;
  file_name: string;
  created_at: string;
  url?: string | null;
};

export type ProductRow = {
  id: string;
  name: string;
  price: number | null;
  old_price: number | null;
  unit: string | null;
  campaign_id: string | null;
  created_at: string;
  campaigns?: { name: string } | { name: string }[] | null;
  assets: AssetRow[];
};

export const productCampaignName = (p: ProductRow) =>
  Array.isArray(p.campaigns) ? (p.campaigns[0]?.name ?? null) : (p.campaigns?.name ?? null);
