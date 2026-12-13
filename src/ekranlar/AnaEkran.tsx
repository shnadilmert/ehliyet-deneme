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
      <header className="ana-ust">
        <h1>Ehliyet Deneme Sınavı</h1>
        <p className="soluk">{SORU_SAYISI} soru · 45 dakika · geçme notu {GECME_NOTU}</p>
      </header>

      <div className="ana-dugmeler">
        {yarimVar && (
          <button type="button" className="dugme birincil genis" onClick={onDevam}>Devam Et — yarım kalan deneme</button>
        )}
        <button type="button" className={`dugme genis ${yarimVar ? '' : 'birincil'}`} onClick={onBasla}>Denemeye Başla</button>
      </div>

      <section>
        <div className="inceleme-ust">
          <h2>Geçmiş</h2>
          {gecmis.length > 0 && (
            <button type="button" className="baglanti" onClick={() => setOnayAcik(true)}>Geçmişi temizle</button>
          )}
        </div>
        {gecmis.length === 0 ? (
          <p className="kart soluk">Henüz deneme çözmedin.</p>
        ) : (
          <ul className="gecmis">
            {gecmis.map(k => (
              <li key={k.id}>
                <button type="button" className={`kart gecmis-satir ${k.gecti ? 'gecti' : 'kaldi'}`} onClick={() => onKayitAc(k.id)}>
                  <span className="gecmis-puan"><strong>{k.puan}</strong> puan</span>
                  <span className="gecmis-orta">
                    <span className="gecmis-durum">{k.gecti ? '✓ Geçti' : '✗ Kaldı'}</span>
                    <span className="soluk">{tarihBicimi.format(k.tarih)}</span>
                  </span>
                  <span className="gecmis-dyb">D {k.dogru} · Y {k.yanlis} · B {k.bos}</span>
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
