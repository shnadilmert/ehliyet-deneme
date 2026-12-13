import { act, fireEvent, render, screen, within } from '@testing-library/react';
import { expect, test, vi } from 'vitest';
import type { AktifDeneme } from '../types';
import { haritaYap, sahteBanka } from '../test/sahteBanka';
import { denemeOlustur } from '../sinav/olustur';
import { DenemeEkrani } from './DenemeEkrani';

const banka = sahteBanka();
const harita = haritaYap(banka);

function kur(deneme: AktifDeneme = denemeOlustur(banka, 0), simdi = () => 0) {
  const onDegis = vi.fn();
  const onBitir = vi.fn();
  render(<DenemeEkrani deneme={deneme} harita={harita} onDegis={onDegis} onBitir={onBitir} simdi={simdi} />);
  return { deneme, onDegis, onBitir };
}
const sik = (harf: string) => screen.getByRole('radio', { name: new RegExp(`^${harf}\\b`) });

test('ilk soru, "Soru 1/50", konu etiketi ve kalan süre görünür', () => {
  const { deneme } = kur();
  expect(screen.getByText('Soru 1/50')).toBeTruthy();
  expect(screen.getByText('İlk Yardım')).toBeTruthy();
  expect(screen.getByText(`Soru ${deneme.soruIdleri[0]}`)).toBeTruthy();
  expect(screen.getByRole('timer').textContent).toContain('45:00');
});
test('şık seçilince onDegis yeni cevapla çağrılır', () => {
  const { deneme, onDegis } = kur();
  fireEvent.click(sik('B'));
  const yeni: AktifDeneme = onDegis.mock.calls[0][0];
  expect(yeni.cevaplar[0]).toBe(1);
  expect(yeni.cevaplar.slice(1)).toEqual(Array(49).fill(null));
  expect(yeni).not.toBe(deneme);
});
test('deneme sırasında doğru/yanlış bilgisi ve açıklama gösterilmez', () => {
  const d = denemeOlustur(banka, 0);
  kur({ ...d, cevaplar: d.cevaplar.map((c, i) => (i === 0 ? 0 : c)) });
  expect(screen.queryByText(/Doğru cevap|Yanlış|Açıklama/)).toBeNull();
});
test('seçili şıkka tekrar basınca cevap silinir', () => {
  const d = denemeOlustur(banka, 0);
  const { onDegis } = kur({ ...d, cevaplar: d.cevaplar.map((c, i) => (i === 0 ? 2 : c)) });
  expect((sik('C') as HTMLInputElement).checked).toBe(true);
  fireEvent.click(sik('C'));
  expect(onDegis.mock.calls[0][0].cevaplar[0]).toBeNull();
});
test('Sonraki ve Önceki sorular arasında gezdirir', () => {
  kur();
  fireEvent.click(screen.getByRole('button', { name: /Sonraki/ }));
  expect(screen.getByText('Soru 2/50')).toBeTruthy();
  fireEvent.click(screen.getByRole('button', { name: /Önceki/ }));
  expect(screen.getByText('Soru 1/50')).toBeTruthy();
});
test('ilk soruda Önceki, son soruda Sonraki devre dışıdır', () => {
  kur();
  expect((screen.getByRole('button', { name: /Önceki/ }) as HTMLButtonElement).disabled).toBe(true);
  fireEvent.click(screen.getByRole('button', { name: /^Soru 50/ }));
  expect(screen.getByText('Soru 50/50')).toBeTruthy();
  expect((screen.getByRole('button', { name: /Sonraki/ }) as HTMLButtonElement).disabled).toBe(true);
});
test('gezgin cevaplanmış ve boş soruyu adıyla ayırt eder', () => {
  const d = denemeOlustur(banka, 0);
  kur({ ...d, cevaplar: d.cevaplar.map((c, i) => (i === 2 ? 0 : c)) });
  const gezgin = screen.getByRole('navigation', { name: 'Soru gezgini' });
  expect(within(gezgin).getByRole('button', { name: 'Soru 3, cevaplandı' })).toBeTruthy();
  expect(within(gezgin).getByRole('button', { name: 'Soru 4, boş' })).toBeTruthy();
});
test('Sınavı Bitir boş soru sayısını söyler; "Devam et" bitirmez', () => {
  const d = denemeOlustur(banka, 0);
  const { onBitir } = kur({ ...d, cevaplar: d.cevaplar.map((c, i) => (i < 3 ? 1 : c)) });
  fireEvent.click(screen.getByRole('button', { name: 'Sınavı Bitir' }));
  expect(screen.getByRole('dialog').textContent).toContain('47 soru boş');
  fireEvent.click(screen.getByRole('button', { name: 'Devam et' }));
  expect(onBitir).not.toHaveBeenCalled();
  expect(screen.queryByRole('dialog')).toBeNull();
});
test('onayda "Bitir" onBitir çağırır', () => {
  const { onBitir } = kur();
  fireEvent.click(screen.getByRole('button', { name: 'Sınavı Bitir' }));
  fireEvent.click(screen.getByRole('button', { name: 'Bitir' }));
  expect(onBitir).toHaveBeenCalledTimes(1);
});
test('süre dolunca onBitir bir kez çağrılır', () => {
  vi.useFakeTimers();
  try {
    let saat = 2_698_000;
    const { onBitir } = kur(denemeOlustur(banka, 0), () => saat);
    expect(screen.getByRole('timer').textContent).toContain('00:02');
    saat = 2_700_500;
    act(() => { vi.advanceTimersByTime(5000); });
    expect(onBitir).toHaveBeenCalledTimes(1);
  } finally {
    vi.useRealTimers();
  }
});
test('görselli soruda resim gösterilir', () => {
  const d = denemeOlustur(banka, 0);
  const gorselli = new Map(harita);
  gorselli.set(d.soruIdleri[0], { ...harita.get(d.soruIdleri[0])!, gorsel: 'isaret-dur.svg' });
  render(<DenemeEkrani deneme={d} harita={gorselli} onDegis={() => {}} onBitir={() => {}} simdi={() => 0} />);
  expect(screen.getByRole('img', { name: 'Soru görseli' }).getAttribute('src')).toBe('gorseller/isaret-dur.svg');
});
