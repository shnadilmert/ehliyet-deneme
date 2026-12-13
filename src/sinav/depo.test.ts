import { expect, test, vi } from 'vitest';
import type { DenemeKaydi } from '../types';
import { haritaYap, sahteBanka } from '../test/sahteBanka';
import { denemeOlustur } from './olustur';
import { puanla } from './puanla';
import {
  ANAHTAR_AKTIF, ANAHTAR_GECMIS, aktifOku, aktifSil, aktifYaz, gecmisEkle, gecmisOku, gecmisTemizle,
} from './depo';

const banka = sahteBanka();
const ornek = denemeOlustur(banka, 5000);
const kayit = (id: string): DenemeKaydi => ({ ...puanla(ornek, haritaYap(banka), 9000), id });

test('aktif yaz-oku-sil döngüsü', () => {
  expect(aktifOku()).toBeNull();
  expect(aktifYaz(ornek)).toBe(true);
  expect(aktifOku()).toEqual(ornek);
  aktifSil();
  expect(aktifOku()).toBeNull();
});
test('bozuk JSON → aktifOku null, gecmisOku []', () => {
  localStorage.setItem(ANAHTAR_AKTIF, '{yarım');
  localStorage.setItem(ANAHTAR_GECMIS, 'null');
  expect(aktifOku()).toBeNull();
  expect(gecmisOku()).toEqual([]);
});
test.each([
  ['dizi yerine nesne', { ...ornek, cevaplar: {} }],
  ['49 cevap', { ...ornek, cevaplar: ornek.cevaplar.slice(1) }],
  ['geçersiz cevap değeri', { ...ornek, cevaplar: ornek.cevaplar.map(() => 7) }],
  ['bitis sayı değil', { ...ornek, bitis: 'yarın' }],
  ['soru kimliği sayı', { ...ornek, soruIdleri: ornek.soruIdleri.map(() => 1) }],
])('biçimi bozuk aktif deneme (%s) → null', (_ad, bozuk) => {
  localStorage.setItem(ANAHTAR_AKTIF, JSON.stringify(bozuk));
  expect(aktifOku()).toBeNull();
});
test('biçimi bozuk geçmiş kaydı atlanır, sağlamlar kalır', () => {
  localStorage.setItem(ANAHTAR_GECMIS, JSON.stringify([kayit('a'), { id: 'b', puan: 'çok' }, 42, kayit('c')]));
  expect(gecmisOku().map(k => k.id)).toEqual(['a', 'c']);
});
test('gecmisEkle en yeniyi başa koyar', () => {
  gecmisEkle(kayit('1'));
  gecmisEkle(kayit('2'));
  expect(gecmisOku().map(k => k.id)).toEqual(['2', '1']);
});
test('aynı id iki kez eklenmez', () => {
  gecmisEkle(kayit('1'));
  expect(gecmisEkle(kayit('1'))).toBe(true);
  expect(gecmisOku()).toHaveLength(1);
});
test('gecmisTemizle geçmişi boşaltır', () => {
  gecmisEkle(kayit('1'));
  gecmisTemizle();
  expect(gecmisOku()).toEqual([]);
});
test('setItem fırlatırsa aktifYaz ve gecmisEkle false döner, fırlatmaz', () => {
  vi.spyOn(Storage.prototype, 'setItem').mockImplementation(() => { throw new Error('quota'); });
  expect(aktifYaz(ornek)).toBe(false);
  expect(gecmisEkle(kayit('1'))).toBe(false);
});
test('getItem fırlatırsa okuma boş döner', () => {
  vi.spyOn(Storage.prototype, 'getItem').mockImplementation(() => { throw new Error('yasak'); });
  expect(aktifOku()).toBeNull();
  expect(gecmisOku()).toEqual([]);
});

test.each([
  ['tarih aralık dışı', { tarih: 1e20 }],
  ['süre negatif', { sureSn: -5 }],
  ['süre 45 dakikadan uzun', { sureSn: 2701 }],
  ['puan kesirli', { puan: 12.5 }],
  ['doğru sayısı negatif', { dogru: -1 }],
])('değerleri aralık dışı geçmiş kaydı (%s) atlanır', (_ad, bozuk) => {
  localStorage.setItem(ANAHTAR_GECMIS, JSON.stringify([{ ...kayit('a'), ...bozuk }, kayit('b')]));
  expect(gecmisOku().map(k => k.id)).toEqual(['b']);
});
