import type { Konu, Soru } from '../types';

const ON_EK: Record<Konu, string> = { trafik: 'trf', ilkyardim: 'ilk', motor: 'mot', adap: 'adp' };

/** Her konudan `adet` soru; doğru cevap her zaman 1 (B). */
export function sahteBanka(adet: Record<Konu, number> = { trafik: 30, ilkyardim: 15, motor: 12, adap: 8 }): Soru[] {
  const sonuc: Soru[] = [];
  for (const konu of Object.keys(adet) as Konu[]) {
    for (let i = 1; i <= adet[konu]; i++) {
      const id = `${ON_EK[konu]}-${String(i).padStart(3, '0')}`;
      sonuc.push({
        id, konu, metin: `Soru ${id}`,
        siklar: [`${id} A`, `${id} B`, `${id} C`, `${id} D`],
        dogru: 1, aciklama: `Açıklama ${id}`,
      });
    }
  }
  return sonuc;
}

export const haritaYap = (sorular: Soru[]) => new Map(sorular.map(s => [s.id, s]));
