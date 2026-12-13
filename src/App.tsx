import { useCallback, useEffect, useMemo, useState } from 'react';
import type { AktifDeneme, DenemeKaydi, Soru } from './types';
import { BANKA } from './data/banka';
import { denemeOlustur } from './sinav/olustur';
import { puanla } from './sinav/puanla';
import { sureDolduMu } from './sinav/sure';
import { aktifOku, aktifSil, aktifYaz, gecmisEkle, gecmisOku, gecmisTemizle } from './sinav/depo';
import { AnaEkran } from './ekranlar/AnaEkran';
import { DenemeEkrani } from './ekranlar/DenemeEkrani';
import { SonucEkrani } from './ekranlar/SonucEkrani';
import { Onay } from './ekranlar/Onay';

type Rota = { ad: 'ana' } | { ad: 'deneme' } | { ad: 'sonuc'; id: string };

function rotaCoz(hash: string): Rota {
  if (hash === '#/deneme') return { ad: 'deneme' };
  const m = /^#\/sonuc\/(.+)$/.exec(hash);
  return m ? { ad: 'sonuc', id: decodeURIComponent(m[1]) } : { ad: 'ana' };
}

interface Durum {
  aktif: AktifDeneme | null;
  gecmis: DenemeKaydi[];
  kayitHatasi: boolean;
}

/** Depoyu okur; sekme kapalıyken süresi dolmuş deneme varsa sonuca çevirir. */
function acilis(harita: Map<string, Soru>): Durum {
  const aktif = aktifOku();
  if (!aktif || !sureDolduMu(aktif, Date.now())) return { aktif, gecmis: gecmisOku(), kayitHatasi: false };

  const kayit = puanla(aktif, harita, Date.now());
  const yazildi = gecmisEkle(kayit);
  aktifSil();
  window.location.hash = `#/sonuc/${kayit.id}`;
  const gecmis = gecmisOku();
  return { aktif: null, gecmis: gecmis.some(k => k.id === kayit.id) ? gecmis : [kayit, ...gecmis], kayitHatasi: !yazildi };
}

export function App({ banka = BANKA }: { banka?: Soru[] }) {
  const harita = useMemo(() => new Map(banka.map(s => [s.id, s])), [banka]);
  const [durum, setDurum] = useState<Durum>(() => acilis(harita));
  const [rota, setRota] = useState<Rota>(() => rotaCoz(window.location.hash));
  const [yeniOnayi, setYeniOnayi] = useState(false);
  const { aktif, gecmis, kayitHatasi } = durum;

  useEffect(() => {
    const dinle = () => setRota(rotaCoz(window.location.hash));
    window.addEventListener('hashchange', dinle);
    return () => window.removeEventListener('hashchange', dinle);
  }, []);

  const git = useCallback((hash: string) => {
    window.location.hash = hash;
    setRota(rotaCoz(hash));
    window.scrollTo?.(0, 0);
  }, []);

  const baslat = () => {
    const yeni = denemeOlustur(banka, Date.now());
    const yazildi = aktifYaz(yeni);
    setDurum(d => ({ ...d, aktif: yeni, kayitHatasi: d.kayitHatasi || !yazildi }));
    setYeniOnayi(false);
    git('#/deneme');
  };
  const baslatIste = () => (aktif ? setYeniOnayi(true) : baslat());

  const degistir = (yeni: AktifDeneme) => {
    const yazildi = aktifYaz(yeni);
    setDurum(d => ({ ...d, aktif: yeni, kayitHatasi: d.kayitHatasi || !yazildi }));
  };

  const bitir = () => {
    if (!aktif) return;
    const kayit = puanla(aktif, harita, Date.now());
    const yazildi = gecmisEkle(kayit);
    aktifSil();
    setDurum(d => ({
      aktif: null,
      gecmis: d.gecmis.some(k => k.id === kayit.id) ? d.gecmis : [kayit, ...d.gecmis],
      kayitHatasi: d.kayitHatasi || !yazildi,
    }));
    git(`#/sonuc/${kayit.id}`);
  };

  const temizle = () => {
    gecmisTemizle();
    setDurum(d => ({ ...d, gecmis: [] }));
  };

  const kayit = rota.ad === 'sonuc' ? gecmis.find(k => k.id === rota.id) : undefined;
  const ekran: Rota['ad'] = rota.ad === 'deneme' && aktif ? 'deneme' : rota.ad === 'sonuc' && kayit ? 'sonuc' : 'ana';

  // Geçersiz rota (aktif deneme yokken #/deneme, bulunamayan kayıt) adres çubuğunda da düzeltilir.
  useEffect(() => {
    if (ekran === 'ana' && rota.ad !== 'ana') window.location.hash = '#/';
  }, [ekran, rota.ad]);

  return (
    <div className="uygulama">
      {kayitHatasi && (
        <p className="uyari" role="alert">Tarayıcı kayıt yapamıyor; geçmiş bu sekme kapanınca kaybolur.</p>
      )}
      {ekran === 'deneme' && aktif && (
        <DenemeEkrani key={aktif.id} deneme={aktif} harita={harita} onDegis={degistir} onBitir={bitir} />
      )}
      {ekran === 'sonuc' && kayit && (
        <SonucEkrani key={kayit.id} kayit={kayit} harita={harita} onYeniDeneme={baslatIste} onAnaEkran={() => git('#/')} />
      )}
      {ekran === 'ana' && (
        <AnaEkran
          gecmis={gecmis}
          yarimVar={aktif !== null}
          onBasla={baslatIste}
          onDevam={() => git('#/deneme')}
          onKayitAc={id => git(`#/sonuc/${encodeURIComponent(id)}`)}
          onTemizle={temizle}
        />
      )}
      {yeniOnayi && (
        <Onay
          baslik="Yeni deneme"
          onayMetni="Başla"
          vazgecMetni="Vazgeç"
          tehlikeli
          onOnay={baslat}
          onVazgec={() => setYeniOnayi(false)}
        >
          Yarım kalan deneme silinecek. Yeni denemeye başlansın mı?
        </Onay>
      )}
    </div>
  );
}
