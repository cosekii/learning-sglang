import { VOXT_TRAY_LABEL_WIDTH } from './numbers.ts';

const WIDE = /[\p{Script=Han}\p{Script=Hiragana}\p{Script=Katakana}\p{Script=Hangul}]/u;
const LETTER_OR_DIGIT = /[\p{L}\p{Nd}]/u;

export const runeWidth = (r: string): number => {
  const c = r.codePointAt(0) ?? 0;
  if (c === 0x200b || c === 0xfe0f || /\p{Mn}/u.test(r)) return 0;
  if (WIDE.test(r) || (c >= 0xff00 && c <= 0xffef) || (c >= 0x3000 && c <= 0x303f)) return 2;
  return 1;
};

const latinAt = (r: string | undefined) => !!r && (r.codePointAt(0) ?? 0) < 0x2e80 && LETTER_OR_DIGIT.test(r);

export const trayLabel = (text: string): string => {
  const line = text.trim().replace(/\s+/g, ' ');
  const runes = [...line];
  if (runes.reduce((w, r) => w + runeWidth(r), 0) <= VOXT_TRAY_LABEL_WIDTH) return line;
  const room = VOXT_TRAY_LABEL_WIDTH - 1;
  let w = 0, cut = runes.length;
  for (let i = 0; i < runes.length; i++) {
    if (w + runeWidth(runes[i]) > room) { cut = i; break; }
    w += runeWidth(runes[i]);
  }
  if (latinAt(runes[cut - 1]) && latinAt(runes[cut])) {
    const sp = runes.slice(0, cut).lastIndexOf(' ');
    const gap = sp > 0 ? runes.slice(sp, cut).reduce((n, r) => n + runeWidth(r), 0) : 0;
    if (sp > 0 && gap <= 10) cut = sp;
  }
  return runes.slice(0, cut).join('').replace(/[ ,.;:，。；：、]+$/, '') + '…';
};
