import type { Konu } from '../types';

export const KOTA: Record<Konu, number> = { trafik: 23, ilkyardim: 12, motor: 9, adap: 6 };
/** Sorular denemede bu konu sırasıyla, bloklar halinde gelir. */
export const KONU_SIRASI: Konu[] = ['ilkyardim', 'trafik', 'motor', 'adap'];
export const KONU_ADI: Record<Konu, string> = {
  trafik: 'Trafik ve Çevre',
  ilkyardim: 'İlk Yardım',
  motor: 'Araç Tekniği',
  adap: 'Trafik Adabı',
};
export const SORU_SAYISI = 50;
export const SURE_MS = 45 * 60 * 1000;
export const SORU_PUANI = 2;
export const GECME_NOTU = 70;
