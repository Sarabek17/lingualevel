/**
 * Sodda i18n. Faqat uz (Lotin) to'ldirilgan; struktura ko'p tilga tayyor.
 * t('nav.path') kabi nuqta bilan yo'l orqali chaqiriladi.
 */
import uz from './uz.json';

type Dict = { [key: string]: string | Dict };

const dictionaries: Record<string, Dict> = { uz };
let currentLang = 'uz';

export type Lang = keyof typeof dictionaries;

export function setLang(lang: string): void {
  if (dictionaries[lang]) currentLang = lang;
}

function resolve(dict: Dict, path: string): string | undefined {
  const parts = path.split('.');
  let node: string | Dict | undefined = dict;
  for (const part of parts) {
    if (typeof node !== 'object' || node === null) return undefined;
    node = node[part];
  }
  return typeof node === 'string' ? node : undefined;
}

/** Tarjima. Topilmasa kalitning o'zi qaytadi (debug uchun). */
export function t(key: string, vars?: Record<string, string | number>): string {
  const dict = dictionaries[currentLang];
  let value = (dict && resolve(dict, key)) ?? key;
  if (vars) {
    for (const [k, v] of Object.entries(vars)) {
      value = value.replace(new RegExp(`\\{${k}\\}`, 'g'), String(v));
    }
  }
  return value;
}

/** ApiError.code -> foydalanuvchiga ko'rinadigan xabar. */
export function errorMessage(code: string | undefined, fallback?: string): string {
  const dict = dictionaries[currentLang];
  const mapped = code ? resolve(dict!, `errors.${code}`) : undefined;
  return mapped ?? fallback ?? resolve(dict!, 'errors.default') ?? 'Xatolik';
}
