type DbError = { code?: string; message?: string } | null;

/** Traduz erros do banco em mensagens claras (e registra o detalhe técnico no servidor). */
export function friendly(
  error: DbError,
  fallback = 'Não foi possível concluir a ação. Tente novamente.',
  foreignKeyMessage = 'Este item está vinculado a outros dados e não pode ser excluído.',
) {
  if (!error) return fallback;
  console.error('[agencyx] erro de banco:', error.code, error.message);
  if (error.code === '42501') return 'Você não tem permissão para esta ação.';
  if (error.code === '23503') return foreignKeyMessage;
  if (error.code === '23514') return 'Algum campo está fora do limite permitido. Revise os dados.';
  if (error.code === '23505') return 'Este registro já existe.';
  return fallback;
}
