import { fireEvent, render, screen } from '@testing-library/react';
import { expect, test, vi } from 'vitest';
import type { DenemeKaydi } from '../types';
import { haritaYap, sahteBanka } from '../test/sahteBanka';
import { denemeOlustur } from '../sinav/olustur';
import { puanla } from '../sinav/puanla';
import { AnaEkran } from './AnaEkran';

const banka = sahteBanka();
function kayit(id: string, dogru: number): DenemeKaydi {
  const d = denemeOlustur(banka, 0);
  return { ...puanla({ ...d, cevaplar: d.cevaplar.map((_, i) => (i < dogru ? 1 : i < dogru + 9 ? 0 : null)) }, haritaYap(banka), 60_000), id };
}
function kur(o: Partial<Parameters<typeof AnaEkran>[0]> = {}) {
  const p = { gecmis: [], yarimVar: false, onBasla: vi.fn(), onDevam: vi.fn(), onKayitAc: vi.fn(), onTemizle: vi.fn(), ...o };
  render(<AnaEkran {...p} />);
  return p;
}

test('geçmiş boşken boş durum metni görünür, temizle düğmesi yoktur', () => {
  kur();
  expect(screen.getByText('Henüz deneme çözmedin.')).toBeTruthy();
  expect(screen.queryByRole('button', { name: 'Geçmişi temizle' })).toBeNull();
});
test('"Devam Et" yalnızca yarım deneme varken görünür', () => {
  kur();
  expect(screen.queryByRole('button', { name: /Devam Et/ })).toBeNull();
});
test('yarım deneme varken "Devam Et" onDevam çağırır', () => {
  const p = kur({ yarimVar: true });
  fireEvent.click(screen.getByRole('button', { name: /Devam Et/ }));
  expect(p.onDevam).toHaveBeenCalledTimes(1);
});
test('"Denemeye Başla" onBasla çağırır', () => {
  const p = kur();
  fireEvent.click(screen.getByRole('button', { name: 'Denemeye Başla' }));
  expect(p.onBasla).toHaveBeenCalledTimes(1);
});
test('geçmiş satırı puan, sonuç ve D/Y/B gösterir; tıklanınca kaydı açar', () => {
  const p = kur({ gecmis: [kayit('a', 38), kayit('b', 10)] });
  const satirlar = screen.getAllByRole('button', { name: /puan/ });
  expect(satirlar).toHaveLength(2);
  expect(satirlar[0].textContent).toContain('76');
  expect(satirlar[0].textContent).toContain('Geçti');
  expect(satirlar[0].textContent).toContain('38 doğru, 9 yanlış, 3 boş');
  expect(satirlar[1].textContent).toContain('Kaldı');
  fireEvent.click(satirlar[1]);
  expect(p.onKayitAc).toHaveBeenCalledWith('b');
});
test('Geçmişi temizle onay ister; vazgeçilirse temizlemez', () => {
  const p = kur({ gecmis: [kayit('a', 38)] });
  fireEvent.click(screen.getByRole('button', { name: 'Geçmişi temizle' }));
  fireEvent.click(screen.getByRole('button', { name: 'Vazgeç' }));
  expect(p.onTemizle).not.toHaveBeenCalled();
  fireEvent.click(screen.getByRole('button', { name: 'Geçmişi temizle' }));
  fireEvent.click(screen.getByRole('button', { name: 'Temizle' }));
  expect(p.onTemizle).toHaveBeenCalledTimes(1);
});

test('yarım deneme varken bunu söyleyen bir not görünür', () => {
  kur({ yarimVar: true });
  expect(screen.getByText('Yarım kalan bir denemen var.')).toBeTruthy();
});
