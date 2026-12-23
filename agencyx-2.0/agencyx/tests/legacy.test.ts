import { describe, expect, it } from 'vitest';
import { legacyPayloadSchema, mapLegacyStatus, parseLegacy, parseLegacyDate } from '@/lib/legacy';
import { initials, timeAgo } from '@/lib/format';

describe('importação do protótipo 1.0', () => {
  it('converte status em português para o banco', () => {
    expect(mapLegacyStatus('Rascunho')).toBe('draft');
    expect(mapLegacyStatus('Em produção')).toBe('in_production');
    expect(mapLegacyStatus('Concluída')).toBe('done');
    expect(mapLegacyStatus('qualquer coisa')).toBe('draft');
  });

  it('converte datas dd/mm/aaaa e rejeita inválidas ou futuras', () => {
    expect(parseLegacyDate('05/11/2026')).toBe('2026-11-05T12:00:00.000Z');
    expect(parseLegacyDate('31/02/2026')).toBeNull();
    expect(parseLegacyDate('lixo')).toBeNull();
    expect(parseLegacyDate('01/01/2999')).toBeNull();
  });

  it('lê o formato real do localStorage do protótipo', () => {
    const clients = JSON.stringify([
      { id: 1, name: ' Farma Junior Popular ', contact: '68 99999-0000', date: '05/11/2026' },
      { id: 2, name: 'Empório da Carne', contact: '', date: '06/11/2026' },
    ]);
    const campaigns = JSON.stringify([
      { id: 3, name: 'SHOW DE OFERTAS', client: 'Farma Junior Popular', status: 'Em produção', note: 'aniversário', date: '07/11/2026' },
    ]);
    const parsed = parseLegacy(clients, campaigns);
    expect(parsed.clients).toHaveLength(2);
    expect(parsed.clients[0]).toMatchObject({ name: 'Farma Junior Popular', contact: '68 99999-0000' });
    expect(parsed.clients[1].contact).toBeNull();
    expect(parsed.campaigns[0]).toMatchObject({ clientName: 'Farma Junior Popular', status: 'in_production' });
    expect(legacyPayloadSchema.safeParse(parsed).success).toBe(true);
  });

  it('ignora JSON quebrado, itens sem nome e tipos errados', () => {
    expect(parseLegacy('{quebrado', 'null')).toEqual({ clients: [], campaigns: [] });
    const p = parseLegacy(JSON.stringify([{ name: '' }, { name: 5 }, null, 'x']), JSON.stringify([{ name: 'A' }]));
    expect(p.clients).toHaveLength(0);
    expect(p.campaigns).toHaveLength(0); // campanha sem cliente não é importável
  });

  it('limita a 500 itens por tipo', () => {
    const many = JSON.stringify(Array.from({ length: 700 }, (_, i) => ({ name: `C${i}` })));
    expect(parseLegacy(many, null).clients).toHaveLength(500);
  });
});

describe('formatação', () => {
  const now = new Date('2026-12-18T12:00:00Z');
  it('timeAgo', () => {
    expect(timeAgo('2026-12-18T11:59:50Z', now)).toBe('Agora mesmo');
    expect(timeAgo('2026-12-18T11:30:00Z', now)).toBe('Há 30 min');
    expect(timeAgo('2026-12-18T09:00:00Z', now)).toBe('Há 3 h');
    expect(timeAgo('2026-12-17T09:00:00Z', now)).toBe('Ontem');
    expect(timeAgo('2026-12-15T09:00:00Z', now)).toBe('Há 3 dias');
  });
  it('initials', () => {
    expect(initials('Lidson Deglier')).toBe('LD');
    expect(initials('agencia@x.com')).toBe('AG');
    expect(initials('')).toBe('AX');
  });
});
