import type { AktifDeneme, DenemeKaydi, Soru } from '../types';
import { GECME_NOTU, SORU_PUANI, SURE_MS } from './kurallar';

/** Bankada artık bulunmayan soru doğru sayılmaz: cevaplıysa yanlış, değilse boş. */
export function puanla(d: AktifDeneme, harita: Map<string, Soru>, simdi: number): DenemeKaydi {
  const konuDogru = { trafik: 0, ilkyardim: 0, motor: 0, adap: 0 };
  let dogru = 0, yanlis = 0, bos = 0;

  d.soruIdleri.forEach((id, i) => {
    const cevap = d.cevaplar[i] ?? null;
    const soru = harita.get(id);
    if (cevap === null) bos++;
    else if (soru && soru.dogru === cevap) { dogru++; konuDogru[soru.konu]++; }
    else yanlis++;
  });

  const bitirme = Math.min(simdi, d.bitis);
  const puan = dogru * SORU_PUANI;
  return {
    id: d.id,
    tarih: bitirme,
    sureSn: Math.min(SURE_MS / 1000, Math.max(0, Math.round((bitirme - d.baslangic) / 1000))),
    soruIdleri: d.soruIdleri,
    cevaplar: d.cevaplar,
    dogru, yanlis, bos, puan,
    gecti: puan >= GECME_NOTU,
    konuDogru,
  };
}
