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
  }, [deneme.bitis, simdi]); // eslint-disable-line react-hooks/exhaustive-deps

  const soru = harita.get(deneme.soruIdleri[sira]);
  const cevap = deneme.cevaplar[sira];
  const kalan = kalanSaniye(deneme, an);
  const bosSayisi = deneme.cevaplar.filter(c => c === null).length;

  const cevapla = (yeni: Cevap) =>
    onDegis({ ...deneme, cevaplar: deneme.cevaplar.map((c, i) => (i === sira ? yeni : c)) });

  return (
    <main className="deneme">
      <header className="deneme-ust">
        <span className="soru-no">Soru {sira + 1}/{SORU_SAYISI}</span>
        <span className={`sure ${kalan <= SON_DAKIKALAR_SN ? 'az' : ''}`} role="timer" aria-label="Kalan süre">
          <span aria-hidden="true">⏱ </span>{sureyiBicimle(kalan)}
        </span>
      </header>
      <p className="gorunmez" aria-live="polite">{kalan <= SON_DAKIKALAR_SN && kalan > 0 ? 'Son 5 dakika' : ''}</p>

      <section className="kart soru-karti" aria-label={`Soru ${sira + 1}`}>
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
          </button>
        ))}
      </nav>
      <p className="gezgin-aciklama" aria-hidden="true">
        <span className="ornek dolu" /> cevaplandı <span className="ornek" /> boş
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
