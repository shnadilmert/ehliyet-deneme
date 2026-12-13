# Ehliyet Deneme Sınavı

Tarayıcıda çalışan, üyelik gerektirmeyen ehliyet yazılı sınavı deneme uygulaması.
Gerçek sınav düzeninde (50 soru, 45 dakika, geçme notu 70) deneme çözdürür ve her
denemenin sonucunu o tarayıcıda saklar.

> Sorular çalışma amaçlıdır; resmî sınav soruları değildir. Kurallar ve sayısal
> değerler zamanla değişebilir — şüphede yürürlükteki mevzuat esastır.

## Geliştirme

```
npm install
npm run dev      # yerelde çalıştır
npm test         # testler (soru bankası doğrulaması dahil)
npm run build    # yayın paketi: dist/
```

## Windows sunucuya (IIS) kurulum

Uygulama yalnızca statik dosyalardan oluşur; sunucuda Node, .NET ya da veritabanı
gerekmez.

1. `npm run build` çalıştırın.
2. `dist/` klasörünün **içeriğini** IIS'teki sitenin (ya da bir alt klasörün /
   sanal dizinin) fiziksel yoluna kopyalayın.
3. Hepsi bu kadar. Adresler `#/…` biçiminde olduğu için URL Rewrite kuralı
   gerekmez; dosya yolları göreli olduğu için alt klasörde de çalışır
   (ör. `https://sunucu/ehliyet/`).

`.json` ve `.svg` MIME türleri IIS'te varsayılan olarak tanımlıdır. Güncelleme
için aynı klasörün üzerine yeni `dist/` içeriğini kopyalamak yeterlidir.

## Soru ekleme

Sorular `src/data/sorular/` altındaki JSON dosyalarındadır; klasördeki tüm
`.json` dosyaları otomatik yüklenir. Her soru:

```json
{
  "id": "trf-401",
  "konu": "trafik",
  "metin": "Soru metni",
  "gorsel": "isaret-dur.svg",
  "siklar": ["A şıkkı", "B şıkkı", "C şıkkı", "D şıkkı"],
  "dogru": 0,
  "aciklama": "Doğru cevabın kısa açıklaması",
  "kaynak": "ozgun"
}
```

- `konu`: `trafik`, `ilkyardim`, `motor` ya da `adap`.
- `dogru`: doğru şıkkın sırası (0 = A … 3 = D).
- `gorsel` isteğe bağlıdır; dosya `public/gorseller/` altına konur.
- `id` tüm bankada tekil olmalıdır.

Ekledikten sonra `npm test` çalıştırın: yinelenen kimlik, eksik şık, eksik görsel
gibi hataları yakalar.

## Sınav kuralları

| Konu | Soru |
|------|------|
| İlk Yardım | 12 |
| Trafik ve Çevre | 23 |
| Araç Tekniği | 9 |
| Trafik Adabı | 6 |

Her soru 2 puan, yanlış doğruyu götürmez. Cevap verilince doğru şık yeşil,
yanlış seçilen şık kırmızı gösterilir ve açıklama çıkar; cevaplanan soru
değiştirilemez. Üstte doğru / yanlış / boş sayacı durur. Deneme bitince sonuç
ekranında yalnızca çözülen sorular listelenir. Yarım kalan deneme
sayfa kapatılsa da kaldığı yerden sürer (süre işlemeye devam eder).

Arayüz varsayılan olarak açık (beyaz) temadadır; sağ üstteki düğmeyle koyu tema
seçilebilir ve seçim o tarayıcıda hatırlanır.
