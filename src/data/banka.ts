import type { Soru } from '../types';
import { KOTA, KONU_SIRASI } from '../sinav/kurallar';

/** Banka geçerliyse boş dizi, değilse okunabilir hata mesajları döner. */
export function bankayiDogrula(sorular: Soru[]): string[] {
  const hatalar: string[] = [];
  const kimlikler = new Set<string>();
  const bos = (v: unknown) => typeof v !== 'string' || v.trim() === '';

  for (const s of sorular) {
    const kim = s?.id ?? '(kimliksiz)';
    if (bos(s.id)) hatalar.push(`${kim}: id boş`);
    else if (kimlikler.has(s.id)) hatalar.push(`${kim}: yinelenen kimlik`);
    else kimlikler.add(s.id);
    if (!KONU_SIRASI.includes(s.konu)) hatalar.push(`${kim}: bilinmeyen konu "${s.konu}"`);
    if (bos(s.metin)) hatalar.push(`${kim}: metin boş`);
    if (bos(s.aciklama)) hatalar.push(`${kim}: aciklama boş`);
    if (!Array.isArray(s.siklar) || s.siklar.length !== 4 || s.siklar.some(bos))
      hatalar.push(`${kim}: tam 4 dolu şık olmalı`);
    if (![0, 1, 2, 3].includes(s.dogru)) hatalar.push(`${kim}: dogru 0-3 arasında olmalı`);
    if (s.gorsel !== undefined && bos(s.gorsel)) hatalar.push(`${kim}: gorsel boş`);
  }
  for (const konu of KONU_SIRASI) {
    const adet = sorular.filter(s => s.konu === konu).length;
    if (adet < KOTA[konu]) hatalar.push(`${konu}: ${adet} soru var, en az ${KOTA[konu]} gerekli`);
  }
  return hatalar;
}

const dosyalar = import.meta.glob<Soru[]>('./sorular/*.json', { eager: true, import: 'default' });

export const BANKA: Soru[] = Object.keys(dosyalar).sort().flatMap(ad => dosyalar[ad]);
export const SORU_HARITASI: Map<string, Soru> = new Map(BANKA.map(s => [s.id, s]));
