import { PageHead } from '@/components/PageHead';

export const metadata = { title: 'Biblioteca — AgencyX' };

export default function Page() {
  return (
    <section>
      <PageHead eyebrow="Assets criativos" title="Biblioteca" description="Organize fontes, fundos, selos, elementos e arquivos da agência." />
      <div className="panel">
        <div className="empty">
          
          <b>Biblioteca criativa em preparação</b>
          O espaço para seus recursos gráficos será adicionado nas próximas versões.
        </div>
      </div>
    </section>
  );
}
