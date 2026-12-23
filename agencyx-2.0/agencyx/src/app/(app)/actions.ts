'use server';

import { revalidatePath } from 'next/cache';
import { getContext } from '@/lib/data';
import {
  campaignSchema,
  clientSchema,
  idSchema,
  CAMPAIGN_STATUSES,
  type CampaignStatus,
} from '@/lib/validation';
import { legacyPayloadSchema } from '@/lib/legacy';
import { friendly } from '@/lib/db-errors';
import { logActivity } from '@/lib/activity';

export type ActionState = { ok?: boolean; error?: string; info?: string };

function refresh() {
  revalidatePath('/dashboard');
  revalidatePath('/clients');
  revalidatePath('/campaigns');
}

const log = logActivity;

const optionalId = (v: FormDataEntryValue | null) => {
  const s = String(v ?? '').trim();
  if (!s) return null;
  const parsed = idSchema.safeParse(s);
  return parsed.success ? parsed.data : undefined;
};

/* ----------------------------- Clientes ----------------------------- */

export async function saveClientAction(_prev: ActionState, formData: FormData): Promise<ActionState> {
  const id = optionalId(formData.get('id'));
  if (id === undefined) return { error: 'Cadastro inválido.' };

  const parsed = clientSchema.safeParse({ name: formData.get('name'), contact: formData.get('contact') ?? '' });
  if (!parsed.success) return { error: parsed.error.issues[0].message };

  const { supabase, workspaceId } = await getContext();
  if (!workspaceId) return { error: 'Sua conta não está vinculada a um workspace.' };

  if (id) {
    const { data, error } = await supabase.from('clients').update(parsed.data).eq('id', id).select('id');
    if (error || !data?.length) return { error: friendly(error, 'Cliente não encontrado.') };
    await log(`Cliente ${parsed.data.name} atualizado.`);
  } else {
    const { error } = await supabase.from('clients').insert({ ...parsed.data, workspace_id: workspaceId });
    if (error) return { error: friendly(error) };
    await log(`Cliente ${parsed.data.name} cadastrado.`);
  }
  refresh();
  return { ok: true };
}

export async function deleteClientAction(id: string): Promise<ActionState> {
  if (!idSchema.safeParse(id).success) return { error: 'Cadastro inválido.' };
  const { supabase } = await getContext();
  const { data: client } = await supabase.from('clients').select('name').eq('id', id).maybeSingle();
  if (!client) return { error: 'Cliente não encontrado.' };

  const { data, error } = await supabase.from('clients').delete().eq('id', id).select('id');
  if (error || !data?.length) return { error: friendly(error, 'Cliente não encontrado.', 'Este cliente possui campanhas. Exclua ou mova as campanhas antes de excluí-lo.') };
  await log(`Cliente ${client.name} excluído.`);
  refresh();
  return { ok: true };
}

/* ----------------------------- Campanhas ----------------------------- */

export async function saveCampaignAction(_prev: ActionState, formData: FormData): Promise<ActionState> {
  const id = optionalId(formData.get('id'));
  if (id === undefined) return { error: 'Cadastro inválido.' };

  const parsed = campaignSchema.safeParse({
    name: formData.get('name'),
    clientId: formData.get('clientId'),
    note: formData.get('note') ?? '',
    status: formData.get('status') || undefined,
  });
  if (!parsed.success) return { error: parsed.error.issues[0].message };

  const { supabase, workspaceId } = await getContext();
  if (!workspaceId) return { error: 'Sua conta não está vinculada a um workspace.' };

  const { data: client } = await supabase.from('clients').select('name').eq('id', parsed.data.clientId).maybeSingle();
  if (!client) return { error: 'Cliente não encontrado. Selecione um cliente válido.' };

  const row = {
    name: parsed.data.name,
    client_id: parsed.data.clientId,
    note: parsed.data.note,
    status: parsed.data.status,
  };

  if (id) {
    const { data, error } = await supabase.from('campaigns').update(row).eq('id', id).select('id');
    if (error || !data?.length) return { error: friendly(error, 'Campanha não encontrada.') };
    await log(`Campanha ${row.name} atualizada.`);
  } else {
    const { error } = await supabase.from('campaigns').insert({ ...row, workspace_id: workspaceId });
    if (error) return { error: friendly(error) };
    await log(`Campanha ${row.name} criada para ${client.name}.`);
  }
  refresh();
  return { ok: true };
}

export async function setCampaignStatusAction(id: string, status: CampaignStatus): Promise<ActionState> {
  if (!idSchema.safeParse(id).success || !CAMPAIGN_STATUSES.includes(status)) return { error: 'Cadastro inválido.' };
  const { supabase } = await getContext();
  const { data, error } = await supabase.from('campaigns').update({ status }).eq('id', id).select('name');
  if (error || !data?.length) return { error: friendly(error, 'Campanha não encontrada.') };
  const label = { draft: 'Rascunho', in_production: 'Em produção', done: 'Concluída' }[status];
  await log(`Campanha ${data[0].name} marcada como ${label}.`);
  refresh();
  return { ok: true };
}

export async function deleteCampaignAction(id: string): Promise<ActionState> {
  if (!idSchema.safeParse(id).success) return { error: 'Cadastro inválido.' };
  const { supabase } = await getContext();
  const { data, error } = await supabase.from('campaigns').delete().eq('id', id).select('name');
  if (error || !data?.length) return { error: friendly(error, 'Campanha não encontrada.') };
  await log(`Campanha ${data[0].name} excluída.`);
  refresh();
  return { ok: true };
}

/* ------------------ Importação dos dados do protótipo 1.0 ------------------ */

export async function importLegacyAction(payload: unknown): Promise<ActionState> {
  const parsed = legacyPayloadSchema.safeParse(payload);
  if (!parsed.success) return { error: 'Os dados salvos neste navegador estão em um formato inesperado.' };

  const { supabase, workspaceId } = await getContext();
  if (!workspaceId) return { error: 'Sua conta não está vinculada a um workspace.' };

  const { data: existing, error: readError } = await supabase.from('clients').select('id, name');
  if (readError) return { error: friendly(readError) };

  const key = (s: string) => s.trim().toLowerCase();
  const idByName = new Map<string, string>((existing ?? []).map((c) => [key(c.name), c.id as string]));

  // 1) Clientes novos (sem duplicar nomes que já existem)
  const seen = new Set(idByName.keys());
  const newClients = parsed.data.clients
    .filter((c) => {
      const k = key(c.name);
      if (seen.has(k)) return false;
      seen.add(k);
      return true;
    })
    .map((c) => ({
      workspace_id: workspaceId,
      name: c.name,
      contact: c.contact,
      ...(c.createdAt ? { created_at: c.createdAt } : {}),
    }));

  if (newClients.length) {
    const { data: inserted, error } = await supabase.from('clients').insert(newClients).select('id, name');
    if (error) return { error: friendly(error) };
    inserted?.forEach((c) => idByName.set(key(c.name), c.id as string));
  }

  // 2) Campanhas (precisam de um cliente conhecido; cria o cliente se só existir no nome da campanha)
  const missing = [...new Set(parsed.data.campaigns.map((c) => c.clientName).filter((n) => !idByName.has(key(n))))];
  if (missing.length) {
    const { data: inserted, error } = await supabase
      .from('clients')
      .insert(missing.map((name) => ({ workspace_id: workspaceId, name })))
      .select('id, name');
    if (error) return { error: friendly(error) };
    inserted?.forEach((c) => idByName.set(key(c.name), c.id as string));
  }

  const campaigns = parsed.data.campaigns.map((c) => ({
    workspace_id: workspaceId,
    client_id: idByName.get(key(c.clientName)) as string,
    name: c.name,
    note: c.note,
    status: c.status,
    ...(c.createdAt ? { created_at: c.createdAt } : {}),
  }));
  if (campaigns.length) {
    const { error } = await supabase.from('campaigns').insert(campaigns);
    if (error) return { error: friendly(error) };
  }

  const nClients = newClients.length + missing.length;
  await log(`Dados do protótipo importados: ${nClients} cliente(s) e ${campaigns.length} campanha(s).`);
  refresh();
  return { ok: true, info: `${nClients} cliente(s) e ${campaigns.length} campanha(s) importados.` };
}
