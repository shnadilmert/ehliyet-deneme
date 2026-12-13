import { useEffect, useRef, type ReactNode } from 'react';

interface Props {
  baslik: string;
  children?: ReactNode;
  onayMetni: string;
  vazgecMetni: string;
  tehlikeli?: boolean;
  onOnay: () => void;
  onVazgec: () => void;
}

export function Onay({ baslik, children, onayMetni, vazgecMetni, tehlikeli, onOnay, onVazgec }: Props) {
  const kutu = useRef<HTMLDivElement>(null);
  const vazgecRef = useRef(onVazgec);
  vazgecRef.current = onVazgec;

  // Açılışta odağı kutuya al, kapanışta kutuyu açan öğeye geri ver.
  useEffect(() => {
    const onceki = document.activeElement as HTMLElement | null;
    kutu.current?.querySelector<HTMLElement>('button')?.focus();
    return () => onceki?.focus?.();
  }, []);

  // Escape kapatır; Tab odağı kutunun içinde döndürür.
  useEffect(() => {
    const tus = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        vazgecRef.current();
        return;
      }
      if (e.key !== 'Tab' || !kutu.current) return;
      const dugmeler = [...kutu.current.querySelectorAll<HTMLElement>('button')];
      const ilk = dugmeler[0], son = dugmeler[dugmeler.length - 1];
      const odak = document.activeElement;
      if (e.shiftKey && (odak === ilk || !kutu.current.contains(odak))) { e.preventDefault(); son.focus(); }
      else if (!e.shiftKey && (odak === son || !kutu.current.contains(odak))) { e.preventDefault(); ilk.focus(); }
    };
    document.addEventListener('keydown', tus);
    return () => document.removeEventListener('keydown', tus);
  }, []);

  return (
    <div className="perde" onClick={e => { if (e.target === e.currentTarget) onVazgec(); }}>
      <div
        ref={kutu}
        className="onay"
        role="dialog"
        aria-modal="true"
        aria-labelledby="onay-baslik"
        aria-describedby={children ? 'onay-aciklama' : undefined}
      >
        <h2 id="onay-baslik">{baslik}</h2>
        {children && <p id="onay-aciklama">{children}</p>}
        <div className="onay-dugmeler">
          <button type="button" className="dugme" onClick={onVazgec}>{vazgecMetni}</button>
          <button type="button" className={`dugme ${tehlikeli ? 'tehlike' : 'birincil'}`} onClick={onOnay}>{onayMetni}</button>
        </div>
      </div>
    </div>
  );
}
