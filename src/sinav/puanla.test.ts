import { expect, test } from 'vitest';
import type { AktifDeneme, Cevap } from '../types';
import { haritaYap, sahteBanka } from '../test/sahteBanka';
import { denemeOlustur } from './olustur';
import { puanla } from './puanla';

const banka = sahteBanka();
const harita = haritaYap(banka);

/** İlk `dogru` soru doğru (1), sonraki `yanlis` soru yanlış (0), kalanı boş. */
function cevapli(dogru: number, yanlis: number): AktifDeneme {
  const d = denemeOlustur(banka, 0);
  const cevaplar: Cevap[] = d.cevaplar.map((_, i) => (i < dogru ? 1 : i < dogru + yanlis ? 0 : null));
  return { ...d, cevaplar };
}

test('35 doğru → 70 puan, geçti', () => {
  const k = puanla(cevapli(35, 0), harita, 60_000);
  expect(k.puan).toBe(70);
  expect(k.gecti).toBe(true);
});
test('34 doğru → 68 puan, kaldı', () => {
  const k = puanla(cevapli(34, 16), harita, 60_000);
  expect(k.puan).toBe(68);
  expect(k.gecti).toBe(false);
});
test('doğru/yanlış/boş sayılır; yanlış puan götürmez', () => {
  const k = puanla(cevapli(20, 25), harita, 60_000);
  expect([k.dogru, k.yanlis, k.bos]).toEqual([20, 25, 5]);
  expect(k.puan).toBe(40);
});
test('konuDogru konu başına doğru sayısını verir', () => {
  // sıra: 12 ilk yardım, 23 trafik, 9 motor, 6 adap → ilk 14 doğru = 12 ilk yardım + 2 trafik
  expect(puanla(cevapli(14, 0), harita, 60_000).konuDogru).toEqual({ ilkyardim: 12, trafik: 2, motor: 0, adap: 0 });
});
test('kayıt denemenin kimliğini, sorularını ve cevaplarını taşır; süre saniyedir', () => {
  const d = cevapli(3, 1);
  const k = puanla(d, harita, 754_400);
  expect(k.id).toBe(d.id);
  expect(k.soruIdleri).toEqual(d.soruIdleri);
  expect(k.cevaplar).toEqual(d.cevaplar);
  expect(k.sureSn).toBe(754);
  expect(k.tarih).toBe(754_400);
});
test('süre aşılmışsa sureSn 2700 ve tarih = bitis', () => {
  const d = cevapli(1, 0);
  const k = puanla(d, harita, 99_999_999);
  expect(k.sureSn).toBe(2700);
  expect(k.tarih).toBe(d.bitis);
});
test('saat geri alınmışsa sureSn 0', () => expect(puanla(cevapli(1, 0), harita, -5000).sureSn).toBe(0));
test('haritada olmayan soru: cevaplıysa yanlış, boşsa boş', () => {
  const d = cevapli(2, 0);
  const eksik = new Map(harita);
  eksik.delete(d.soruIdleri[0]);
  eksik.delete(d.soruIdleri[49]);
  const k = puanla(d, eksik, 1000);
  expect([k.dogru, k.yanlis, k.bos]).toEqual([1, 1, 48]);
});
