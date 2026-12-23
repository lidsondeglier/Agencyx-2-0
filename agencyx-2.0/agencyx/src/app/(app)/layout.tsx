import type { ReactNode } from 'react';
import { AppShell } from '@/components/AppShell';
import { getContext } from '@/lib/data';

export default async function AppLayout({ children }: { children: ReactNode }) {
  const ctx = await getContext();

  if (!ctx.workspaceId) {
    return (
      <div className="state-page" role="alert">
        <div>
          <h1>Conta sem workspace</h1>
          <p>Sua conta ainda não foi vinculada a um workspace do AgencyX. Fale com o administrador.</p>
          <form action="/auth/signout" method="post">
            <button className="btn btn-secondary" type="submit">
              Sair
            </button>
          </form>
        </div>
      </div>
    );
  }

  return (
    <AppShell userName={ctx.displayName} userEmail={ctx.user.email ?? ''} workspaceName={ctx.workspaceName}>
      {children}
    </AppShell>
  );
}
