import { useEffect, useRef, useState } from 'react';
import type { AktifDeneme, Cevap, Soru } from '../types';
import { KONU_ADI, SORU_SAYISI } from '../sinav/kurallar';
import { kalanSaniye, sureDolduMu, sureyiBicimle } from '../sinav/sure';
import { Onay } from './Onay';

interface Props {
  deneme: AktifDeneme;
  harita: Map<string, Soru>;
  onDegis: (d: AktifDeneme) => void;
  /** kullanıcı onayladı ya da süre doldu */
  onBitir: () => void;
  simdi?: () => number;
}

const HARFLER = ['A', 'B', 'C', 'D'] as const;
const SON_DAKIKALAR_SN = 5 * 60;

export function DenemeEkrani({ deneme, harita, onDegis, onBitir, simdi = Date.now }: Props) {
  const [sira, setSira] = useState(0);
  const [onayAcik, setOnayAcik] = useState(false);
  const [an, setAn] = useState(simdi);
  const bitti = useRef(false);
  const bitirRef = useRef(onBitir);
  bitirRef.current = onBitir;
  const kart = useRef<HTMLElement>(null);
  const ilkCizim = useRef(true);

  // Soru değişince yeni soruyu görünür yap ve odağı ona taşı (gezgin sayfanın altında kalıyor).
  useEffect(() => {
    if (ilkCizim.current) { ilkCizim.current = false; return; }
    kart.current?.scrollIntoView?.({ block: 'start' });
    kart.current?.focus({ preventScroll: true });
  }, [sira]);

  useEffect(() => {
    const kontrol = () => {
      const t = simdi();
      setAn(t);
      if (sureDolduMu(deneme, t) && !bitti.current) {
        bitti.current = true;
        bitirRef.current();
      }
    };
    kontrol();
    const zamanlayici = setInterval(kontrol, 1000);
    return () => clearInterval(zamanlayici);
    // deneme nesnesi her cevapta yenilenir; zamanlayıcı yalnızca bitiş zamanına bağlıdır.
  }, [deneme.bitis, simdi]);

  const soru = harita.get(deneme.soruIdleri[sira]);
  const cevap = deneme.cevaplar[sira];
  const kalan = kalanSaniye(deneme, an);
  const sureAz = kalan <= SON_DAKIKALAR_SN;
  const bosSayisi = deneme.cevaplar.filter(c => c === null).length;

  const cevapla = (yeni: Cevap) =>
    onDegis({ ...deneme, cevaplar: deneme.cevaplar.map((c, i) => (i === sira ? yeni : c)) });

  return (
    <main className="deneme">
      <header className="deneme-ust">
        <span className="soru-no">Soru {sira + 1}/{SORU_SAYISI}</span>
        <span className={`sure ${sureAz ? 'az' : ''}`} role="timer" aria-label="Kalan süre">
          {sureAz && <span className="sure-uyari">Son 5 dk · </span>}
          <span aria-hidden="true">⏱ </span>{sureyiBicimle(kalan)}
        </span>
      </header>
      <div
        className="yol"
        role="progressbar"
        aria-label="Cevaplanan soru"
        aria-valuemin={0}
        aria-valuemax={SORU_SAYISI}
        aria-valuenow={SORU_SAYISI - bosSayisi}
      >
        <span className="yol-dolu" style={{ width: `${((SORU_SAYISI - bosSayisi) / SORU_SAYISI) * 100}%` }} />
      </div>
      <p className="gorunmez" aria-live="polite">{sureAz && kalan > 0 ? 'Son 5 dakika' : ''}</p>

      <section ref={kart} tabIndex={-1} className="kart soru-karti" aria-label={`Soru ${sira + 1}`}>
        {soru ? (
          <>
            <span className="etiket">{KONU_ADI[soru.konu]}</span>
            <p className="soru-metni">{soru.metin}</p>
            {soru.gorsel && <img className="soru-gorseli" src={`gorseller/${soru.gorsel}`} alt="Soru görseli" />}
            <div className="siklar" role="radiogroup" aria-label="Şıklar">
              {soru.siklar.map((metin, i) => (
                <label key={i} className={`sik ${cevap === i ? 'secili' : ''}`}>
                  <input
                    type="radio"
                    name={`soru-${sira}`}
                    checked={cevap === i}
                    onChange={() => {}}
                    onClick={() => cevapla(cevap === i ? null : (i as Cevap))}
                  />
                  <span className="sik-harf">{HARFLER[i]}</span>{' '}
                  <span className="sik-metin">{metin}</span>
                  {cevap === i && <span className="sik-secildi" aria-hidden="true">✓</span>}
                </label>
              ))}
            </div>
            {cevap !== null && (
              <button type="button" className="baglanti" onClick={() => cevapla(null)}>Cevabı sil</button>
            )}
          </>
        ) : (
          <p className="soru-metni">Bu soru artık mevcut değil. Sonraki soruya geçebilirsin.</p>
        )}
      </section>

      <div className="gezinme">
        <button type="button" className="dugme" disabled={sira === 0} onClick={() => setSira(sira - 1)}>
          <span aria-hidden="true">◀ </span>Önceki
        </button>
        <button type="button" className="dugme birincil" disabled={sira === SORU_SAYISI - 1} onClick={() => setSira(sira + 1)}>
          Sonraki<span aria-hidden="true"> ▶</span>
        </button>
      </div>

      <nav className="gezgin" aria-label="Soru gezgini">
        {deneme.cevaplar.map((c, i) => (
          <button
            key={i}
            type="button"
            className={`gezgin-no ${c !== null ? 'dolu' : ''}`}
            aria-label={`Soru ${i + 1}, ${c !== null ? 'cevaplandı' : 'boş'}`}
            aria-current={i === sira ? 'true' : undefined}
            onClick={() => setSira(i)}
          >
            {i + 1}
            {c !== null && <span className="gezgin-tik" aria-hidden="true">✓</span>}
          </button>
        ))}
      </nav>
      <p className="gezgin-aciklama" aria-hidden="true">
        <span className="ornek dolu">✓</span> cevaplandı <span className="ornek" /> boş
        <span className="gezgin-sayim">{SORU_SAYISI - bosSayisi} / {SORU_SAYISI} cevaplandı</span>
      </p>

      <button type="button" className="dugme tehlike genis" onClick={() => setOnayAcik(true)}>Sınavı Bitir</button>

      {onayAcik && (
        <Onay
          baslik="Sınavı bitir"
          onayMetni="Bitir"
          vazgecMetni="Devam et"
          tehlikeli
          onOnay={() => { bitti.current = true; onBitir(); }}
          onVazgec={() => setOnayAcik(false)}
        >
          {bosSayisi === 0
            ? 'Tüm soruları cevapladın. Sınavı bitirmek istiyor musun?'
            : `${bosSayisi} soru boş. Sınavı bitirmek istiyor musun?`}
        </Onay>
      )}
    </main>
  );
}
