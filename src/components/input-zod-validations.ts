import { sanitizeStr } from '@/lib/sanitize-str';
import { z } from 'zod';

export const sanitizeCategoryZod = (val: string, ctx: z.RefinementCtx) => {
  const res = sanitizeStr(val);
  if (!res.ok) {
    for (const err of res.errors) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        message: err,
      });
    }
  }
  return res.value ?? '';
};

export const sanitizeSearchZod = (val: string, ctx: z.RefinementCtx) => {
  const res = sanitizeStr(val, false, 20);
  if (!res.ok) {
    for (const err of res.errors) {
      if (err === 'Obrigatório!') {
        continue;
      }
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        message: err,
      });
    }
  }
  return res.value ?? '';
};

export const sanitizeNameZod = (val: string, ctx: z.RefinementCtx) => {
  const res = sanitizeStr(val);
  if (!res.ok) {
    for (const err of res.errors) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        message: err,
      });
    }
  }
  return res.value ?? '';
};

export const sanitizeDescriptionZod = (val: string, ctx: z.RefinementCtx) => {
  const res = sanitizeStr(val, true, 1600);
  if (!res.ok) {
    for (const err of res.errors) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        message: err,
      });
    }
  }
  return res.value ?? '';
};

export const normalizePhone = (value: number | string): string => {
  return String(value).replace(/\D/g, '');
};

export function isValidPhone(phone: string) {
  const digits = normalizePhone(phone);
  const regexMobile = /^\d{2}9\d{8}$/;
  const regexLandLine = /^\d{2}[2-5]\d{7}$/;
  return regexMobile.test(digits) || regexLandLine.test(digits);
}

export const formatBrazilPhone = (value: number | string): string => {
  const digits = normalizePhone(value);
  const ddd = digits.slice(0, 2);
  const number = digits.slice(2);

  if (number.length === 9) {
    return `(${ddd}) ${number.slice(0, 5)}-${number.slice(5)}`;
  }

  return `(${ddd}) ${number.slice(0, 4)}-${number.slice(4)}`;
};
