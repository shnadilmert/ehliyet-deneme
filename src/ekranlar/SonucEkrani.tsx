import { useState } from 'react';
import type { DenemeKaydi, Soru } from '../types';
import { GECME_NOTU, KONU_ADI, KONU_SIRASI, KOTA } from '../sinav/kurallar';
import { sureyiBicimle } from '../sinav/sure';

interface Props {
  kayit: DenemeKaydi;
  harita: Map<string, Soru>;
  onYeniDeneme: () => void;
  onAnaEkran: () => void;
}

const HARFLER = ['A', 'B', 'C', 'D'] as const;

export function SonucEkrani({ kayit, harita, onYeniDeneme, onAnaEkran }: Props) {
  const [yalnizHatalar, setYalnizHatalar] = useState(false);

  // İncelemede yalnızca çözülen (cevap verilen) sorular yer alır.
  const cozulenler = kayit.soruIdleri
    .map((id, i) => ({ no: i + 1, soru: harita.get(id), cevap: kayit.cevaplar[i] ?? null }))
    .filter(({ cevap }) => cevap !== null);
  const sorular = cozulenler.filter(({ soru, cevap }) => !yalnizHatalar || !soru || cevap !== soru.dogru);

  return (
    <main className="sonuc">
      <section className={`levha sonuc-ozet ${kayit.gecti ? 'gecti' : 'kaldi'}`}>
        <h1 className="sonuc-durum">{kayit.gecti ? '✓ Geçti' : '✗ Kaldı'}</h1>
        <p className="puan-satiri">
          <span className="puan">{kayit.puan}</span>
          <span className="puan-etiket">puan<br />geçme notu {GECME_NOTU}</span>
        </p>
        <ul className="ozet" aria-label="Özet">
          <li><span>Doğru</span> <strong>{kayit.dogru}</strong></li>
          <li><span>Yanlış</span> <strong>{kayit.yanlis}</strong></li>
          <li><span>Boş</span> <strong>{kayit.bos}</strong></li>
          <li><span>Süre</span> <strong>{sureyiBicimle(kayit.sureSn)}</strong></li>
        </ul>
      </section>

      <section className="kart">
        <h2>Konulara göre</h2>
        <table className="konu-tablosu">
          <thead>
            <tr><th scope="col">Konu</th><th scope="col">Doğru / Soru</th></tr>
          </thead>
          <tbody>
            {KONU_SIRASI.map(k => (
              <tr key={k}>
                <th scope="row">{KONU_ADI[k]}</th>
                <td>{kayit.konuDogru[k]} / {KOTA[k]}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </section>

      <div className="gezinme">
        <button type="button" className="dugme" onClick={onAnaEkran}>Ana Ekran</button>
        <button type="button" className="dugme birincil" onClick={onYeniDeneme}>Yeni Deneme</button>
      </div>

      <section>
        <div className="inceleme-ust">
          <h2>Çözdüğün sorular</h2>
          {cozulenler.length > 0 && (
            <label className="onay-kutusu">
              <input type="checkbox" checked={yalnizHatalar} onChange={e => setYalnizHatalar(e.target.checked)} />
              Yalnızca yanlışlar
            </label>
          )}
        </div>
        {cozulenler.length === 0 && <p className="bos-durum">Hiç soru çözmedin.</p>}
        {cozulenler.length > 0 && kayit.bos > 0 && (
          <p className="soluk inceleme-notu">{kayit.bos} soruyu boş bıraktın; aşağıda yalnızca çözdüğün sorular var.</p>
        )}
        {cozulenler.length > 0 && sorular.length === 0 && <p className="soluk inceleme-notu">Yanlış cevabın yok.</p>}
        {sorular.length > 0 && (
        <ol className="inceleme" aria-label="Çözdüğün sorular">
          {sorular.map(({ no, soru, cevap }) => (
            <li key={no} className="kart inceleme-soru">
              <h3>
                Soru {no}
                {soru && <span className="etiket">{KONU_ADI[soru.konu]}</span>}
              </h3>
              {!soru ? (
                <p className="soluk">Soru artık mevcut değil.</p>
              ) : (
                <>
                  <p className="soru-metni">{soru.metin}</p>
                  {soru.gorsel && <img className="soru-gorseli" src={`gorseller/${soru.gorsel}`} alt="Soru görseli" />}
                  <ul className="inceleme-siklar">
                    {soru.siklar.map((metin, i) => {
                      const dogru = i === soru.dogru;
                      const secilen = i === cevap;
                      return (
                        <li key={i} className={dogru ? 'dogru' : secilen ? 'yanlis' : ''}>
                          <span className="sik-harf">{HARFLER[i]}</span>{' '}
                          <span className="sik-metin">{metin}</span>
                          {dogru && <span className="isaret">✓ Doğru cevap{secilen ? ' (senin seçimin)' : ''}</span>}
                          {secilen && !dogru && <span className="isaret">✗ Senin cevabın</span>}
                        </li>
                      );
                    })}
                  </ul>
                  <p className="aciklama"><strong>Açıklama:</strong> {soru.aciklama}</p>
                </>
              )}
            </li>
          ))}
        </ol>
        )}
      </section>
    </main>
  );
}
