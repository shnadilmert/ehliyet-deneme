import { existsSync, readdirSync, readFileSync, statSync } from 'node:fs';
import { expect, test } from 'vitest';
import type { Soru } from '../types';
import { KOTA, KONU_SIRASI } from '../sinav/kurallar';
import { BANKA, bankayiDogrula } from './banka';

const s = (o: Partial<Soru> = {}): Soru => ({
  id: 'trf-001', konu: 'trafik', metin: 'm', siklar: ['a', 'b', 'c', 'd'], dogru: 0, aciklama: 'x', ...o,
});

test('geçerli banka hata vermez', () => expect(bankayiDogrula(BANKA)).toEqual([]));
test('yinelenen kimlik yakalanır', () => expect(bankayiDogrula([s(), s()]).join()).toMatch(/trf-001/));
test('4 şık değilse hata', () =>
  expect(bankayiDogrula([s({ siklar: ['a', 'b', 'c'] as never })]).join()).toMatch(/şık/));
test('dogru 0-3 dışında ise hata', () =>
  expect(bankayiDogrula([s({ dogru: 4 as never })]).join()).toMatch(/dogru/));
test('boş açıklama hata', () => expect(bankayiDogrula([s({ aciklama: ' ' })]).join()).toMatch(/aciklama/));
test('bilinmeyen konu hata', () => expect(bankayiDogrula([s({ konu: 'x' as never })]).join()).toMatch(/konu/));
test('kota altında soru varsa hata', () => expect(bankayiDogrula([s()]).join()).toMatch(/ilkyardim/));

test('BANKA her konuda en az kota kadar soru içerir', () => {
  for (const k of KONU_SIRASI) expect(BANKA.filter(q => q.konu === k).length).toBeGreaterThanOrEqual(KOTA[k]);
});
test('gorsel alanı olan her soru var olan bir dosyayı gösterir', () => {
  const eksik = BANKA.filter(q => q.gorsel && !existsSync(`public/gorseller/${q.gorsel}`)).map(q => q.id);
  expect(eksik).toEqual([]);
});

test('banka büyüklüğü: en az 500 soru (230/120/90/60)', () => {
  const alt = { trafik: 230, ilkyardim: 120, motor: 90, adap: 60 } as const;
  for (const k of KONU_SIRASI) expect(BANKA.filter(q => q.konu === k).length).toBeGreaterThanOrEqual(alt[k]);
});
test('en az 40 görselli trafik sorusu', () =>
  expect(BANKA.filter(q => q.konu === 'trafik' && q.gorsel).length).toBeGreaterThanOrEqual(40));
test('doğru şık dağılımı: hiçbir konum %35’i aşmaz', () => {
  for (const i of [0, 1, 2, 3]) expect(BANKA.filter(q => q.dogru === i).length / BANKA.length).toBeLessThanOrEqual(0.35);
});
test('aynı metin + görsel çifti iki kez geçmez', () => {
  const gorulen = new Map<string, string>();
  const yinelenen: string[] = [];
  for (const q of BANKA) {
    const anahtar = q.metin.toLocaleLowerCase('tr').replace(/\s+/g, ' ').trim() + '|' + (q.gorsel ?? '');
    if (gorulen.has(anahtar)) yinelenen.push(`${gorulen.get(anahtar)} = ${q.id}`);
    else gorulen.set(anahtar, q.id);
  }
  expect(yinelenen).toEqual([]);
});
test('SVG dosyaları dış kaynak içermez ve 5 KB’ı aşmaz', () => {
  const kotu = readdirSync('public/gorseller').filter(f => {
    const yol = `public/gorseller/${f}`;
    const icerik = readFileSync(yol, 'utf8').replace('http://www.w3.org/2000/svg', '');
    return !f.endsWith('.svg') || /https?:|href=|<image|<script/i.test(icerik) || statSync(yol).size > 5120;
  });
  expect(kotu).toEqual([]);
});

test('doğru şık uzunluğundan tahmin edilemez: hiçbir dosyada %30’u aşmaz', () => {
  const asan = readdirSync('src/data/sorular').flatMap(f => {
    const sorular: Soru[] = JSON.parse(readFileSync(`src/data/sorular/${f}`, 'utf8'));
    const n = sorular.filter(q =>
      q.siklar.every((x, i) => i === q.dogru || x.length < q.siklar[q.dogru].length)).length;
    const oran = Math.round((100 * n) / sorular.length);
    return oran > 30 ? [`${f} %${oran}`] : [];
  });
  expect(asan).toEqual([]);
});
