'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { useEffect, useState, type ReactNode } from 'react';
import { ToastProvider } from './Toast';
import { initials } from '@/lib/format';

const MAIN = [
  { href: '/dashboard', label: 'Visão geral', icon: '▦' },
  { href: '/clients', label: 'Clientes', icon: '♙' },
  { href: '/campaigns', label: 'Campanhas', icon: '✦' },
];
const PRODUCTION = [
  { href: '/products', label: 'Produtos', icon: '▧' },
  { href: '/editor', label: 'Editor gráfico', icon: '◩' },
  { href: '/library', label: 'Biblioteca', icon: '▤' },
  { href: '/exports', label: 'Exportações', icon: '⇧' },
];
const TITLES = Object.fromEntries([...MAIN, ...PRODUCTION].map((i) => [i.href, i.label]));

export function AppShell({
  userName,
  userEmail,
  workspaceName,
  children,
}: {
  userName: string;
  userEmail: string;
  workspaceName: string;
  children: ReactNode;
}) {
  const pathname = usePathname();
  const [open, setOpen] = useState(false);

  // Fecha a gaveta ao navegar.
  useEffect(() => setOpen(false), [pathname]);

  const item = (i: { href: string; label: string; icon: string }) => (
    <Link
      key={i.href}
      href={i.href}
      className={pathname === i.href ? 'active' : undefined}
      aria-current={pathname === i.href ? 'page' : undefined}
    >
      <span className="ico" aria-hidden="true">
        {i.icon}
      </span>
      {i.label}
    </Link>
  );

  return (
    <ToastProvider>
      <div className="app">
        <aside className={`sidebar${open ? ' open' : ''}`} id="menu-lateral" aria-label="Menu principal">
          <div className="brand">
            <div className="brand-mark">A</div>
            <div className="brand-name">
              Agency<span>X</span>
            </div>
          </div>
          <div className="workspace">
            <small>Workspace</small>
            <strong>{workspaceName}</strong>
          </div>
          <div className="nav-label">Principal</div>
          <nav className="nav">{MAIN.map(item)}</nav>
          <div className="nav-label">Produção</div>
          <nav className="nav">{PRODUCTION.map(item)}</nav>
          <div className="side-bottom">
            AGENCYX STUDIO <b>· VERSÃO 2.0</b>
            <br />
            Seu centro de criação inteligente.
          </div>
        </aside>
        <div className={`scrim${open ? ' open' : ''}`} onClick={() => setOpen(false)} aria-hidden="true" />
        <main className="main">
          <div className="topbar">
            <div className="topbar-left">
              <button
                type="button"
                className="icon-btn mobile-menu"
                aria-label="Abrir menu"
                aria-expanded={open}
                aria-controls="menu-lateral"
                onClick={() => setOpen((v) => !v)}
              >
                ☰
              </button>
              <div className="crumb">
                AgencyX <span style={{ color: '#555' }}>/</span> <b>{TITLES[pathname] ?? 'Visão geral'}</b>
              </div>
            </div>
            <div className="top-actions">
              <form action="/auth/signout" method="post">
                <button type="submit" className="btn btn-secondary btn-sm">
                  Sair
                </button>
              </form>
              <div className="avatar" title={`${userName} · ${userEmail}`}>
                {initials(userName)}
              </div>
            </div>
          </div>
          {children}
        </main>
      </div>
    </ToastProvider>
  );
}
