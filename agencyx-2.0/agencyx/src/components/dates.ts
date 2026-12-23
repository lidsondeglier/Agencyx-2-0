// Formatação de datas no navegador, com o mesmo fuso configurado no servidor.
export function formatDateClient(iso: string) {
  return new Date(iso).toLocaleDateString('pt-BR', {
    timeZone: process.env.NEXT_PUBLIC_TIMEZONE || 'America/Rio_Branco',
  });
}
