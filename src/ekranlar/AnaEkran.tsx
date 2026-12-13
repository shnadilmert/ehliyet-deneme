import { useState } from 'react';
import type { DenemeKaydi } from '../types';
import { GECME_NOTU, SORU_SAYISI } from '../sinav/kurallar';
import { Onay } from './Onay';

interface Props {
  gecmis: DenemeKaydi[];
  yarimVar: boolean;
  onBasla: () => void;
  onDevam: () => void;
  onKayitAc: (id: string) => void;
  onTemizle: () => void;
}

const tarihBicimi = new Intl.DateTimeFormat('tr-TR', { dateStyle: 'medium', timeStyle: 'short' });

export function AnaEkran({ gecmis, yarimVar, onBasla, onDevam, onKayitAc, onTemizle }: Props) {
  const [onayAcik, setOnayAcik] = useState(false);

  return (
    <main className="ana">
      <header className="levha ana-levha">
        <h1>Ehliyet deneme sınavı</h1>
        <p className="ana-tanitim">Gerçek sınav düzeninde çöz, bitince yanlışlarını açıklamalarıyla gör.</p>
        <dl className="kunye">
          <div><dt>Soru</dt><dd>{SORU_SAYISI}</dd></div>
          <div><dt>Süre</dt><dd>45 dk</dd></div>
          <div><dt>Geçme notu</dt><dd>{GECME_NOTU}</dd></div>
        </dl>
        {yarimVar && <p className="yarim-notu">Yarım kalan bir denemen var.</p>}
        <div className="ana-dugmeler">
          {yarimVar && <button type="button" className="dugme vurgulu" onClick={onDevam}>Devam Et</button>}
          <button type="button" className={`dugme ${yarimVar ? 'levha-ici' : 'vurgulu'}`} onClick={onBasla}>Denemeye Başla</button>
        </div>
      </header>

      <section>
        <div className="inceleme-ust">
          <h2>Geçmiş</h2>
          {gecmis.length > 0 && (
            <button type="button" className="baglanti" onClick={() => setOnayAcik(true)}>Geçmişi temizle</button>
          )}
        </div>
        {gecmis.length === 0 ? (
          <p className="bos-durum">Henüz deneme çözmedin.</p>
        ) : (
          <ul className="gecmis">
            {gecmis.map(k => (
              <li key={k.id}>
                <button type="button" className={`kart gecmis-satir ${k.gecti ? 'gecti' : 'kaldi'}`} onClick={() => onKayitAc(k.id)}>
                  <span className="gecmis-puan"><strong>{k.puan}</strong> puan</span>
                  <span className="gecmis-orta">
                    <span className="gecmis-durum">{k.gecti ? '✓ Geçti' : '✗ Kaldı'}</span>
                    <span className="gecmis-dyb">{k.dogru} doğru, {k.yanlis} yanlış, {k.bos} boş</span>
                    <span className="soluk gecmis-tarih">{tarihBicimi.format(k.tarih)}</span>
                  </span>
                  <span className="gecmis-ok" aria-hidden="true">›</span>
                </button>
              </li>
            ))}
          </ul>
        )}
      </section>

      <p className="dipnot soluk">
        Sorular çalışma amaçlıdır; resmî sınav soruları değildir. Geçmiş yalnızca bu tarayıcıda saklanır.
      </p>

      {onayAcik && (
        <Onay
          baslik="Geçmişi temizle"
          onayMetni="Temizle"
          vazgecMetni="Vazgeç"
          tehlikeli
          onOnay={() => { setOnayAcik(false); onTemizle(); }}
          onVazgec={() => setOnayAcik(false)}
        >
          Tüm deneme kayıtları silinecek. Bu işlem geri alınamaz.
        </Onay>
      )}
    </main>
  );
}
