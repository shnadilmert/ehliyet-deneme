import { useEffect, type ReactNode } from 'react';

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
  useEffect(() => {
    const tus = (e: KeyboardEvent) => { if (e.key === 'Escape') onVazgec(); };
    document.addEventListener('keydown', tus);
    return () => document.removeEventListener('keydown', tus);
  }, [onVazgec]);

  return (
    <div className="perde" onClick={e => { if (e.target === e.currentTarget) onVazgec(); }}>
      <div className="onay" role="dialog" aria-modal="true" aria-labelledby="onay-baslik">
        <h2 id="onay-baslik">{baslik}</h2>
        {children && <p>{children}</p>}
        <div className="onay-dugmeler">
          <button type="button" className="dugme" onClick={onVazgec} autoFocus>{vazgecMetni}</button>
          <button type="button" className={`dugme ${tehlikeli ? 'tehlike' : 'birincil'}`} onClick={onOnay}>{onayMetni}</button>
        </div>
      </div>
    </div>
  );
}
