import { CampaignsView } from '@/components/CampaignsView';
import { getContext } from '@/lib/data';
import type { CampaignRow } from '@/lib/types';

export const metadata = { title: 'Campanhas — AgencyX' };

export default async function CampaignsPage({ searchParams }: { searchParams: Promise<{ new?: string }> }) {
  const { new: openNew } = await searchParams;
  const { supabase } = await getContext();

  const [campaigns, clients] = await Promise.all([
    supabase
      .from('campaigns')
      .select('id, name, note, status, client_id, created_at, clients(name)')
      .order('created_at', { ascending: false }),
    supabase.from('clients').select('id, name').order('name'),
  ]);
  if (campaigns.error) throw new Error(campaigns.error.message);
  if (clients.error) throw new Error(clients.error.message);

  return (
    <CampaignsView
      campaigns={(campaigns.data ?? []) as unknown as CampaignRow[]}
      clients={(clients.data ?? []) as { id: string; name: string }[]}
      openNew={openNew === '1'}
    />
  );
}
