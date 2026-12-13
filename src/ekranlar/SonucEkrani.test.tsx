import { fireEvent, render, screen, within } from '@testing-library/react';
import { expect, test, vi } from 'vitest';
import type { Cevap, DenemeKaydi } from '../types';
import { haritaYap, sahteBanka } from '../test/sahteBanka';
import { denemeOlustur } from '../sinav/olustur';
import { puanla } from '../sinav/puanla';
import { SonucEkrani } from './SonucEkrani';

const banka = sahteBanka();
const harita = haritaYap(banka);

function kayit(dogru: number, yanlis: number, sureMs = 2_292_000): DenemeKaydi {
  const d = denemeOlustur(banka, 0);
  const cevaplar: Cevap[] = d.cevaplar.map((_, i) => (i < dogru ? 1 : i < dogru + yanlis ? 3 : null));
  return puanla({ ...d, cevaplar }, harita, sureMs);
}
const ciz = (k: DenemeKaydi, h = harita) =>
  render(<SonucEkrani kayit={k} harita={h} onYeniDeneme={vi.fn()} onAnaEkran={vi.fn()} />);

test('70 puan "Geçti" gösterir', () => {
  ciz(kayit(35, 0));
  expect(screen.getByText('70')).toBeTruthy();
  expect(screen.getByText(/Geçti/)).toBeTruthy();
});
test('68 puan "Kaldı" gösterir', () => {
  ciz(kayit(34, 0));
  expect(screen.getByText(/Kaldı/)).toBeTruthy();
  expect(screen.queryByText(/Geçti/)).toBeNull();
});
test('doğru/yanlış/boş sayıları ve süre görünür', () => {
  ciz(kayit(20, 25));
  const ozet = screen.getByRole('list', { name: 'Özet' });
  expect(ozet.textContent).toMatch(/Doğru\s*20/);
  expect(ozet.textContent).toMatch(/Yanlış\s*25/);
  expect(ozet.textContent).toMatch(/Boş\s*5/);
  expect(ozet.textContent).toMatch(/Süre\s*38:12/);
});
test('konu tablosu konu başına doğru / toplam gösterir', () => {
  ciz(kayit(14, 0));
  const satir = (ad: string) => within(screen.getByRole('table')).getByRole('row', { name: new RegExp(ad) });
  expect(satir('İlk Yardım').textContent).toContain('12 / 12');
  expect(satir('Trafik ve Çevre').textContent).toContain('2 / 23');
  expect(satir('Trafik Adabı').textContent).toContain('0 / 6');
});
test('yanlış soruda senin cevabın, doğru cevap ve açıklama görünür', () => {
  const k = kayit(0, 1);
  ciz(k);
  const madde = screen.getAllByRole('listitem').find(li => li.textContent?.includes(`Soru ${k.soruIdleri[0]}`))!;
  expect(within(madde).getByText(/Senin cevabın/).closest('li')!.textContent).toContain(`${k.soruIdleri[0]} D`);
  expect(within(madde).getByText(/Doğru cevap/).closest('li')!.textContent).toContain(`${k.soruIdleri[0]} B`);
  expect(madde.textContent).toContain(`Açıklama ${k.soruIdleri[0]}`);
});
test('bankada olmayan soru "Soru artık mevcut değil" gösterir', () => {
  const k = kayit(5, 0);
  const eksik = new Map(harita);
  eksik.delete(k.soruIdleri[1]);
  ciz(k, eksik);
  expect(screen.getAllByText(/Soru artık mevcut değil/)).toHaveLength(1);
  expect(screen.getByText('10')).toBeTruthy(); // puan kayıttan okunur
});
test('Yeni Deneme ve Ana Ekran düğmeleri geri çağrıları tetikler', () => {
  const onYeniDeneme = vi.fn(), onAnaEkran = vi.fn();
  render(<SonucEkrani kayit={kayit(1, 0)} harita={harita} onYeniDeneme={onYeniDeneme} onAnaEkran={onAnaEkran} />);
  fireEvent.click(screen.getByRole('button', { name: 'Yeni Deneme' }));
  fireEvent.click(screen.getByRole('button', { name: 'Ana Ekran' }));
  expect(onYeniDeneme).toHaveBeenCalledTimes(1);
  expect(onAnaEkran).toHaveBeenCalledTimes(1);
});

const incelenenler = () => within(screen.getByRole('list', { name: 'Çözdüğün sorular' })).getAllByRole('heading');

test('incelemede yalnızca çözülen sorular listelenir; boş bırakılanlar sayıyla bildirilir', () => {
  ciz(kayit(3, 2));
  expect(incelenenler()).toHaveLength(5);
  expect(screen.getByText('45 soruyu boş bıraktın; aşağıda yalnızca çözdüğün sorular var.')).toBeTruthy();
  expect(screen.queryByText(/Boş bırakıldı/)).toBeNull();
});
test('boş soru yokken boş bırakma notu görünmez', () => {
  ciz(kayit(48, 2));
  expect(incelenenler()).toHaveLength(50);
  expect(screen.queryByText(/boş bıraktın/)).toBeNull();
});
test('hiç soru çözülmemişse bunu söyler ve liste göstermez', () => {
  ciz(kayit(0, 0));
  expect(screen.getByText('Hiç soru çözmedin.')).toBeTruthy();
  expect(screen.queryByRole('list', { name: 'Çözdüğün sorular' })).toBeNull();
  expect(screen.queryByRole('checkbox')).toBeNull();
});
test('"Yalnızca yanlışlar" filtresi doğru cevapları gizler', () => {
  ciz(kayit(40, 6));
  expect(incelenenler()).toHaveLength(46);
  fireEvent.click(screen.getByRole('checkbox', { name: 'Yalnızca yanlışlar' }));
  expect(incelenenler()).toHaveLength(6);
  expect(incelenenler()[0].textContent).toContain('41');
});
test('yanlış yokken filtre açılınca bilgi metni çıkar', () => {
  ciz(kayit(50, 0));
  fireEvent.click(screen.getByRole('checkbox', { name: 'Yalnızca yanlışlar' }));
  expect(screen.getByText('Yanlış cevabın yok.')).toBeTruthy();
});
