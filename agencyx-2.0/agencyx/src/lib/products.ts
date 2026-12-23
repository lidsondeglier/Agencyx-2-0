// Regras puras do módulo Produtos: preços em reais, unidades e leitura de lista de preços.

export const UNITS = ['un', 'kg', 'g', 'l', 'ml', 'cx', 'pct', 'dz'] as const;
const UNIT_ALIASES: Record<string, string> = { und: 'un', unid: 'un', lt: 'l', pc: 'pct', pç: 'pct' };
const UNIT_TOKEN = '(?:kg|und|unid|un|g|lt|l|ml|cx|pct|pc|dz)';

export const MAX_PRICE = 9_999_999.99;
export const MAX_IMPORT_ROWS = 500;

/** Converte "R$ 1.299,90", "29,90", "29.90" ou "5" em número. Retorna null se não for um preço válido. */
export function parseBRL(input: string | number | null | undefined): number | null {
  if (input === null || input === undefined) return null;
  let s = String(input).trim().replace(/^R\$\s*/i, '').replace(/\s/g, '');
  if (!s || !/^\d[\d.,]*$/.test(s)) return null;
  if (s.includes(',')) s = s.replace(/\./g, '').replace(',', '.'); // vírgula decimal, ponto de milhar
  else if (/^\d{1,3}(\.\d{3})+$/.test(s)) s = s.replace(/\./g, ''); // 1.299 = mil duzentos e noventa e nove
  if (!/^\d+(\.\d{1,2})?$/.test(s)) return null; // no máximo 2 casas decimais
  const n = Number(s);
  return Number.isFinite(n) && n >= 0 && n <= MAX_PRICE ? Math.round(n * 100) / 100 : null;
}

export function formatBRL(value: number | null | undefined): string {
  if (value === null || value === undefined) return '—';
  return new Intl.NumberFormat('pt-BR', { style: 'currency', currency: 'BRL' }).format(value);
}

export function normalizeUnit(raw: string | null | undefined): string | null {
  const u = (raw ?? '').trim().toLowerCase().replace(/^\//, '');
  if (!u) return null;
  return UNIT_ALIASES[u] ?? u;
}

export type ParsedRow = {
  line: number;
  name: string;
  price: number | null;
  unit: string | null;
  error?: string;
};

const TRAILING_PRICE = new RegExp(
  String.raw`^(.*?)[\s]*(?:[-–—:]\s*)?(?:R\$\s*)?(\d{1,3}(?:\.\d{3})*,\d{1,2}|\d+[.,]\d{1,2}|\d+)\s*(?:\/\s*|\s+)?(${UNIT_TOKEN})?\s*$`,
  'i',
);

const HEADER = /^(produto|nome|item|descri[cç][aã]o)\b/i;

/**
 * Lê uma lista colada ou de CSV. Aceita, uma por linha:
 *   Picanha;59,90;kg      (separador ; tab ou |)
 *   Cerveja Lata 350ml - R$ 3,49
 *   Arroz 5kg 24,90
 * Linhas vazias, comentários (#) e o cabeçalho "Produto;Preço" são ignorados.
 */
export function parsePriceList(text: string): ParsedRow[] {
  const rows: ParsedRow[] = [];
  const lines = text.replace(/^\uFEFF/, '').split(/\r?\n/);

  lines.forEach((raw, index) => {
    const line = raw.trim();
    if (!line || line.startsWith('#')) return;
    const n = index + 1;

    let name = '';
    let priceText = '';
    let unitText = '';

    if (/[;\t|]/.test(line)) {
      const parts = line.split(/[;\t|]/).map((p) => p.trim());
      name = parts[0] ?? '';
      priceText = parts[1] ?? '';
      unitText = parts[2] ?? '';
      if (rows.length === 0 && HEADER.test(name) && parseBRL(priceText) === null) return; // cabeçalho
    } else {
      const m = TRAILING_PRICE.exec(line);
      if (m) {
        name = m[1].trim().replace(/[-–—:]+$/, '').trim();
        priceText = m[2];
        unitText = m[3] ?? '';
      } else {
        name = line;
      }
    }

    // "59,90/kg" ou "59,90 kg" dentro da coluna de preço
    const inline = new RegExp(String.raw`^(.*?)\s*\/?\s*(${UNIT_TOKEN})$`, 'i').exec(priceText);
    if (inline && parseBRL(inline[1]) !== null) {
      priceText = inline[1];
      unitText = unitText || inline[2];
    }

    const price = parseBRL(priceText);
    const unit = normalizeUnit(unitText);
    let error: string | undefined;
    if (!name) error = 'Sem nome do produto.';
    else if (name.length > 200) error = 'Nome com mais de 200 caracteres.';
    else if (price === null) error = priceText ? `Preço inválido: "${priceText}".` : 'Preço não encontrado.';
    else if (unit && unit.length > 12) error = 'Unidade inválida.';

    rows.push({ line: n, name, price, unit, error });
  });

  return rows;
}
