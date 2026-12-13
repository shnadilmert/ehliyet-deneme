# Ehliyet Deneme Sınavı Web Uygulaması — Tasarım

Tarih: 2026-12-13
Konum: `P:\adilmert\ehliyet` (yeni, bağımsız proje)

## Amaç ve neden

Ehliyet yazılı sınavına hazırlanan birinin tarayıcıda deneme sınavı çözmesi ve
her denemenin sonucunu (doğru / yanlış / boş, puan) sonradan görebilmesi.
Kullanıcının isteği: üyelik yok, sade, "deneme gibi" bir soru çözme deneyimi.

## Hedefler

- Gerçek sınav düzeninde deneme: 50 soru, 45 dakika, her soru 2 puan, geçme notu 70.
- Soru dağılımı: Trafik ve Çevre 23, İlk Yardım 12, Araç Tekniği (Motor) 9, Trafik Adabı 6.
- Deneme bitince sonuç: puan, geçti/kaldı, doğru/yanlış/boş sayıları, konu bazında
  doğru sayısı, soru soru inceleme (verilen cevap, doğru cevap, kısa açıklama).
- Geçmiş: çözülen her deneme (oturum) kaydedilir; liste halinde tarih, puan,
  doğru/yanlış/boş görünür; bir kayda tıklanınca o denemenin incelemesi açılır.
- Telefonda rahat kullanım (önce mobil düzen).

## Hedef dışı

- Üyelik, giriş, sunucu, veritabanı.
- Konu konu çalışma modu, "yanlışlarım" tekrar modu, istatistik grafikleri.
- Yönetim paneli / arayüzden soru ekleme.
- Cihazlar arası eşitleme.

## Kaçınılacaklar (anti-hedef)

- Başka sitelerin soru bankalarını kelimesi kelimesine toplu kopyalamak.
- Sayfa yenilenince devam eden denemenin kaybolması.
- Yanlış cevap anahtarı: her sorunun doğru cevabı ve açıklaması tutarlı olmalı.

## Yaklaşımlar

1. **Sunucusuz tek sayfa uygulama (React + Vite + TypeScript)** — SEÇİLDİ.
   Sorular veri dosyasında, geçmiş tarayıcıda. Ekranlar düzenli ayrılır, soru
   eklemek kolay, statik olarak her yere konabilir. Bedeli: küçük bir derleme adımı.
2. Tek HTML dosyası, düz JavaScript. Kurulumsuz; ama zamanlayıcı + geçmiş +
   inceleme ekranlarıyla dağınıklaşır, soru verisini ayrı tutmak zorlaşır.
3. Sunuculu uygulama (API + veritabanı). Üyelik olmadığı için gereksiz yük.

Kullanıcı "nasıl"ı bana bıraktı; 1. yol benim kararım.

## Ekranlar ve akış

```
Ana ekran
 ├─ [Denemeye Başla]  → Deneme ekranı → Sonuç ekranı → İnceleme
 ├─ [Devam Et]        (yarım kalmış deneme varsa görünür)
 └─ Geçmiş listesi    → kayda tıkla → Sonuç ekranı (o denemenin)
```

**Ana ekran:** "Denemeye Başla" düğmesi; yarım deneme varsa "Devam Et";
altında geçmiş listesi (en yeni üstte): tarih-saat, puan, Geçti/Kaldı etiketi,
D/Y/B sayıları. Geçmiş boşsa kısa bir boş durum metni. "Geçmişi temizle"
(onay sorarak).

**Deneme ekranı:**
```
┌─────────────────────────────────┐
│ Soru 7/50            ⏱ 38:12   │
│ [Trafik ve Çevre]               │
│ Soru metni ...                  │
│ (varsa görsel)                  │
│ ( ) A ...                       │
│ (•) B ...                       │
│ ( ) C ...                       │
│ ( ) D ...                       │
│ [◀ Önceki]  [Sonraki ▶]         │
│ Soru gezgini: 1 2 3 ... 50      │
│ [Sınavı Bitir]                  │
└─────────────────────────────────┘
```
- (2026-12-13 kullanıcı kararıyla değişti) Cevap verilince anında gösterilir: doğru şık
  yeşil, yanlış seçilen şık kırmızı, açıklama görünür; cevaplanan soru kilitlenir.
  Üstte doğru / yanlış / boş sayacı durur.
- Soru boş bırakılabilir, sorular arasında serbest gezilir; verilen cevap değiştirilemez.
- Soru gezgininde cevaplanan / boş / bulunulan soru ayırt edilir.
- "Sınavı Bitir" onay sorar (kaç boş soru kaldığını söyler). Süre bitince
  otomatik biter.
- Sayfa yenilenir/kapatılırsa deneme kaldığı yerden devam eder; kalan süre
  bitiş zamanına göre hesaplanır (sekme kapalıyken de süre akar; süre
  dolmuşsa açılışta deneme otomatik bitirilip sonuç gösterilir).

**Sonuç ekranı:** puan (doğru × 2), Geçti (≥70) / Kaldı, D/Y/B sayıları,
kullanılan süre, konu bazında "doğru / toplam" tablosu, altında soru soru
inceleme: her soruda verilen cevap, doğru cevap (renk + ikon ile, yalnızca
renge dayanmadan) ve kısa açıklama. "Yalnızca yanlışlar ve boşlar" filtresi.
"Yeni Deneme" ve "Ana Ekran" düğmeleri.
(2026-12-13 kullanıcı kararı: incelemede yalnızca çözülen sorular listelenir; boş
bırakılanlar yalnızca sayıyla bildirilir, filtre "Yalnızca yanlışlar" olur.)

## Kurallar

- Bir deneme oluşturulurken her konudan, o konunun kotası kadar soru rastgele
  seçilir; sıralama konu bloklarıyla (İlk Yardım → Trafik → Motor → Adap)
  veya karışık olması inşa edene bırakıldı; şıkların sırası karıştırılmaz
  (açıklamalar şık harfine atıf yapabilir).
- Yanlış cevap doğruyu götürmez. Puan = doğru sayısı × 2.
- Geçmişe yalnızca bitmiş denemeler yazılır.
- Geçmiş kaydı, soru bankası sonradan değişse de incelenebilsin diye
  soruların kimliklerini ve verilen cevapları tutar; bankadan silinmiş bir
  soru incelemede "soru artık mevcut değil" diye gösterilir.

## Veri

**Soru bankası** — `src/data/questions.json` (ya da konu başına ayrı dosya):
```
{ id, konu: "trafik" | "ilkyardim" | "motor" | "adap",
  metin, gorsel?: "dosya-adi.svg", siklar: [A, B, C, D],
  dogru: 0..3, aciklama }
```
- Soru kaynağı (kullanıcı kararı, 2026-12-13): "hepsi" — yüzlerce soru.
  MEB'in yayımladığı sorular alınabilir; internetteki güncel örnekler konu ve
  tarz için incelenir ve sorular buna göre yeniden/özgün yazılır. Başka
  sitelerin soru bankaları kelimesi kelimesine toplu kopyalanmaz (benim
  sınırım). İlk sürümde en az 500 soru (trafik 230, ilk yardım 120, motor 90,
  adap 60 — on örtüşmesiz deneme). Her soruda isteğe bağlı `kaynak` alanı
  ("ozgun" | "meb") tutulur.
- Görselli sorular: trafik işaretleri ve basit kavşak çizimleri proje içinde
  SVG olarak çizilir; dışarıdan görsel alınmaz. İlk sürümde trafik
  sorularının en az ~40'ı görselli.
- Açılışta bankayı doğrulayan bir kontrol/test: kimlikler tekil, 4 şık,
  `dogru` 0–3 aralığında, her konuda kota kadar soru var.

**Tarayıcıda saklanan** (`localStorage`, benim kararım: "oturum bazında
geçmiş"i, her deneme oturumunun kalıcı kaydı olarak yorumladım; tarayıcı
kapanınca silinmez):
- `aktifDeneme`: soru kimlikleri, verilen cevaplar, başlangıç ve bitiş zamanı.
- `gecmis`: bitmiş denemeler listesi (tarih, süre, soru kimlikleri, cevaplar,
  puan, D/Y/B, konu bazında doğru sayıları).

## Teknik (benim kararlarım)

- React + TypeScript + Vite; sunucu yok, statik çıktı.
- Sayfa geçişleri için hafif bir yönlendirme (hash tabanlı — statik
  barındırmada ek ayar gerektirmesin).
- Sınav mantığı (soru seçimi, puanlama, süre, saklama) arayüzden ayrı, saf
  fonksiyonlar olarak yazılır ve birim testleri (Vitest) ile doğrulanır.
- Arayüz dili Türkçe. Sade, okunaklı, büyük dokunma alanlı tasarım;
  açık/koyu tema sistem tercihine uyar.
- Yayın hedefi: kullanıcının Windows sunucusu (IIS). `npm run build`
  çıktısı (`dist/`) statik site olarak IIS'e kopyalanır; sunucuda Node ya da
  veritabanı gerekmez. Hash tabanlı yönlendirme sayesinde URL Rewrite ayarı
  gerekmez; alt klasörde de çalışsın diye Vite `base` göreli (`./`) tutulur.
  Projeye kısa bir IIS kurulum notu (README) eklenir. Sunucuya kopyalama
  işini kullanıcı yapar.

## İnşa edene bırakılanlar

- Bileşen ve dosya düzeni, stil yöntemi (düz CSS / CSS modülleri).
- Soruların denemedeki sırası (konu blokları ya da karışık).
- Görsel tasarımın ayrıntıları (renkler, tipografi).
- Soru metinlerinin ve açıklamalarının yazımı (müfredata ve yürürlükteki
  kurallara uygun, cevap anahtarı doğrulanmış olmak şartıyla).
