import { createRoot } from 'react-dom/client';
import '@fontsource-variable/overpass';
import { App } from './App';
import { temaOku } from './tema';
import './stil.css';

// İlk boyamadan önce uygula ki koyu tema seçiliyken beyaz ekran yanıp sönmesin.
document.documentElement.dataset.tema = temaOku();

createRoot(document.getElementById('root')!).render(<App />);
