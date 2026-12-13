import { expect, test } from 'vitest';
import { haritaYap, sahteBanka } from '../test/sahteBanka';
import { denemeOlustur } from './olustur';

const banka = sahteBanka();
const harita = haritaYap(banka);

test('50 soru, konu kotaları ve blok sırası', () => {
  const d = denemeOlustur(banka, 1000);
  expect(d.soruIdleri).toHaveLength(50);
  const konular = d.soruIdleri.map(id => harita.get(id)!.konu);
  expect(konular.slice(0, 12).every(k => k === 'ilkyardim')).toBe(true);
  expect(konular.slice(12, 35).every(k => k === 'trafik')).toBe(true);
  expect(konular.slice(35, 44).every(k => k === 'motor')).toBe(true);
  expect(konular.slice(44).every(k => k === 'adap')).toBe(true);
  expect(new Set(d.soruIdleri).size).toBe(50);
  expect(d.cevaplar).toEqual(Array(50).fill(null));
  expect(d.baslangic).toBe(1000);
  expect(d.bitis - d.baslangic).toBe(45 * 60 * 1000);
  expect(d.id).toBe('1000');
});

const sabitRng = (tohum: number) => () => {
  tohum = (tohum * 1664525 + 1013904223) % 4294967296;
  return tohum / 4294967296;
};
test('aynı rng aynı denemeyi üretir', () =>
  expect(denemeOlustur(banka, 0, sabitRng(7)).soruIdleri).toEqual(denemeOlustur(banka, 0, sabitRng(7)).soruIdleri));
test('farklı rng farklı seçim üretir', () =>
  expect(denemeOlustur(banka, 0, sabitRng(7)).soruIdleri).not.toEqual(denemeOlustur(banka, 0, sabitRng(8)).soruIdleri));
test('kota karşılanamazsa hata', () => expect(() => denemeOlustur([], 0)).toThrow(/yeterli soru yok/));
