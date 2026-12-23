import Link from 'next/link';
import { PageHead } from '@/components/PageHead';
import { LegacyImport } from '@/components/LegacyImport';
import { getContext } from '@/lib/data';
import { campaignClientName, type ActivityRow, type CampaignRow } from '@/lib/types';
import { formatDate, timeAgo } from '@/lib/format';
import { STATUS_CLASS, STATUS_LABEL } from '@/lib/validation';

export const metadata = { title: 'Visão geral — AgencyX' };

export default async function DashboardPage() {
  const { supabase } = await getContext();

  const [campaigns, clients, inProduction, recent, activity] = await Promise.all([
    supabase.from('campaigns').select('id', { count: 'exact', head: true }),
    supabase.from('clients').select('id', { count: 'exact', head: true }),
    supabase.from('campaigns').select('id', { count: 'exact', head: true }).eq('status', 'in_production'),
    supabase
      .from('campaigns')
      .select('id, name, note, status, client_id, created_at, clients(name)')
      .order('created_at', { ascending: false })
      .limit(5),
    supabase.from('activity_log').select('id, message, created_at').order('created_at', { ascending: false }).limit(6),
  ]);

  const failed = [campaigns, clients, inProduction, recent, activity].find((r) => r.error);
  if (failed?.error) throw new Error(failed.error.message);

  const recentRows = (recent.data ?? []) as unknown as CampaignRow[];
  const activityRows = (activity.data ?? []) as ActivityRow[];

  return (
    <section>
      <PageHead
        eyebrow="Central de operações"
        title={
          <>
            Bem-vindo ao AgencyX<span style={{ color: '#a78bfa' }}>.</span>
          </>
        }
        description="Organize seus clientes, campanhas e toda a sua produção criativa."
      >
        <Link className="btn btn-primary" href="/campaigns?new=1">
          ＋ Nova campanha
        </Link>
      </PageHead>

      <LegacyImport />

      <div className="stats">
        <div className="stat">
          <div className="stat-top">
            Campanhas totais <span className="stat-icon">✦</span>
          </div>
          <div className="stat-num">{campaigns.count ?? 0}</div>
          <div className="stat-foot">Campanhas cadastradas</div>
        </div>
        <div className="stat">
          <div className="stat-top">
            Clientes <span className="stat-icon">♙</span>
          </div>
          <div className="stat-num">{clients.count ?? 0}</div>
          <div className="stat-foot">Na sua carteira</div>
        </div>
        <div className="stat">
          <div className="stat-top">
            Em produção <span className="stat-icon">◷</span>
          </div>
          <div className="stat-num">{inProduction.count ?? 0}</div>
          <div className="stat-foot">Campanhas em andamento</div>
        </div>
        <div className="stat">
          <div className="stat-top">
            Artes exportadas <span className="stat-icon">⇧</span>
          </div>
          <div className="stat-num">—</div>
          <div className="stat-foot">Módulo em preparação</div>
        </div>
      </div>

      <div className="content-grid">
        <div className="panel">
          <div className="panel-head">
            <h3>Campanhas recentes</h3>
            <Link href="/campaigns">Ver todas　→</Link>
          </div>
          <div className="campaign-list">
            {recentRows.length ? (
              recentRows.map((c) => (
                <div className="campaign-row" key={c.id}>
                  <div className="campaign-thumb" aria-hidden="true">
                    {c.name.slice(0, 2).toUpperCase()}
                  </div>
                  <div className="campaign-info">
                    <strong>{c.name}</strong>
                    <small>
                      {campaignClientName(c)} · {formatDate(c.created_at)}
                    </small>
                  </div>
                  <span className={`status ${STATUS_CLASS[c.status]}`}>{STATUS_LABEL[c.status]}</span>
                </div>
              ))
            ) : (
              <div className="empty">
                <b>Seu primeiro projeto começa aqui</b>
                Crie uma campanha para ela aparecer neste painel.
              </div>
            )}
          </div>
        </div>
        <div className="panel">
          <div className="panel-head">
            <h3>Atividade recente</h3>
          </div>
          <div className="activity">
            {activityRows.length ? (
              activityRows.map((a) => (
                <div className="activity-item" key={a.id}>
                  <div className="dot" />
                  <div>
                    <p>{a.message}</p>
                    <small>{timeAgo(a.created_at)}</small>
                  </div>
                </div>
              ))
            ) : (
              <div className="activity-item">
                <div className="dot" />
                <div>
                  <p>Seu espaço AgencyX está pronto para começar.</p>
                  <small>Agora mesmo</small>
                </div>
              </div>
            )}
          </div>
        </div>
      </div>

      <div className="quick">
        <Link className="quick-card" href="/clients?new=1">
          <div className="qicon">♙</div>
          <b>Cadastrar cliente</b>
          <small>Adicione uma empresa à sua carteira.</small>
        </Link>
        <Link className="quick-card" href="/campaigns?new=1">
          <div className="qicon">✦</div>
          <b>Criar campanha</b>
          <small>Comece uma nova identidade promocional.</small>
        </Link>
        <Link className="quick-card" href="/products">
          <div className="qicon">▧</div>
          <b>Central de produtos</b>
          <small>Prepare os produtos e preços da campanha.</small>
        </Link>
      </div>
    </section>
  );
}
