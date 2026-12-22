// First-visit welcome: a shelf of tapes to start from.
(() => {
  const SEEN = 'jcard_welcomed';
  const dialog = document.getElementById('welcome'), remember = () => { try{ localStorage.setItem(SEEN, '1'); }catch(_){ /* Shown again next time. */ } };
  // Style and the mixtape written on its spine.
  const TAPES = [['space', 'Night Signals'], ['seventies', 'Sunday Drive'], ['punk', 'No Refunds'], ['ambient', 'Slow Tide'], ['synthwave', 'Neon Hours'], ['jazz', 'After Eleven'], ['boombox', 'Block Party'], ['tropical', 'Salt & Lime'], ['techno', 'Unit 04'], ['disco', 'Mirrorball']];
  function build(){
    document.getElementById('welcomeTapes').replaceChildren(...TAPES.map(([id, title]) => {
      const style = TAPE_STYLES.find(item => item.id === id), tape = document.createElement('button'), name = document.createElement('span');
      const { bg, ink, accent, c2 } = style.palette;
      tape.type = 'button';
      tape.className = 'spine';
      tape.title = `${style.name} style`;
      tape.setAttribute('aria-label', `Start with the ${style.name} style`);
      tape.style.cssText = `--bg:${bg};--fg:${ink};--one:${accent};--two:${c2}`;
      name.textContent = title;
      name.style.font = `${style.titleWeight} 17px/1 ${fontDefinition(style.title).css}`;
      tape.append(name);
      tape.addEventListener('click', () => { close(); window.applyDesign({ style: id }, `${style.name} style applied`); });
      return tape;
    }));
  }
  function open(){
    build();
    window.loadFontSuggestions();
    document.fonts.ready.then(() => { if(dialog.open) build(); });
    dialog.classList.remove('leaving');
    let seen = false;
    try{ seen = !!localStorage.getItem(SEEN); }catch(_){ /* Storage is blocked. */ }
    document.getElementById('welcomeStart').textContent = seen ? 'Back to my card' : 'Start with a plain card';
    dialog.showModal();
    document.getElementById('welcomeStart').focus({ preventScroll: true });
  }
  function close(){
    if(!dialog.open || dialog.classList.contains('leaving')) return;
    dialog.classList.add('leaving');
    setTimeout(() => { dialog.close(); dialog.classList.remove('leaving'); }, 220);
  }
  window.closeWelcome = close;
  window.showWelcome = open;
  dialog.addEventListener('close', remember);
  dialog.addEventListener('cancel', event => { event.preventDefault(); close(); });
  document.getElementById('welcomeStart').addEventListener('click', close);
  document.getElementById('welcomeTour').addEventListener('click', () => { close(); setTimeout(() => document.getElementById('btnTutorial').click(), 380); });
  document.getElementById('btnWelcome').addEventListener('click', open);
  window.welcomeFirstVisit = () => {
    let seen = false;
    try{ seen = !!localStorage.getItem(SEEN); }catch(_){ /* Storage is blocked. */ }
    if(!seen) open();
  };
})();
