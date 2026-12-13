# Ehliyet Deneme Sınavı Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Üyeliksiz, tarayıcıda çalışan, gerçek sınav düzeninde (50 soru / 45 dk) ehliyet denemesi çözdüren ve her denemenin sonucunu geçmişte tutan statik web uygulaması.

**Architecture:** Sunucusuz tek sayfa uygulama. Sınav mantığı (`src/sinav/`) arayüzden bağımsız saf fonksiyonlardır ve birim testlidir; ekranlar (`src/ekranlar/`) bu fonksiyonları ve `localStorage` deposunu kullanır. Sorular JSON dosyalarında, görseller proje içi SVG.

**Tech Stack:** React 18+, TypeScript, Vite, Vitest (+ jsdom, @testing-library/react). Ek çalışma zamanı bağımlılığı yok (yönlendirme elle, hash tabanlı).

**Spec:** `docs/superpowers/specs/2026-12-13-ehliyet-soru-cozme-design.md`

## Global Constraints

- 50 soru, 45 dakika, soru başı 2 puan, geçme notu 70 (≥70 geçti). Yanlış doğruyu götürmez.
- Kota: `trafik` 23, `ilkyardim` 12, `motor` 9, `adap` 6.
- Deneme sırasında doğru/yanlış gösterilmez; şık sırası karıştırılmaz.
- Üyelik, sunucu çağrısı, dış kaynaklı görsel/font/CDN yok. Tüm varlıklar pakette.
- Arayüz dili Türkçe; önce mobil düzen; durum yalnızca renkle anlatılmaz (ikon/metin eşlik eder).
- Vite `base: './'`; yönlendirme hash tabanlı (IIS'te Rewrite gerekmesin).
- Sorular özgün/yeniden yazılır veya MEB yayınlarından alınır; üçüncü taraf soru bankaları kelimesi kelimesine kopyalanmaz.
- Her task sonunda `npm test` ve `npm run build` temiz geçer; her task ayrı commit.

## Review Focus

1. `localStorage` içeriği bozuk/eski biçimde (elle değiştirilmiş, yarım JSON) → uygulama çökmez; bozuk anahtar yok sayılır, ana ekran açılır. (Task 3)
2. `localStorage` yazılamıyor (gizli sekme, kota dolu) → deneme bellekte sürer, kullanıcıya "geçmiş kaydedilemiyor" uyarısı görünür. (Task 3, 6)
3. Yarım deneme varken süre sekme kapalıyken dolmuş → açılışta otomatik bitirilir, geçmişe yazılır, sonuç gösterilir; kullanılan süre 45:00'ı aşmaz. (Task 2, 6)
4. Geçmiş kaydındaki soru kimliği bankada artık yok → inceleme "Soru artık mevcut değil" satırı gösterir, puan kayıttaki değerden okunur. (Task 2, 5)
5. Cihaz saati geri alınmış (kalan süre > 45 dk çıkıyor) → kalan süre 45:00 ile sınırlanır. (Task 2)

---

## Dosya Yapısı

```
index.html, package.json, vite.config.ts, tsconfig.json, README.md
public/gorseller/*.svg            trafik işaretleri, kavşak çizimleri
src/main.tsx, src/App.tsx         giriş + hash yönlendirme
src/stil.css                      tek stil dosyası (CSS değişkenleri, açık/koyu)
src/types.ts                      tüm paylaşılan tipler
src/data/sorular/{trafik,ilkyardim,motor,adap}.json
src/data/banka.ts                 JSON'ları birleştirir, doğrular
src/sinav/kurallar.ts             sabitler
src/sinav/olustur.ts              deneme oluşturma
src/sinav/sure.ts                 kalan süre
src/sinav/puanla.ts               puanlama → DenemeKaydi
src/sinav/depo.ts                 localStorage
src/ekranlar/AnaEkran.tsx, DenemeEkrani.tsx, SonucEkrani.tsx
src/**/*.test.ts(x)               testler kaynak dosyanın yanında
```

---

### Task 1: İskelet, tipler, kurallar, banka doğrulama

**Files:**
- Create: `package.json`, `vite.config.ts`, `tsconfig.json`, `index.html`, `src/main.tsx`, `src/App.tsx` (geçici "Ehliyet Deneme" başlığı), `src/types.ts`, `src/sinav/kurallar.ts`, `src/data/banka.ts`, `src/data/sorular/*.json` (her konuda tam kota kadar yer tutucu olmayan gerçek soru: 23/12/9/6 — Task 7 bunu büyütür)
- Test: `src/data/banka.test.ts`

**Interfaces — Produces:**

```ts
// src/types.ts
export type Konu = 'trafik' | 'ilkyardim' | 'motor' | 'adap';
export interface Soru { id: string; konu: Konu; metin: string; gorsel?: string;
  siklar: [string, string, string, string]; dogru: 0|1|2|3; aciklama: string; kaynak?: 'ozgun'|'meb'; }
export type Cevap = 0|1|2|3|null;
export interface AktifDeneme { id: string; soruIdleri: string[]; cevaplar: Cevap[];
  baslangic: number; bitis: number; /* epoch ms; bitis = baslangic + 45 dk */ }
export interface DenemeKaydi { id: string; tarih: number; sureSn: number;
  soruIdleri: string[]; cevaplar: Cevap[]; dogru: number; yanlis: number; bos: number;
  puan: number; gecti: boolean; konuDogru: Record<Konu, number>; }

// src/sinav/kurallar.ts
export const KOTA: Record<Konu, number> = { trafik: 23, ilkyardim: 12, motor: 9, adap: 6 };
export const KONU_SIRASI: Konu[] = ['ilkyardim', 'trafik', 'motor', 'adap'];
export const KONU_ADI: Record<Konu, string> = { trafik: 'Trafik ve Çevre',
  ilkyardim: 'İlk Yardım', motor: 'Araç Tekniği', adap: 'Trafik Adabı' };
export const SORU_SAYISI = 50; export const SURE_MS = 45 * 60 * 1000;
export const SORU_PUANI = 2; export const GECME_NOTU = 70;

// src/data/banka.ts
export function bankayiDogrula(sorular: Soru[]): string[]; // hata mesajları; boş = geçerli
export const BANKA: Soru[];                       // dört JSON birleşik
export const SORU_HARITASI: Map<string, Soru>;
```

Soru kimliği biçimi: `trf-001`, `ilk-001`, `mot-001`, `adp-001`. `gorsel` yalnızca dosya adıdır (`public/gorseller/` altında).

- [ ] **Step 1:** `npm create vite@latest . -- --template react-ts` (mevcut `docs/` ve `.gitignore` korunur), `npm i -D vitest jsdom @testing-library/react @testing-library/user-event`; `vite.config.ts`'e `base: './'` ve `test: { environment: 'jsdom' }`; `package.json`'a `"test": "vitest run"`. Şablonun örnek içerikleri (logo, sayaç, App.css) silinir.
- [ ] **Step 2: Failing test** — `src/data/banka.test.ts`:

```ts
const s = (o: Partial<Soru> = {}): Soru => ({ id: 'trf-001', konu: 'trafik', metin: 'm',
  siklar: ['a','b','c','d'], dogru: 0, aciklama: 'x', ...o });
test('geçerli banka hata vermez', () => expect(bankayiDogrula(BANKA)).toEqual([]));
test('yinelenen kimlik yakalanır', () =>
  expect(bankayiDogrula([s(), s()]).join()).toMatch(/trf-001/));
test('4 şık değilse hata', () =>
  expect(bankayiDogrula([s({ siklar: ['a','b','c'] as any })]).length).toBeGreaterThan(0));
test('dogru 0-3 dışında ise hata', () =>
  expect(bankayiDogrula([s({ dogru: 4 as any })]).length).toBeGreaterThan(0));
test('boş metin/açıklama hata', () =>
  expect(bankayiDogrula([s({ aciklama: ' ' })]).length).toBeGreaterThan(0));
test('kota altında soru varsa hata', () =>
  expect(bankayiDogrula([s()]).join()).toMatch(/ilkyardim/));
test('BANKA her konuda en az kota kadar soru içerir', () => {
  for (const k of KONU_SIRASI) expect(BANKA.filter(q => q.konu === k).length).toBeGreaterThanOrEqual(KOTA[k]);
});
test('gorsel alanı olan her soru public/gorseller altında var olan dosyayı gösterir', /* fs.existsSync ile */);
```

- [ ] **Step 3:** `npm test` → FAIL (modüller yok).
- [ ] **Step 4:** `types.ts`, `kurallar.ts`, `banka.ts` ve dört JSON dosyasını yaz. Sorular spec'in "Veri" bölümündeki kurallara göre özgün, açıklamalı.
- [ ] **Step 5:** `npm test` → PASS; `npm run build` → hatasız.
- [ ] **Step 6:** Commit: `iskelet, tipler, soru bankası doğrulama`.

### Task 2: Sınav mantığı — oluşturma, süre, puanlama

**Files:**
- Create: `src/sinav/olustur.ts`, `src/sinav/sure.ts`, `src/sinav/puanla.ts`
- Test: `src/sinav/olustur.test.ts`, `src/sinav/sure.test.ts`, `src/sinav/puanla.test.ts`

**Interfaces:**
- Consumes: Task 1 tipleri ve sabitleri.
- Produces:

```ts
export function denemeOlustur(banka: Soru[], simdi: number, rng?: () => number): AktifDeneme;
// Her konudan KOTA kadar rastgele (Fisher–Yates), KONU_SIRASI blok sırasıyla; cevaplar 50 × null;
// id = String(simdi); bitis = simdi + SURE_MS. Kota karşılanamıyorsa Error fırlatır.
export function kalanSaniye(d: AktifDeneme, simdi: number): number; // 0..2700, tam sayı (yukarı yuvarlanmış)
export function sureDolduMu(d: AktifDeneme, simdi: number): boolean;
export function puanla(d: AktifDeneme, harita: Map<string, Soru>, simdi: number): DenemeKaydi;
// sureSn = clamp(round((min(simdi, d.bitis) - d.baslangic)/1000), 0, 2700); tarih = min(simdi, d.bitis)
// haritada olmayan soru: doğru sayılmaz; cevap verilmişse yanlış, null ise boş sayılır.
export function sureyiBicimle(sn: number): string; // "38:12"
```

- [ ] **Step 1: Failing tests**

```ts
// olustur.test.ts
test('50 soru, konu kotaları ve blok sırası', () => {
  const d = denemeOlustur(BANKA, 1000);
  expect(d.soruIdleri).toHaveLength(50);
  const konular = d.soruIdleri.map(id => SORU_HARITASI.get(id)!.konu);
  expect(konular.slice(0, 12).every(k => k === 'ilkyardim')).toBe(true);
  expect(konular.slice(12, 35).every(k => k === 'trafik')).toBe(true);
  expect(konular.slice(35, 44).every(k => k === 'motor')).toBe(true);
  expect(konular.slice(44).every(k => k === 'adap')).toBe(true);
  expect(new Set(d.soruIdleri).size).toBe(50);
  expect(d.cevaplar).toEqual(Array(50).fill(null));
  expect(d.bitis - d.baslangic).toBe(45 * 60 * 1000);
});
test('aynı rng aynı denemeyi üretir; farklı rng farklı seçim', ...);
test('kota karşılanamazsa hata', () => expect(() => denemeOlustur([], 0)).toThrow());

// sure.test.ts
const d = { baslangic: 0, bitis: 2_700_000 } as AktifDeneme;
test.each([[0, 2700], [1, 2700], [1000, 2699], [2_700_000, 0], [9_999_999, 0], [-60_000, 2700]])
  ('kalanSaniye(%i) = %i', (t, beklenen) => expect(kalanSaniye(d, t)).toBe(beklenen));
test('sureDolduMu sınırda true', () => expect(sureDolduMu(d, 2_700_000)).toBe(true));
test('sureyiBicimle', () => { expect(sureyiBicimle(2292)).toBe('38:12'); expect(sureyiBicimle(5)).toBe('00:05'); });

// puanla.test.ts  — 50 soruluk sahte banka ile
test('35 doğru → 70 puan, geçti', ...);          // puan 70, gecti true
test('34 doğru → 68 puan, kaldı', ...);
test('doğru/yanlış/boş toplamı 50; yanlış puan götürmez', ...);
test('konuDogru konu başına doğru sayısını verir', ...);
test('süre aşılmışsa sureSn 2700 ve tarih = bitis', ...);
test('haritada olmayan soru: cevaplıysa yanlış, boşsa boş', ...);
```

- [ ] **Step 2:** `npm test` → FAIL.
- [ ] **Step 3:** Üç modülü yaz.
- [ ] **Step 4:** `npm test` → PASS.
- [ ] **Step 5:** Commit: `sınav mantığı: oluşturma, süre, puanlama`.

### Task 3: Depo (localStorage)

**Files:**
- Create: `src/sinav/depo.ts`
- Test: `src/sinav/depo.test.ts`

**Interfaces — Produces:**

```ts
export const ANAHTAR_AKTIF = 'ehliyet.aktifDeneme.v1';
export const ANAHTAR_GECMIS = 'ehliyet.gecmis.v1';
export function aktifOku(): AktifDeneme | null;
export function aktifYaz(d: AktifDeneme): boolean;     // false = yazılamadı
export function aktifSil(): void;
export function gecmisOku(): DenemeKaydi[];            // en yeni başta
export function gecmisEkle(k: DenemeKaydi): boolean;   // aynı id zaten varsa eklemez, true döner
export function gecmisTemizle(): void;
```

Okuma: `JSON.parse` hatası ya da biçim uyuşmazlığı (dizi değil, `soruIdleri`/`cevaplar` uzunluğu 50 değil, sayı alanları sayı değil) → `null` / geçersiz kayıtlar atlanır; hiçbir fonksiyon fırlatmaz.

- [ ] **Step 1: Failing tests**

```ts
test('aktif yaz-oku-sil döngüsü', ...);
test('bozuk JSON → aktifOku null, gecmisOku []', () => {
  localStorage.setItem(ANAHTAR_AKTIF, '{yarım'); localStorage.setItem(ANAHTAR_GECMIS, 'null');
  expect(aktifOku()).toBeNull(); expect(gecmisOku()).toEqual([]);
});
test('biçimi bozuk kayıt atlanır, sağlamlar kalır', ...);
test('gecmisEkle en yeniyi başa koyar; aynı id iki kez eklenmez', ...);
test('setItem fırlatırsa aktifYaz/gecmisEkle false döner, fırlatmaz', () => {
  vi.spyOn(Storage.prototype, 'setItem').mockImplementation(() => { throw new Error('quota'); });
  expect(aktifYaz(ornek)).toBe(false);
});
```

- [ ] **Step 2:** FAIL gör → **Step 3:** yaz → **Step 4:** PASS → **Step 5:** Commit: `tarayıcı deposu`.

### Task 4: Deneme ekranı

**Files:**
- Create: `src/ekranlar/DenemeEkrani.tsx`, `src/stil.css` (temel düzen + deneme ekranı)
- Test: `src/ekranlar/DenemeEkrani.test.tsx`

**Interfaces:**
- Consumes: `AktifDeneme`, `SORU_HARITASI`, `kalanSaniye`, `sureDolduMu`, `sureyiBicimle`, `KONU_ADI`.
- Produces:

```ts
export function DenemeEkrani(props: {
  deneme: AktifDeneme;
  onDegis: (d: AktifDeneme) => void;   // her cevap değişiminde yeni nesne
  onBitir: () => void;                 // kullanıcı onayladı ya da süre doldu
  simdi?: () => number;                // test için; varsayılan Date.now
}): JSX.Element;
```

Davranış: spec "Deneme ekranı". Bulunulan soru indeksi bileşen içi durumdur. Seçili şıkka tekrar basmak cevabı siler (boş bırakma). Süre her saniye güncellenir; son 5 dakikada süre göstergesi vurgulanır ve `aria-live="polite"` ile bir kez "Son 5 dakika" duyurulur. Şıklar `radio` rolünde, klavye ile seçilebilir. "Sınavı Bitir" → onay kutusu: "N soru boş. Sınavı bitirmek istiyor musun?" (N=0 ise "Tüm soruları cevapladın. ...") — düğmeler "Bitir" / "Devam et". Görsel: `<img src={'gorseller/' + gorsel} alt="Soru görseli">`.

- [ ] **Step 1: Failing tests**

```tsx
test('ilk soru, "Soru 1/50" ve konu etiketi görünür', ...);
test('şık seçilince onDegis cevaplar[0]=1 ile çağrılır; doğru/yanlış bilgisi DOM’da yok', ...);
test('seçili şıkka tekrar basınca cevap null olur', ...);
test('Sonraki/Önceki ve gezgindeki "17" düğmesi ilgili soruya götürür; ilk soruda Önceki, son soruda Sonraki devre dışı', ...);
test('gezgin cevaplanmış soruyu aria-label "Soru 3, cevaplandı" ile işaretler', ...);
test('Sınavı Bitir onayı boş sayısını söyler; "Devam et" onBitir çağırmaz, "Bitir" çağırır', ...);
test('süre dolunca onBitir bir kez çağrılır', ...);   // vi.useFakeTimers + simdi
```

- [ ] **Step 2:** FAIL → **Step 3:** yaz → **Step 4:** PASS → **Step 5:** Commit: `deneme ekranı`.

### Task 5: Sonuç ve inceleme ekranı

**Files:**
- Create: `src/ekranlar/SonucEkrani.tsx`; Modify: `src/stil.css`
- Test: `src/ekranlar/SonucEkrani.test.tsx`

**Interfaces — Produces:**

```ts
export function SonucEkrani(props: { kayit: DenemeKaydi; onYeniDeneme: () => void; onAnaEkran: () => void }): JSX.Element;
```

İçerik: spec "Sonuç ekranı". Puan büyük; "Geçti"/"Kaldı" metin + ikon; D/Y/B; "Süre: mm:ss"; konu tablosu (`KONU_SIRASI` sırasıyla "İlk Yardım 10 / 12"); inceleme listesi — her soruda numara, metin, görsel, dört şık; doğru şık "✓ Doğru cevap", kullanıcının yanlış şıkkı "✗ Senin cevabın", boşsa "Boş bırakıldı"; altında açıklama. Onay kutusu "Yalnızca yanlışlar ve boşlar". Bankada olmayan soru: "Soru N — Soru artık mevcut değil."

- [ ] **Step 1: Failing tests**

```tsx
test('puan 70 → "Geçti"; puan 68 → "Kaldı"', ...);
test('D/Y/B ve süre "38:12" biçiminde görünür', ...);
test('konu tablosu "İlk Yardım" satırında "10 / 12" gösterir', ...);
test('yanlış cevaplanan soruda hem "Senin cevabın" hem "Doğru cevap" ve açıklama görünür', ...);
test('filtre açılınca yalnızca yanlış ve boş sorular listelenir', ...);
test('bankada olmayan kimlik "Soru artık mevcut değil" gösterir ve çökmez', ...);
```

- [ ] **Step 2–5:** FAIL → yaz → PASS → Commit: `sonuç ve inceleme ekranı`.

### Task 6: Ana ekran, geçmiş, yönlendirme, uçtan uca akış

**Files:**
- Create: `src/ekranlar/AnaEkran.tsx`; Modify: `src/App.tsx`, `src/main.tsx`, `src/stil.css`, `index.html` (`lang="tr"`, başlık "Ehliyet Deneme Sınavı", viewport)
- Test: `src/ekranlar/AnaEkran.test.tsx`, `src/App.test.tsx`

**Interfaces — Produces:**

```ts
export function AnaEkran(props: { gecmis: DenemeKaydi[]; yarimVar: boolean;
  onBasla: () => void; onDevam: () => void; onKayitAc: (id: string) => void; onTemizle: () => void }): JSX.Element;
```

Rotalar (hash): `#/` ana ekran, `#/deneme` aktif deneme, `#/sonuc/<id>` kayıt. Bilinmeyen rota ya da bulunamayan kayıt → `#/`. `#/deneme` aktif deneme yokken → `#/`.

`App` kuralları:
- Açılışta `aktifOku()`; varsa ve `sureDolduMu` ise: `puanla` → `gecmisEkle` → `aktifSil` → `#/sonuc/<id>`.
- "Denemeye Başla": yarım deneme varsa onay ister ("Yarım kalan deneme silinecek. Yeni denemeye başlansın mı?"); `denemeOlustur(BANKA, Date.now())` → `aktifYaz` → `#/deneme`.
- `onDegis`: durum güncellenir + `aktifYaz`. `onBitir`: `puanla` → `gecmisEkle` → `aktifSil` → `#/sonuc/<id>`.
- `aktifYaz`/`gecmisEkle` false dönerse üstte kalıcı uyarı: "Tarayıcı kayıt yapamıyor; geçmiş bu sekme kapanınca kaybolur." Deneme ve sonuç bellekten çalışmaya devam eder.
- Geçmiş satırı: `tr-TR` tarih-saat, puan, Geçti/Kaldı, "D 38 · Y 9 · B 3". Boşsa: "Henüz deneme çözmedin." "Geçmişi temizle" onaylıdır.

- [ ] **Step 1: Failing tests**

```tsx
// AnaEkran.test.tsx
test('geçmiş boşken boş durum metni; "Devam Et" yalnızca yarimVar iken', ...);
test('geçmiş satırı puan, Geçti/Kaldı ve D/Y/B gösterir; tıklanınca onKayitAc(id)', ...);
test('Geçmişi temizle onay ister', ...);
// App.test.tsx
test('başla → bir şık seç → bitir → sonuç ekranı; ana ekranda geçmişte 1 kayıt', ...);
test('yarım deneme localStorage’dayken açılışta "Devam Et" görünür ve seçili cevap korunur', ...);
test('süresi dolmuş yarım deneme açılışta sonuca dönüşür, geçmişe bir kez yazılır', ...);
test('bozuk localStorage ile açılış ana ekranı gösterir', ...);
test('setItem fırlatırken deneme çözülüp bitirilebilir ve uyarı görünür', ...);
test('#/sonuc/yok → ana ekrana düşer', ...);
```

- [ ] **Step 2–4:** FAIL → yaz → PASS; `npm run build` temiz.
- [ ] **Step 5:** `npm run dev` ile elle kontrol: 375 px genişlikte deneme başlat, birkaç cevap, yenile (devam ediyor mu), bitir, geçmişten aç; koyu temada tekrar bak.
- [ ] **Step 6:** Commit: `ana ekran, geçmiş, yönlendirme`.

### Task 7: Soru bankasını büyütme ve görseller

**Files:**
- Modify: `src/data/sorular/*.json`; Create: `public/gorseller/*.svg`
- Test: `src/data/banka.test.ts` (ek)

Hedef: toplam ≥ 500 soru — `trafik` ≥ 230, `ilkyardim` ≥ 120, `motor` ≥ 90, `adap` ≥ 60; `trafik` sorularının ≥ 40'ı görselli. Önce internette MEB kaynakları ve güncel örnek sorular incelenir (konu dağılımı, tarz, güncel değerler); sorular buna göre yazılır, MEB'in yayımladığı sorular `kaynak: "meb"` ile alınabilir; üçüncü taraf bankaları kelimesi kelimesine kopyalanmaz. SVG'ler elle çizilir (standart işaret biçimleri: üçgen tehlike, yuvarlak yasak/mecburiyet, sekizgen DUR vb.), `viewBox`'lı, ≤ 5 KB, dış referanssız.

İçerik kuralları: her soruda tek tartışmasız doğru; çeldiriciler makul; açıklama 1–2 cümle ve doğru şıkkın neden doğru olduğunu söyler; sayı içeren kurallarda (hız sınırı, takip mesafesi, promil, ilk yardım oranları) yürürlükteki değer kullanılır ve emin olunamayan değer soruya konmaz; aynı bilgi iki soruda aynı kalıpla sorulmaz; doğru şık konumları A–D arasında dengeli (hiçbir harf %35'i aşmaz).

- [ ] **Step 1: Failing tests (ek)**

```ts
test('banka büyüklüğü', () => { /* konu başına 230/120/90/60 alt sınırları */ });
test('en az 40 görselli trafik sorusu', ...);
test('doğru şık dağılımı: hiçbir konum %35’i aşmaz', ...);
test('aynı metinli iki soru yok (boşluk/büyük-küçük harf yok sayılarak)', ...);
test('SVG dosyaları dış kaynak (http, href=) içermez', ...);
```

- [ ] **Step 2:** FAIL → **Step 3:** soruları ve SVG'leri yaz (konu konu; her konu sonunda `npm test`).
- [ ] **Step 4:** Cevap anahtarı gözden geçirmesi: her konu dosyası baştan okunur, her soruda `dogru` indeksi ile açıklama metninin aynı şıkkı gösterdiği teyit edilir; şüpheli sorular çıkarılır.
- [ ] **Step 5:** PASS; uygulamada görselli bir soruya elle bak.
- [ ] **Step 6:** Commit: `soru bankası: 500+ soru ve işaret görselleri`.

### Task 8: README ve yayın paketi

**Files:**
- Create: `README.md`

İçerik: ne olduğu (2 cümle); `npm install`, `npm run dev`, `npm test`, `npm run build`; **IIS'e kurulum** — `dist/` içeriğini site/alt klasöre kopyala, uygulama havuzu gerekmez (statik), `.json` ve `.svg` MIME türleri IIS'te varsayılan olarak tanımlı, URL Rewrite gerekmez; **soru ekleme** — JSON biçimi, kimlik kuralı, görsel koyma yeri, `npm test`'in bankayı doğruladığı; sorumluluk notu: sorular özgün çalışma sorularıdır, resmî sınav sorusu değildir.

- [ ] **Step 1:** README'yi yaz.
- [ ] **Step 2:** `npm run build`, ardından `npx vite preview` ile `dist/`'i aç ve bir denemeyi baştan sona çöz; `dist/`'i bir alt klasör yolundan sunarak (`npx serve` ile üst klasörden) varlıkların göreli yüklenip yüklenmediğini doğrula.
- [ ] **Step 3:** Commit + `git push`.
