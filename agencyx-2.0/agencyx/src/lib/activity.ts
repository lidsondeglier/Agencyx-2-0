import { getContext } from '@/lib/data';

/** Registra uma linha no histórico de atividade do workspace (falha de log nunca derruba a ação). */
export async function logActivity(message: string) {
  const { supabase, workspaceId } = await getContext();
  if (!workspaceId) return;
  const { error } = await supabase.from('activity_log').insert({ workspace_id: workspaceId, message: message.slice(0, 300) });
  if (error) console.error('[agencyx] falha ao registrar atividade:', error.message);
}
