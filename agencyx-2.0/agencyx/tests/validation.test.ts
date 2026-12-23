import { describe, expect, it } from 'vitest';
import { campaignSchema, clientSchema, emailSchema, passwordSchema, safeNext } from '@/lib/validation';

describe('clientSchema', () => {
  it('aceita nome e contato, aparando espaços', () => {
    const r = clientSchema.parse({ name: '  Farma Junior  ', contact: ' 68 99999-0000 ' });
    expect(r).toEqual({ name: 'Farma Junior', contact: '68 99999-0000' });
  });
  it('contato vazio vira null', () => {
    expect(clientSchema.parse({ name: 'X', contact: '   ' }).contact).toBeNull();
  });
  it('rejeita nome vazio ou só espaços', () => {
    expect(clientSchema.safeParse({ name: '   ', contact: '' }).success).toBe(false);
  });
  it('rejeita nome acima de 160 caracteres', () => {
    expect(clientSchema.safeParse({ name: 'a'.repeat(161) }).success).toBe(false);
  });
});

describe('campaignSchema', () => {
  const clientId = '3f2b8c1e-6a44-4c58-9d2e-0b6f4f3a1c11';
  it('aceita campanha válida com status padrão rascunho', () => {
    const r = campaignSchema.parse({ name: 'SHOW DE OFERTAS', clientId, note: '' });
    expect(r.status).toBe('draft');
    expect(r.note).toBeNull();
  });
  it('exige cliente em formato de ID', () => {
    expect(campaignSchema.safeParse({ name: 'X', clientId: 'Farma Junior' }).success).toBe(false);
  });
  it('rejeita status inexistente', () => {
    expect(campaignSchema.safeParse({ name: 'X', clientId, status: 'Em produção' }).success).toBe(false);
  });
  it('limita a observação a 500 caracteres', () => {
    expect(campaignSchema.safeParse({ name: 'X', clientId, note: 'a'.repeat(501) }).success).toBe(false);
  });
});

describe('passwordSchema / emailSchema', () => {
  it('exige 8+ caracteres e confirmação igual', () => {
    expect(passwordSchema.safeParse({ password: '1234567', confirm: '1234567' }).success).toBe(false);
    expect(passwordSchema.safeParse({ password: '12345678', confirm: '12345679' }).success).toBe(false);
    expect(passwordSchema.safeParse({ password: '12345678', confirm: '12345678' }).success).toBe(true);
  });
  it('normaliza e valida e-mail', () => {
    expect(emailSchema.parse('  Voce@Agencia.COM ')).toBe('voce@agencia.com');
    expect(emailSchema.safeParse('sem-arroba').success).toBe(false);
  });
});

describe('safeNext (anti open-redirect)', () => {
  it('aceita caminhos internos', () => {
    expect(safeNext('/clients?new=1')).toBe('/clients?new=1');
  });
  it.each(['https://evil.com', '//evil.com', '/\\evil.com', 'javascript:alert(1)', '', null, undefined])(
    'bloqueia %s',
    (v) => expect(safeNext(v as string | null | undefined)).toBe('/dashboard'),
  );
});
