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

test('geçersiz rota adres çubuğunda da #/ olarak düzeltilir', async () => {
  ac();
  await git('#/olmayan');
  expect(window.location.hash).toBe('#/');
});
test('aktif deneme yokken #/deneme geçmişe yeni kayıt eklemeden düzeltilir (geri tuşu tuzağı yok)', async () => {
  ac();
  const once = window.history.length;
  await git('#/deneme');
  expect(window.location.hash).toBe('#/');
  expect(window.history.length).toBe(once + 1);
});
test('bozuk kodlanmış adresle açılış ana ekranı gösterir', () => {
  window.location.hash = '#/sonuc/%';
  ac();
  expect(screen.getByRole('button', { name: 'Denemeye Başla' })).toBeTruthy();
});
test('deneme başka sekmede bitirilince bu sekme güncellenir', async () => {
  ac();
  tikla('Denemeye Başla');
  const baska = aktifOku()!;
  localStorage.removeItem(ANAHTAR_AKTIF);
  localStorage.setItem(ANAHTAR_GECMIS, JSON.stringify([{
    id: baska.id, tarih: Date.now(), sureSn: 10, soruIdleri: baska.soruIdleri, cevaplar: baska.cevaplar,
    dogru: 0, yanlis: 0, bos: 50, puan: 0, gecti: false, konuDogru: { trafik: 0, ilkyardim: 0, motor: 0, adap: 0 },
  }]));
  await act(async () => { window.dispatchEvent(new StorageEvent('storage', { key: ANAHTAR_AKTIF })); });
  expect(screen.queryByText('Soru 1/50')).toBeNull();
  expect(screen.queryByRole('button', { name: /Devam Et/ })).toBeNull();
  expect(screen.getAllByRole('button', { name: /puan/ })).toHaveLength(1);
});
test('başka sekmede bitirilmiş deneme, burada cevap verilince yeniden canlanmaz', () => {
  ac();
  tikla('Denemeye Başla');
  localStorage.removeItem(ANAHTAR_AKTIF);
  fireEvent.click(screen.getByRole('radio', { name: /^B\b/ }));
  expect(aktifOku()).toBeNull();
  expect(screen.queryByText('Soru 1/50')).toBeNull();
});
test('yarım deneme varken onaylanırsa yeni deneme başlar', () => {
  aktifYaz(denemeOlustur(banka, Date.now() - 60_000));
  ac();
  const eskiId = aktifOku()!.id;
  tikla('Denemeye Başla');
  tikla('Başla');
  expect(screen.getByText('Soru 1/50')).toBeTruthy();
  expect(aktifOku()!.id).not.toBe(eskiId);
});

test('varsayılan tema açıktır', () => {
  ac();
  expect(document.documentElement.dataset.tema).toBe('acik');
  expect(screen.getByRole('button', { name: 'Koyu tema' })).toBeTruthy();
});
test('koyu tema düğmeyle seçilir ve geri alınır', () => {
  ac();
  tikla('Koyu tema');
  expect(document.documentElement.dataset.tema).toBe('koyu');
  tikla('Açık tema');
  expect(document.documentElement.dataset.tema).toBe('acik');
});
test('seçilen tema yeniden açılışta hatırlanır', () => {
  const ilk = ac();
  tikla('Koyu tema');
  ilk.unmount();
  ac();
  expect(document.documentElement.dataset.tema).toBe('koyu');
  expect(screen.getByRole('button', { name: 'Açık tema' })).toBeTruthy();
});
test('tema deneme sırasında da değiştirilebilir', () => {
  ac();
  tikla('Denemeye Başla');
  tikla('Koyu tema');
  expect(document.documentElement.dataset.tema).toBe('koyu');
  expect(screen.getByText('Soru 1/50')).toBeTruthy();
});
