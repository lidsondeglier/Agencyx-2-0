import { ClientsView } from '@/components/ClientsView';
import { getContext } from '@/lib/data';
import type { ClientRow } from '@/lib/types';

export const metadata = { title: 'Clientes — AgencyX' };

export default async function ClientsPage({ searchParams }: { searchParams: Promise<{ new?: string }> }) {
  const { new: openNew } = await searchParams;
  const { supabase } = await getContext();

  const { data, error } = await supabase
    .from('clients')
    .select('id, name, contact, created_at, campaigns(count)')
    .order('created_at', { ascending: false });
  if (error) throw new Error(error.message);

  return <ClientsView clients={(data ?? []) as ClientRow[]} openNew={openNew === '1'} />;
}
