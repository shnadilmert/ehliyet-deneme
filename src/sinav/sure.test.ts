import { expect, test } from 'vitest';
import type { AktifDeneme } from '../types';
import { kalanSaniye, sureDolduMu, sureyiBicimle } from './sure';

const d = { baslangic: 0, bitis: 2_700_000 } as AktifDeneme;

test.each([[0, 2700], [1, 2700], [1000, 2699], [2_699_001, 1], [2_700_000, 0], [9_999_999, 0], [-60_000, 2700]])(
  'kalanSaniye(%i) = %i', (t, beklenen) => expect(kalanSaniye(d, t)).toBe(beklenen));
test('sureDolduMu sınırda true, öncesinde false', () => {
  expect(sureDolduMu(d, 2_700_000)).toBe(true);
  expect(sureDolduMu(d, 2_699_999)).toBe(false);
});
test('sureyiBicimle', () => {
  expect(sureyiBicimle(2292)).toBe('38:12');
  expect(sureyiBicimle(5)).toBe('00:05');
  expect(sureyiBicimle(2700)).toBe('45:00');
});
