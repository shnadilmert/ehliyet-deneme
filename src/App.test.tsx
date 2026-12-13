import { act, fireEvent, render, screen } from '@testing-library/react';
import { expect, test, vi } from 'vitest';
import { sahteBanka } from './test/sahteBanka';
import { denemeOlustur } from './sinav/olustur';
import { ANAHTAR_AKTIF, ANAHTAR_GECMIS, aktifOku, aktifYaz, gecmisOku } from './sinav/depo';
import { App } from './App';

const banka = sahteBanka();
const ac = () => render(<App banka={banka} />);
const tikla = (ad: string | RegExp) => fireEvent.click(screen.getByRole('button', { name: ad }));
async function git(hash: string) {
  await act(async () => {
    window.location.hash = hash;
    window.dispatchEvent(new HashChangeEvent('hashchange'));
  });
}

test('başla → cevapla → bitir → sonuç; ana ekranda geçmişte bir kayıt', () => {
  ac();
  tikla('Denemeye Başla');
  expect(screen.getByText('Soru 1/50')).toBeTruthy();
  fireEvent.click(screen.getByRole('radio', { name: /^B\b/ }));
  tikla('Sınavı Bitir');
  tikla('Bitir');
  expect(screen.getByText(/Kaldı/)).toBeTruthy();
  expect(screen.getByRole('list', { name: 'Özet' }).textContent).toMatch(/Doğru\s*1/);
  expect(aktifOku()).toBeNull();
  expect(gecmisOku()).toHaveLength(1);
  tikla('Ana Ekran');
  expect(screen.getAllByRole('button', { name: /puan/ })).toHaveLength(1);
});
test('cevaplar anında kaydedilir ve yeniden açılışta "Devam Et" ile korunur', () => {
  const ilk = ac();
  tikla('Denemeye Başla');
  fireEvent.click(screen.getByRole('radio', { name: /^C\b/ }));
  expect(aktifOku()!.cevaplar[0]).toBe(2);
  ilk.unmount();
  window.location.hash = '';
  ac();
  tikla(/Devam Et/);
  expect((screen.getByRole('radio', { name: /^C\b/ }) as HTMLInputElement).checked).toBe(true);
});
test('yarım deneme varken yeni deneme onay ister', () => {
  aktifYaz(denemeOlustur(banka, Date.now()));
  ac();
  const eskiId = aktifOku()!.id;
  tikla('Denemeye Başla');
  expect(screen.getByRole('dialog').textContent).toContain('Yarım kalan deneme silinecek');
  tikla('Vazgeç');
  expect(aktifOku()!.id).toBe(eskiId);
  expect(screen.queryByText('Soru 1/50')).toBeNull();
});
test('süresi dolmuş yarım deneme açılışta sonuca dönüşür ve geçmişe bir kez yazılır', () => {
  const d = denemeOlustur(banka, Date.now() - 3 * 60 * 60 * 1000);
  aktifYaz({ ...d, cevaplar: d.cevaplar.map((c, i) => (i < 4 ? 1 : c)) });
  ac();
  expect(screen.getByRole('list', { name: 'Özet' }).textContent).toMatch(/Doğru\s*4/);
  expect(screen.getByRole('list', { name: 'Özet' }).textContent).toMatch(/Süre\s*45:00/);
  expect(aktifOku()).toBeNull();
  expect(gecmisOku()).toHaveLength(1);
});
test('bozuk localStorage ile açılış ana ekranı gösterir', () => {
  localStorage.setItem(ANAHTAR_AKTIF, '{bozuk');
  localStorage.setItem(ANAHTAR_GECMIS, '[1, "x", {}]');
  ac();
  expect(screen.getByRole('button', { name: 'Denemeye Başla' })).toBeTruthy();
  expect(screen.getByText('Henüz deneme çözmedin.')).toBeTruthy();
});
test('tarayıcı kaydedemezken deneme çözülüp bitirilebilir ve uyarı görünür', () => {
  vi.spyOn(Storage.prototype, 'setItem').mockImplementation(() => { throw new Error('quota'); });
  ac();
  tikla('Denemeye Başla');
  expect(screen.getByRole('alert').textContent).toContain('Tarayıcı kayıt yapamıyor');
  fireEvent.click(screen.getByRole('radio', { name: /^B\b/ }));
  tikla('Sınavı Bitir');
  tikla('Bitir');
  expect(screen.getByRole('list', { name: 'Özet' }).textContent).toMatch(/Doğru\s*1/);
  tikla('Ana Ekran');
  expect(screen.getAllByRole('button', { name: /puan/ })).toHaveLength(1);
});
test('bilinmeyen kayıt ya da rota ana ekrana düşer', async () => {
  ac();
  await git('#/sonuc/yok');
  expect(screen.getByRole('button', { name: 'Denemeye Başla' })).toBeTruthy();
  await git('#/olmayan');
  expect(screen.getByRole('button', { name: 'Denemeye Başla' })).toBeTruthy();
});
test('aktif deneme yokken #/deneme ana ekrana düşer', async () => {
  ac();
  await git('#/deneme');
  expect(screen.getByRole('button', { name: 'Denemeye Başla' })).toBeTruthy();
});
test('geçmişi temizle kayıtları siler', () => {
  ac();
  tikla('Denemeye Başla');
  tikla('Sınavı Bitir');
  tikla('Bitir');
  tikla('Ana Ekran');
  tikla('Geçmişi temizle');
  tikla('Temizle');
  expect(screen.getByText('Henüz deneme çözmedin.')).toBeTruthy();
  expect(gecmisOku()).toEqual([]);
});
