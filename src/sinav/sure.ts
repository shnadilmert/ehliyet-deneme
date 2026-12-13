import type { AktifDeneme } from '../types';
import { SURE_MS } from './kurallar';

const AZAMI_SN = SURE_MS / 1000;

/** Kalan süre, saniye (yukarı yuvarlanır). Saat geri alınmışsa 45 dakikayı aşmaz. */
export function kalanSaniye(d: AktifDeneme, simdi: number): number {
  return Math.min(AZAMI_SN, Math.max(0, Math.ceil((d.bitis - simdi) / 1000)));
}

export function sureDolduMu(d: AktifDeneme, simdi: number): boolean {
  return simdi >= d.bitis;
}

export function sureyiBicimle(sn: number): string {
  const iki = (n: number) => String(n).padStart(2, '0');
  return `${iki(Math.floor(sn / 60))}:${iki(sn % 60)}`;
}
