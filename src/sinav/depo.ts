import type { AktifDeneme, DenemeKaydi } from '../types';
import { KONU_SIRASI, SORU_SAYISI } from './kurallar';

export const ANAHTAR_AKTIF = 'ehliyet.aktifDeneme.v1';
export const ANAHTAR_GECMIS = 'ehliyet.gecmis.v1';

const sayi = (v: unknown): v is number => typeof v === 'number' && Number.isFinite(v);
const nesne = (v: unknown): v is Record<string, unknown> => typeof v === 'object' && v !== null && !Array.isArray(v);

function soruVeCevaplarGecerli(v: Record<string, unknown>): boolean {
  const { soruIdleri, cevaplar } = v;
  return Array.isArray(soruIdleri) && soruIdleri.length === SORU_SAYISI && soruIdleri.every(x => typeof x === 'string')
    && Array.isArray(cevaplar) && cevaplar.length === SORU_SAYISI
    && cevaplar.every(c => c === null || c === 0 || c === 1 || c === 2 || c === 3);
}

function aktifMi(v: unknown): v is AktifDeneme {
  return nesne(v) && typeof v.id === 'string' && sayi(v.baslangic) && sayi(v.bitis) && soruVeCevaplarGecerli(v);
}

function kayitMi(v: unknown): v is DenemeKaydi {
  return nesne(v) && typeof v.id === 'string' && soruVeCevaplarGecerli(v)
    && [v.tarih, v.sureSn, v.dogru, v.yanlis, v.bos, v.puan].every(sayi)
    && typeof v.gecti === 'boolean'
    && nesne(v.konuDogru) && KONU_SIRASI.every(k => sayi((v.konuDogru as Record<string, unknown>)[k]));
}

function oku(anahtar: string): unknown {
  try {
    const ham = localStorage.getItem(anahtar);
    return ham === null ? null : JSON.parse(ham);
  } catch {
    return null;
  }
}

function yaz(anahtar: string, deger: unknown): boolean {
  try {
    localStorage.setItem(anahtar, JSON.stringify(deger));
    return true;
  } catch {
    return false;
  }
}

function sil(anahtar: string): void {
  try { localStorage.removeItem(anahtar); } catch { /* depo kullanılamıyor */ }
}

export function aktifOku(): AktifDeneme | null {
  const v = oku(ANAHTAR_AKTIF);
  return aktifMi(v) ? v : null;
}
/** false = tarayıcı kaydedemedi */
export const aktifYaz = (d: AktifDeneme): boolean => yaz(ANAHTAR_AKTIF, d);
export const aktifSil = (): void => sil(ANAHTAR_AKTIF);

/** En yeni başta. Biçimi bozuk kayıtlar atlanır. */
export function gecmisOku(): DenemeKaydi[] {
  const v = oku(ANAHTAR_GECMIS);
  return Array.isArray(v) ? v.filter(kayitMi) : [];
}
/** Aynı kimlikli kayıt varsa yeniden eklemez. false = tarayıcı kaydedemedi */
export function gecmisEkle(k: DenemeKaydi): boolean {
  const mevcut = gecmisOku();
  if (mevcut.some(m => m.id === k.id)) return true;
  return yaz(ANAHTAR_GECMIS, [k, ...mevcut]);
}
export const gecmisTemizle = (): void => sil(ANAHTAR_GECMIS);
