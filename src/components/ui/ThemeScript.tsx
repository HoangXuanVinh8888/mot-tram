/**
 * Runs before the first paint, so the page never flashes the wrong theme or sidebar width.
 * It sets `data-theme` (the stored choice, else what the device prefers) and `data-sidebar` on <html>.
 * Without JavaScript nothing is set and the CSS follows `prefers-color-scheme` by itself.
 */
const SCRIPT = `(function(){try{var d=document.documentElement,t=localStorage.getItem('theme');if(t!=='light'&&t!=='dark')t=matchMedia('(prefers-color-scheme: dark)').matches?'dark':'light';d.dataset.theme=t;if(localStorage.getItem('sidebar')==='collapsed')d.dataset.sidebar='collapsed'}catch(e){}})()`

export function ThemeScript() {
  return <script dangerouslySetInnerHTML={{ __html: SCRIPT }} />
}
