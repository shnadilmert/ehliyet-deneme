export type Tema = 'acik' | 'koyu';

export const ANAHTAR_TEMA = 'ehliyet.tema.v1';

/** Varsayılan açık temadır; koyu tema yalnızca kullanıcı seçerse kullanılır. */
export function temaOku(): Tema {
  try {
    return localStorage.getItem(ANAHTAR_TEMA) === 'koyu' ? 'koyu' : 'acik';
  } catch {
    return 'acik';
  }
}

export function temaUygula(tema: Tema): void {
  document.documentElement.dataset.tema = tema;
  try { localStorage.setItem(ANAHTAR_TEMA, tema); } catch { /* depo kullanılamıyor; seçim bu oturumda geçerli */ }
}
