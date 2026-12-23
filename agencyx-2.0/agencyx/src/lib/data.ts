import { cache } from 'react';
import { redirect } from 'next/navigation';
import { createSupabaseServer } from '@/lib/supabase/server';

// Contexto do usuário logado. Em cache por requisição (várias páginas/ações compartilham).
export const getContext = cache(async () => {
  const supabase = await createSupabaseServer();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) redirect('/login');

  const { data: membership } = await supabase
    .from('workspace_members')
    .select('workspace_id, role, workspaces(name)')
    .eq('user_id', user.id)
    .order('created_at', { ascending: true })
    .limit(1)
    .maybeSingle();

  const { data: profile } = await supabase.from('profiles').select('full_name').eq('id', user.id).maybeSingle();

  const ws = membership?.workspaces as { name: string } | { name: string }[] | null | undefined;
  const workspaceName = Array.isArray(ws) ? ws[0]?.name : ws?.name;

  return {
    supabase,
    user,
    workspaceId: (membership?.workspace_id as string | undefined) ?? null,
    workspaceName: workspaceName ?? 'Minha agência',
    role: (membership?.role as 'owner' | 'admin' | 'member' | undefined) ?? null,
    displayName: (profile?.full_name as string | null) || user.email || 'Usuário',
  };
});
