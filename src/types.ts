export type Konu = 'trafik' | 'ilkyardim' | 'motor' | 'adap';

export interface Soru {
  id: string;
  konu: Konu;
  metin: string;
  /** public/gorseller altındaki dosya adı */
  gorsel?: string;
  siklar: [string, string, string, string];
  dogru: 0 | 1 | 2 | 3;
  aciklama: string;
  kaynak?: 'ozgun' | 'meb';
}

export type Cevap = 0 | 1 | 2 | 3 | null;

export interface AktifDeneme {
  id: string;
  soruIdleri: string[];
  cevaplar: Cevap[];
  /** epoch ms */
  baslangic: number;
  /** epoch ms; baslangic + 45 dk */
  bitis: number;
}

export interface DenemeKaydi {
  id: string;
  /** bitirilme zamanı, epoch ms */
  tarih: number;
  sureSn: number;
  soruIdleri: string[];
  cevaplar: Cevap[];
  dogru: number;
  yanlis: number;
  bos: number;
  puan: number;
  gecti: boolean;
  konuDogru: Record<Konu, number>;
}
