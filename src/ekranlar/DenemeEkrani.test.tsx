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

test('onay kapatılınca odak "Sınavı Bitir" düğmesine döner', () => {
  kur();
  const dugme = screen.getByRole('button', { name: 'Sınavı Bitir' });
  dugme.focus();
  fireEvent.click(dugme);
  expect(screen.getByRole('dialog').contains(document.activeElement)).toBe(true);
  fireEvent.keyDown(document, { key: 'Escape' });
  expect(screen.queryByRole('dialog')).toBeNull();
  expect(document.activeElement).toBe(dugme);
});
test('onay kutusunda Tab odağı kutunun içinde tutar', () => {
  kur();
  fireEvent.click(screen.getByRole('button', { name: 'Sınavı Bitir' }));
  const ilk = screen.getByRole('button', { name: 'Devam et' });
  const son = screen.getByRole('button', { name: 'Bitir' });
  son.focus();
  fireEvent.keyDown(document, { key: 'Tab' });
  expect(document.activeElement).toBe(ilk);
  fireEvent.keyDown(document, { key: 'Tab', shiftKey: true });
  expect(document.activeElement).toBe(son);
});
test('onay kutusu açıklamasıyla ilişkilendirilir', () => {
  kur();
  fireEvent.click(screen.getByRole('button', { name: 'Sınavı Bitir' }));
  const kutu = screen.getByRole('dialog');
  expect(document.getElementById(kutu.getAttribute('aria-describedby')!)!.textContent).toContain('50 soru boş');
});
test('soru değişince odak yeni soruya taşınır', () => {
  kur();
  fireEvent.click(screen.getByRole('button', { name: /^Soru 17/ }));
  expect(document.activeElement).toBe(screen.getByRole('region', { name: 'Soru 17' }));
});
test('son 5 dakikada süre göstergesi yazıyla da uyarır', () => {
  kur(denemeOlustur(banka, 0), () => 2_500_000);
  expect(screen.getByRole('timer').textContent).toContain('Son 5 dk');
});
test('5 dakikadan fazla varken süre uyarısı yoktur', () => {
  kur();
  expect(screen.getByRole('timer').textContent).not.toContain('Son 5 dk');
});

test('ilerleme çubuğu cevaplanan soru sayısını bildirir', () => {
  const d = denemeOlustur(banka, 0);
  kur({ ...d, cevaplar: d.cevaplar.map((c, i) => (i < 7 ? 1 : c)) });
  const cubuk = screen.getByRole('progressbar', { name: 'Cevaplanan soru' });
  expect(cubuk.getAttribute('aria-valuenow')).toBe('7');
  expect(cubuk.getAttribute('aria-valuemax')).toBe('50');
});

const cevapli = (cevaplar: Record<number, 0 | 1 | 2 | 3>) => {
  const d = denemeOlustur(banka, 0);
  return { ...d, cevaplar: d.cevaplar.map((c, i) => (i in cevaplar ? cevaplar[i] : c)) };
};
const sikSatiri = (harf: string) => sik(harf).closest('label')!;

test('cevaplanmamış soruda doğru cevap ve açıklama görünmez', () => {
  kur();
  expect(screen.queryByText(/Doğru cevap|Senin cevabın|Açıklama/)).toBeNull();
});
test('doğru cevap verilince şık doğru olarak işaretlenir ve açıklama görünür', () => {
  const { deneme } = kur(cevapli({ 0: 1 }));
  expect(sikSatiri('B').textContent).toContain('✓ Doğru cevap');
  expect(sikSatiri('B').className).toContain('dogru');
  expect(screen.queryByText(/Senin cevabın/)).toBeNull();
  expect(screen.getByText(new RegExp(`Açıklama ${deneme.soruIdleri[0]}`))).toBeTruthy();
});
test('yanlış cevap verilince seçilen şık yanlış, doğru şık doğru olarak gösterilir', () => {
  kur(cevapli({ 0: 3 }));
  expect(sikSatiri('D').textContent).toContain('✗ Senin cevabın');
  expect(sikSatiri('D').className).toContain('yanlis');
  expect(sikSatiri('B').textContent).toContain('✓ Doğru cevap');
  expect(sikSatiri('B').className).toContain('dogru');
  expect(sikSatiri('A').className).not.toMatch(/dogru|yanlis/);
});
test('cevaplanan soru kilitlenir; başka şık seçilemez', () => {
  const { onDegis } = kur(cevapli({ 0: 3 }));
  expect((sik('A') as HTMLInputElement).disabled).toBe(true);
  fireEvent.click(sik('A'));
  fireEvent.click(sik('D'));
  expect(onDegis).not.toHaveBeenCalled();
  expect(screen.queryByRole('button', { name: 'Cevabı sil' })).toBeNull();
});
test('üstteki sayaç doğru, yanlış ve boş sayılarını gösterir', () => {
  kur(cevapli({ 0: 1, 1: 1, 2: 0 }));
  const sayac = screen.getByRole('list', { name: 'Durum' });
  expect(sayac.textContent).toMatch(/Doğru\s*2/);
  expect(sayac.textContent).toMatch(/Yanlış\s*1/);
  expect(sayac.textContent).toMatch(/Boş\s*47/);
});
test('gezgin doğru, yanlış ve boş soruyu adıyla ve işaretiyle ayırt eder', () => {
  kur(cevapli({ 0: 1, 2: 0 }));
  const gezgin = screen.getByRole('navigation', { name: 'Soru gezgini' });
  expect(within(gezgin).getByRole('button', { name: 'Soru 1, doğru' }).textContent).toContain('✓');
  expect(within(gezgin).getByRole('button', { name: 'Soru 3, yanlış' }).textContent).toContain('✗');
  expect(within(gezgin).getByRole('button', { name: 'Soru 2, boş' }).textContent).not.toMatch(/[✓✗]/);
});
