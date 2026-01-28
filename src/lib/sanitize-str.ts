type SanitizeResult = {
  ok: boolean;
  value: string | null;
  errors: string[];
};

const sqlPatterns = [
  '--',
  ';--',
  ';',
  '/*',
  '*/',
  '@@',
  '@',
  '\\bselect\\b',
  '\\binsert\\b',
  '\\bupdate\\b',
  '\\bdelete\\b',
  '\\bdrop\\b',
  '\\btruncate\\b',
  '\\bunion\\b',
  '\\bcreate\\b',
  '\\balter\\b',
  '\\bexec\\b',
  '\\bexecute\\b',
  '\\bmerge\\b',
  '\\border\\s+by\\b',
  '\\blike\\b',
  '\\bwhere\\b',
  '\\binformation_schema\\b',
  'or\\s+1=1',
  'and\\s+1=1',
];

export function sanitizeStr(
  raw: unknown,
  long_text = false,
  max_len = 40
): SanitizeResult {
  const errors: string[] = [];

  if (typeof raw !== 'string') {
    return { ok: false, value: null, errors: ['Texto Inválido!'] };
  }

  let s = raw;
  s = s.replace(/<script[\s\S]*?>[\s\S]*?<\/script>/gi, '');
  s = s.replace(/<style[\s\S]*?>[\s\S]*?<\/style>/gi, '');
  s = s.replace(/<\/?[^>]+(>|$)/g, '');
  s = s.replace(/javascript\s*:/gi, '');
  s = s.replace(/data\s*:/gi, '');

  if (!long_text) {
    s = s.replace(/\s+/g, ' ').trim();
  }

  if (long_text) {
    s = s.replace(/\r\n/g, '\n');
    s = s.replace(/\n{3,}/g, '\n\n');
    s = s.replace(/[ \t]+/g, ' ');
    s = s.replace(/[ \t]*\n[ \t]*/g, '\n');
    s = s.trim();
  }

  s = s.replace(/\b(\w+)(\s+\1\b)+/gi, (match) => match.split(/\s+/)[0]);

  const escapeRegex = (str: string) =>
    str.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

  const safeSqlRegex = new RegExp(sqlPatterns.map(escapeRegex).join('|'), 'i');

  if (safeSqlRegex.test(raw)) {
    errors.push('Texto Inválido! Caractere Especial');
  }

  if (
    /<\/?[^>]+(>|$)/.test(String(raw)) ||
    /<script[\s\S]*?>/i.test(String(raw))
  ) {
    errors.push('Texto Inválido! Caractere Especial');
  }

  if (s.length > max_len) {
    errors.push(`Inválido! ${s.length} caracteres (max de ${max_len})`);
  }
  if (s.length === 0) {
    errors.push('Obrigatório!');
  }

  const ok = errors.length === 0;
  return { ok, value: s, errors };
}

export const getCapitalizedLabel = (name: string): string => {
  return name
    .toLowerCase()
    .replace(/_/g, ' ')
    .split(' ')
    .map((word) => {
      if (word.length === 0) return '';
      return word[0].toUpperCase() + word.slice(1);
    })
    .join(' ');
};
