import { PageHead } from '@/components/PageHead';

export const metadata = { title: 'Editor gráfico — AgencyX' };

export default function Page() {
  return (
    <section>
      <PageHead eyebrow="Estúdio de criação" title="Editor gráfico" description="Área de edição profissional das peças da sua campanha." />
      <div className="panel">
        <div className="empty">
          <div className="glyph">◩</div>
          <b>Motor gráfico será desenvolvido em uma etapa própria</b>
          O editor será construído com camadas, textos, imagens, máscaras e efeitos editáveis — não apenas imagens achatadas.
        </div>
      </div>
    </section>
  );
}
