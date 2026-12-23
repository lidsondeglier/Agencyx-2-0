import { describe, expect, it } from 'vitest';
import { formatBRL, normalizeUnit, parseBRL, parsePriceList } from '@/lib/products';
import { productSchema } from '@/lib/validation';

describe('parseBRL', () => {
  it.each([
    ['29,90', 29.9],
    ['R$ 29,90', 29.9],
    ['R$29,90', 29.9],
    ['1.299,90', 1299.9],
    ['29.90', 29.9],
    ['1.299', 1299],
    ['5', 5],
    ['0,5', 0.5],
    [' 7,5 ', 7.5],
    [12.5, 12.5],
  ])('aceita %s', (input, expected) => expect(parseBRL(input as string | number)).toBe(expected));

  it.each(['', 'abc', '12,345', '1,2,3', '-5', '99999999,00', 'R$', '12a'])('rejeita "%s"', (input) =>
    expect(parseBRL(input)).toBeNull(),
  );
  it('trata null/undefined', () => {
    expect(parseBRL(null)).toBeNull();
    expect(parseBRL(undefined)).toBeNull();
  });
});

describe('formatBRL / normalizeUnit', () => {
  it('formata em reais', () => {
    expect(formatBRL(1299.9).replace(/\s/g, ' ')).toBe('R$ 1.299,90');
    expect(formatBRL(null)).toBe('—');
  });
  it('normaliza unidades', () => {
    expect(normalizeUnit(' KG ')).toBe('kg');
    expect(normalizeUnit('/kg')).toBe('kg');
    expect(normalizeUnit('und')).toBe('un');
    expect(normalizeUnit('')).toBeNull();
  });
});

describe('parsePriceList', () => {
  it('lê colunas separadas por ; com unidade', () => {
    const [r] = parsePriceList('Picanha;59,90;kg');
    expect(r).toMatchObject({ name: 'Picanha', price: 59.9, unit: 'kg', error: undefined });
  });
  it('lê tabulação (colar do Excel) e ignora o cabeçalho', () => {
    const rows = parsePriceList('Produto\tPreço\nLinguiça Toscana\t18,50\nCarvão 3kg\t12,00');
    expect(rows).toHaveLength(2);
    expect(rows[0]).toMatchObject({ name: 'Linguiça Toscana', price: 18.5 });
    expect(rows[1]).toMatchObject({ name: 'Carvão 3kg', price: 12 });
  });
  it('lê "nome - R$ preço"', () => {
    const [r] = parsePriceList('Cerveja Lata 350ml - R$ 3,49');
    expect(r).toMatchObject({ name: 'Cerveja Lata 350ml', price: 3.49 });
  });
  it('lê preço no fim sem separador, mesmo com números no nome', () => {
    const [r] = parsePriceList('Arroz 5kg 24,90');
    expect(r).toMatchObject({ name: 'Arroz 5kg', price: 24.9 });
  });
  it('lê preço com unidade colada: 59,90/kg', () => {
    expect(parsePriceList('Picanha 59,90/kg')[0]).toMatchObject({ name: 'Picanha', price: 59.9, unit: 'kg' });
    expect(parsePriceList('Picanha;59,90/kg')[0]).toMatchObject({ name: 'Picanha', price: 59.9, unit: 'kg' });
  });
  it('lê milhar: Geladeira - R$ 2.499,00', () => {
    expect(parsePriceList('Geladeira - R$ 2.499,00')[0]).toMatchObject({ name: 'Geladeira', price: 2499 });
  });
  it('marca erro em linhas sem preço ou sem nome, sem perder as boas', () => {
    const rows = parsePriceList('Picanha;59,90\nSó um nome\n;12,00\nOutro;abc');
    expect(rows.map((r) => !!r.error)).toEqual([false, true, true, true]);
    expect(rows[1].error).toMatch(/Preço/);
    expect(rows[2].error).toMatch(/nome/i);
  });
  it('ignora linhas vazias, comentários e BOM; guarda o número da linha', () => {
    const rows = parsePriceList('\uFEFF# lista de natal\n\nPanetone;29,90\n');
    expect(rows).toEqual([{ line: 3, name: 'Panetone', price: 29.9, unit: null, error: undefined }]);
  });
});

describe('productSchema', () => {
  const base = { name: ' Picanha ', price: '59,90', oldPrice: '69,90', unit: ' KG ', campaignId: '' };
  it('converte campos do formulário', () => {
    expect(productSchema.parse(base)).toEqual({ name: 'Picanha', price: 59.9, oldPrice: 69.9, unit: 'kg', campaignId: null });
  });
  it('preços e unidade são opcionais', () => {
    expect(productSchema.parse({ name: 'X' })).toEqual({ name: 'X', price: null, oldPrice: null, unit: null, campaignId: null });
  });
  it('rejeita preço inválido, nome vazio e "de" menor que "por"', () => {
    expect(productSchema.safeParse({ ...base, price: 'abc' }).success).toBe(false);
    expect(productSchema.safeParse({ ...base, name: '  ' }).success).toBe(false);
    expect(productSchema.safeParse({ ...base, oldPrice: '40,00' }).success).toBe(false);
  });
  it('exige campanha em formato de ID quando informada', () => {
    expect(productSchema.safeParse({ ...base, campaignId: 'minha campanha' }).success).toBe(false);
    expect(productSchema.safeParse({ ...base, campaignId: '3f2b8c1e-6a44-4c58-9d2e-0b6f4f3a1c11' }).success).toBe(true);
  });
});
