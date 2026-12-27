import { render } from 'preact';
import '@fontsource-variable/anybody/standard.css';
import '@fontsource-variable/atkinson-hyperlegible-next';
import '@fontsource/covered-by-your-grace';
import './styles.css';
import { App } from './ui/App';
import { restore } from './store';

// Isolation makes the separator several times faster on the CPU. One reload, first visit only.
if (!crossOriginIsolated && 'serviceWorker' in navigator && !sessionStorage.getItem('calco-sw')) {
  sessionStorage.setItem('calco-sw', '1');
  navigator.serviceWorker.addEventListener('controllerchange', () => {
    if (!location.search.includes('state=')) location.reload();
  }, { once: true });
  navigator.serviceWorker.register('./sw.js').catch(() => {});
}

render(<App />, document.getElementById('app')!);
void restore();
