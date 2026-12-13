import type { AktifDeneme, Soru } from '../types';
import { KOTA, KONU_SIRASI, SORU_SAYISI, SURE_MS } from './kurallar';

function karistir<T>(dizi: T[], rng: () => number): T[] {
  const a = [...dizi];
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(rng() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}

/** Her konudan kotası kadar rastgele soru seçer; konular KONU_SIRASI bloklarıyla dizilir. */
export function denemeOlustur(banka: Soru[], simdi: number, rng: () => number = Math.random): AktifDeneme {
  const soruIdleri: string[] = [];
  for (const konu of KONU_SIRASI) {
    const havuz = banka.filter(s => s.konu === konu);
    if (havuz.length < KOTA[konu]) throw new Error(`"${konu}" konusunda yeterli soru yok (${havuz.length}/${KOTA[konu]})`);
    soruIdleri.push(...karistir(havuz, rng).slice(0, KOTA[konu]).map(s => s.id));
  }
  return {
    id: String(simdi),
    soruIdleri,
    cevaplar: Array(SORU_SAYISI).fill(null),
    baslangic: simdi,
    bitis: simdi + SURE_MS,
  };
}
