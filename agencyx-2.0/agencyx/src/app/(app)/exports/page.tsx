import { PageHead } from '@/components/PageHead';

export const metadata = { title: 'Exportações — AgencyX' };

export default function Page() {
  return (
    <section>
      <PageHead eyebrow="Entregas" title="Exportações" description="Histórico e arquivos finais das campanhas." />
      <div className="panel">
        <div className="empty">
          
          <b>Nenhuma exportação ainda</b>
          O módulo será conectado ao sistema de geração de artes em lote.
        </div>
      </div>
    </section>
  );
}
