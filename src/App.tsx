import { useCallback, useEffect, useMemo, useState } from 'react';
import type { AktifDeneme, DenemeKaydi, Soru } from './types';
import { BANKA } from './data/banka';
import { denemeOlustur } from './sinav/olustur';
import { puanla } from './sinav/puanla';
import { sureDolduMu } from './sinav/sure';
import {
  ANAHTAR_AKTIF, ANAHTAR_GECMIS, aktifOku, aktifSil, aktifYaz, gecmisEkle, gecmisOku, gecmisTemizle,
} from './sinav/depo';
import { AnaEkran } from './ekranlar/AnaEkran';
import { DenemeEkrani } from './ekranlar/DenemeEkrani';
import { SonucEkrani } from './ekranlar/SonucEkrani';
import { Onay } from './ekranlar/Onay';
import { temaOku, temaUygula, type Tema } from './tema';

type Rota = { ad: 'ana' } | { ad: 'deneme' } | { ad: 'sonuc'; id: string };

const ANA_ADRESLER = ['', '#', '#/'];

function rotaCoz(hash: string): Rota {
  if (hash === '#/deneme') return { ad: 'deneme' };
  const m = /^#\/sonuc\/(.+)$/.exec(hash);
  if (!m) return { ad: 'ana' };
  try {
    return { ad: 'sonuc', id: decodeURIComponent(m[1]) };
  } catch {
    return { ad: 'ana' }; // bozuk kodlanmış adres
  }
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
  const [tema, setTema] = useState<Tema>(temaOku);

  useEffect(() => temaUygula(tema), [tema]);
  const { aktif, gecmis, kayitHatasi } = durum;

  useEffect(() => {
    const dinle = () => setRota(rotaCoz(window.location.hash));
    window.addEventListener('hashchange', dinle);
    return () => window.removeEventListener('hashchange', dinle);
  }, []);

  // Başka sekmede yapılan değişiklikleri (deneme bitti, geçmiş temizlendi) bu sekmeye yansıt.
  useEffect(() => {
    const dinle = (e: StorageEvent) => {
      if (e.key !== null && e.key !== ANAHTAR_AKTIF && e.key !== ANAHTAR_GECMIS) return;
      setDurum(d => ({ ...d, aktif: aktifOku(), gecmis: gecmisOku() }));
    };
    window.addEventListener('storage', dinle);
    return () => window.removeEventListener('storage', dinle);
  }, []);

  /** yerine: geçmişe yeni kayıt eklemeden adresi değiştirir (geri tuşu eski ekrana dönmesin). */
  const git = useCallback((hash: string, yerine = false) => {
    if (yerine) window.history.replaceState(null, '', hash);
    else window.location.hash = hash;
    setRota(rotaCoz(hash));
    try { window.scrollTo(0, 0); } catch { /* desteklenmiyor */ }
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
    // Deneme başka sekmede bitirilmiş ya da değiştirilmişse üzerine yazma; depodaki duruma dön.
    if (!kayitHatasi && aktifOku()?.id !== yeni.id) {
      setDurum(d => ({ ...d, aktif: aktifOku(), gecmis: gecmisOku() }));
      return;
    }
    const yazildi = aktifYaz(yeni);
    setDurum(d => ({ ...d, aktif: yeni, kayitHatasi: d.kayitHatasi || !yazildi }));
  };

  const bitir = () => {
    if (!aktif) return;
    // Aynı deneme başka sekmede zaten bitirilmişse oradaki kayıt geçerlidir.
    const kayit = gecmisOku().find(k => k.id === aktif.id) ?? puanla(aktif, harita, Date.now());
    const yazildi = gecmisEkle(kayit);
    aktifSil();
    setDurum(d => {
      const depodaki = gecmisOku();
      return {
        aktif: null,
        gecmis: depodaki.some(k => k.id === kayit.id) ? depodaki : [kayit, ...d.gecmis.filter(k => k.id !== kayit.id)],
        kayitHatasi: d.kayitHatasi || !yazildi,
      };
    });
    git(`#/sonuc/${kayit.id}`, true);
  };

  const temizle = () => {
    gecmisTemizle();
    setDurum(d => ({ ...d, gecmis: [] }));
  };

  const kayit = rota.ad === 'sonuc' ? gecmis.find(k => k.id === rota.id) : undefined;
  const ekran: Rota['ad'] = rota.ad === 'deneme' && aktif ? 'deneme' : rota.ad === 'sonuc' && kayit ? 'sonuc' : 'ana';

  // Geçersiz adres (bilinmeyen rota, aktif deneme yokken #/deneme, bulunamayan kayıt) geçmişe
  // yeni kayıt eklemeden düzeltilir; aksi halde geri tuşu kullanıcıyı aynı yere hapseder.
  useEffect(() => {
    if (ekran === 'ana' && !ANA_ADRESLER.includes(window.location.hash)) git('#/', true);
  }, [ekran, rota, git]);

  return (
    <div className="uygulama">
      <header className="ust-serit">
        <a className="marka" href="#/">
          <svg className="marka-isaret" viewBox="0 0 24 24" aria-hidden="true">
            <rect x="4.2" y="4.2" width="15.6" height="15.6" rx="2.2" transform="rotate(45 12 12)" />
          </svg>
          Ehliyet Deneme
        </a>
        <button type="button" className="tema-dugmesi" onClick={() => setTema(tema === 'koyu' ? 'acik' : 'koyu')}>
          {tema === 'koyu' ? 'Açık tema' : 'Koyu tema'}
        </button>
      </header>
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
