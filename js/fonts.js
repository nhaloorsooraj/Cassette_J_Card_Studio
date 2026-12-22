// Local family names are stored in layers so saved projects keep their choice.
function ensureFontOption(id){
  const select = document.getElementById('fontSelect');
  if(Array.from(select.options).some(option => option.value === id)) return;
  const font = fontDefinition(id);
  const option = document.createElement('option');
  option.value = id;
  option.textContent = font.label;
  option.style.fontFamily = font.css;
  const group = id.startsWith('file:') ? 'fileFontOptions' : id.startsWith('google:') ? 'googleFontOptions' : 'pcFontOptions';
  (document.getElementById(group) || select).appendChild(option);
}

const localFontStatus = document.getElementById('localFontStatus');
if(!window.queryLocalFonts){
  document.getElementById('btnLoadPCFonts').disabled = true;
  localFontStatus.textContent = 'This browser cannot list PC fonts. Enter an installed font’s exact family name below.';
}
document.getElementById('btnLoadPCFonts').addEventListener('click', async () => {
  const button = document.getElementById('btnLoadPCFonts');
  button.disabled = true;
  try{
    const fonts = await window.queryLocalFonts();
    const families = [...new Set(fonts.map(font => font.family))].sort((a, b) => a.localeCompare(b));
    families.forEach(family => ensureFontOption(`local:${family}`));
    localFontStatus.textContent = `${families.length} PC font families added to the font list.`;
  }catch(error){
    localFontStatus.textContent = 'Font access was not granted. Allow access and try again, or enter an installed font name.';
  }finally{ button.disabled = false; }
});

async function addLocalFont(){
  const input = document.getElementById('localFontName');
  const family = input.value.trim();
  if(!family) return;
  const button = document.getElementById('btnAddPCFont');
  button.disabled = true;
  try{
    // FontFace.load rejects unavailable names instead of silently using fallback.
    await new FontFace('JCardLocalFontCheck', `local(${JSON.stringify(family)})`).load();
    const id = `local:${family}`;
    ensureFontOption(id);
    document.getElementById('fontSelect').value = id;
    applyFontToSelected(['font']);
    localFontStatus.textContent = `${family} is available in the font list.`;
    render();
  }catch(error){
    localFontStatus.textContent = `Could not access “${family}”. Check its installed family name and browser font permissions.`;
  }finally{ button.disabled = false; }
}
document.getElementById('btnAddPCFont').addEventListener('click', addLocalFont);
document.getElementById('localFontName').addEventListener('keydown', event => {
  if(event.key === 'Enter'){ event.preventDefault(); addLocalFont(); }
});

// ── Font files ────────────────────────────────────────────────────────────────
// Ids look like "file:<hash>:<name>". The file itself travels inside the project.
let fontLibrary = [];
const loadedFontFiles = new Map();

function fontHash(text){
  let hash = 2166136261;
  for(let i = 0; i < text.length; i++) hash = Math.imul(hash ^ text.charCodeAt(i), 16777619);
  return (hash >>> 0).toString(36);
}
// Variable fonts list an "fvar" table; they need the full weight range declared.
function isVariableFont(buffer){
  const view = new DataView(buffer), signature = view.getUint32(0), woff = signature === 0x774F4646;
  if(!woff && ![0x00010000, 0x4F54544F, 0x74727565].includes(signature)) return false;
  const count = view.getUint16(woff ? 12 : 4);
  for(let i = 0; i < count; i++){
    const offset = woff ? 44 + i * 20 : 12 + i * 16;
    if(offset + 4 > buffer.byteLength) return false;
    if(view.getUint32(offset) === 0x66766172) return true;
  }
  return false;
}
async function registerFontFile(font){
  if(!loadedFontFiles.has(font.id)){
    const buffer = Uint8Array.from(atob(font.dataUrl.split(',')[1]), char => char.charCodeAt(0)).buffer;
    const face = new FontFace(fontDefinition(font.id).family, buffer, isVariableFont(buffer) ? { weight: '100 900' } : {});
    await face.load();
    document.fonts.add(face);
    loadedFontFiles.set(font.id, font);
  }
  ensureFontOption(font.id);
}
function chooseFont(id){
  ensureFontOption(id);
  const select = document.getElementById('fontSelect');
  select.value = id;
  select.dispatchEvent(new Event('change', { bubbles: true }));
}

async function addFontFiles(files){
  const added = [], failed = [];
  for(const file of files){
    const extension = /\.(ttf|otf|woff2?)$/i.exec(file.name)?.[1].toLowerCase();
    try{
      if(!extension) throw new Error('Unsupported type');
      const raw = await new Promise((resolve, reject) => {
        const reader = new FileReader();
        reader.onload = () => resolve(reader.result);
        reader.onerror = () => reject(reader.error);
        reader.readAsDataURL(file);
      });
      const dataUrl = `data:font/${extension};base64,${raw.split(',')[1]}`;
      const name = file.name.replace(/\.[^.]+$/, '').replace(/[-_:]+/g, ' ').trim() || 'My font';
      const font = { id: `file:${fontHash(dataUrl)}:${name}`, dataUrl };
      await registerFontFile(font);
      if(!fontLibrary.some(item => item.id === font.id)) fontLibrary.push(font);
      added.push(font);
    }catch(error){ console.warn('Font not loaded:', file.name, error); failed.push(file.name); }
  }
  if(added.length){
    chooseFont(added.at(-1).id);
    projectStorage.write('fonts', fontLibrary).catch(error => {
      console.warn('Font library not stored:', error);
      notify('Font added for now, but this browser could not store it. Save the project file to keep it.');
    });
    notify(added.length === 1 ? `${fontDefinition(added[0].id).label} added` : `${added.length} fonts added`);
  }
  if(failed.length) notify(`Could not load ${failed.join(', ')}. Use a TTF, OTF, WOFF or WOFF2 font file.`);
}
window.addFontFiles = addFontFiles;

function fontsInUse(){
  const layers = Object.values(state).flatMap(piece => [...piece.layers, ...(piece.deletedLayers || []).map(entry => entry.layer)]);
  return new Set([...layers.map(layer => layer.font), defaultFontSettings.font].filter(Boolean));
}
window.projectFontFiles = () => [...fontsInUse()].filter(id => loadedFontFiles.has(id)).map(id => loadedFontFiles.get(id));

async function removeFontFile(id){
  if(fontsInUse().has(id)){ notify('This font is used in your design. Change that text to another font first.'); return; }
  fontLibrary = fontLibrary.filter(font => font.id !== id);
  document.querySelector(`#fontSelect option[value="${CSS.escape(id)}"]`)?.remove();
  await projectStorage.write('fonts', fontLibrary).catch(() => {});
}

// ── Google Fonts ──────────────────────────────────────────────────────────────
const GOOGLE_FONTS = ['Bebas Neue', 'Righteous', 'Audiowide', 'Monoton', 'Bungee', 'Alfa Slab One', 'Permanent Marker', 'Comfortaa', 'Caveat',
  'Metal Mania', 'Syncopate', 'Josefin Sans', 'Fascinate', 'Abril Fatface', 'Limelight', 'Orbitron', 'Pacifico', 'Special Elite', 'VT323',
  'Press Start 2P', 'Shrikhand', 'Rubik Mono One', 'Space Grotesk', 'Oswald', 'Manjari', 'Chilanka'];
const googleSheets = new Map();
function googleStylesheet(families){
  const link = document.createElement('link');
  link.rel = 'stylesheet';
  link.href = 'https://fonts.googleapis.com/css2?' + families.map(name => `family=${encodeURIComponent(name)}:wght@400;700`).join('&') + '&display=swap';
  return new Promise((resolve, reject) => {
    link.onload = resolve;
    link.onerror = () => { link.remove(); reject(new Error('Font unavailable')); };
    document.head.append(link);
  });
}
function loadGoogleFont(name){
  if(!googleSheets.has(name)){
    const ready = googleStylesheet([name]);
    googleSheets.set(name, ready);
    ready.catch(() => googleSheets.delete(name));
  }
  return googleSheets.get(name).then(() => Promise.all([400, 700].map(weight => document.fonts.load(`${weight} 20px "${name}"`))));
}
// The suggestions share one request, made only when a font picker is opened.
let suggestionsRequested = false;
window.loadFontSuggestions = () => {
  if(suggestionsRequested) return;
  suggestionsRequested = true;
  const ready = googleStylesheet(GOOGLE_FONTS);
  GOOGLE_FONTS.forEach(name => { if(!googleSheets.has(name)) googleSheets.set(name, ready); });
  ready.catch(() => { suggestionsRequested = false; GOOGLE_FONTS.forEach(name => { if(googleSheets.get(name) === ready) googleSheets.delete(name); }); });
};
async function addGoogleFont(){
  const input = document.getElementById('googleFontName'), name = input.value.trim().replace(/\s+/g, ' ');
  if(!name) return;
  try{
    await loadGoogleFont(name);
    chooseFont(`google:${name}`);
    input.value = '';
    notify(`${name} added`);
  }catch(error){ notify(`Could not load “${name}”. Check the spelling on fonts.google.com and your connection.`); }
}

// Loads every font a design refers to, then redraws.
window.loadProjectFonts = async (saved) => {
  const files = [...(saved?.fonts || []), ...fontLibrary].map(font => registerFontFile(font));
  const google = [...fontsInUse()].filter(id => id.startsWith('google:')).map(id => loadGoogleFont(id.slice(7)));
  const results = await Promise.allSettled([...files, ...google]);
  if(results.some(result => result.status === 'rejected')) notify('Some fonts could not be loaded, so a similar font is shown.');
  render();
};
window.restoreFontLibrary = async () => {
  try{ fontLibrary = await projectStorage.read('fonts') || []; }
  catch(error){ console.warn('Font library unavailable:', error); }
};

// ── Visual font list ──────────────────────────────────────────────────────────
function renderFontList(){
  const select = document.getElementById('fontSelect'), list = document.getElementById('fontList');
  const signature = Array.from(select.options, option => `${option.value}|${option.hidden}`).join();
  if(list.dataset.signature !== signature){
    list.dataset.signature = signature;
    list.replaceChildren();
    for(const group of select.querySelectorAll('optgroup')){
      const options = Array.from(group.children).filter(option => !option.hidden);
      if(!options.length) continue;
      list.append(Object.assign(document.createElement('p'), { textContent: group.label, className: 'font-list-heading' }));
      for(const option of options){
        const row = document.createElement('div');
        row.className = 'font-row';
        const button = document.createElement('button');
        button.type = 'button';
        button.dataset.font = option.value;
        button.textContent = option.textContent;
        button.style.fontFamily = fontDefinition(option.value).css;
        button.addEventListener('click', () => {
          chooseFont(option.value);
          if(option.value.startsWith('google:')) loadGoogleFont(option.value.slice(7)).then(render, () => notify('This font needs an internet connection.'));
        });
        row.append(button);
        if(option.value.startsWith('file:')){
          const remove = document.createElement('button');
          remove.type = 'button';
          remove.className = 'font-remove';
          remove.textContent = '×';
          remove.title = remove.ariaLabel = `Remove ${option.textContent}`;
          remove.addEventListener('click', () => removeFontFile(option.value));
          row.append(remove);
        }
        list.append(row);
      }
    }
  }
  list.querySelectorAll('[data-font]').forEach(button => button.setAttribute('aria-pressed', String(button.dataset.font === select.value)));
}
window.renderFontList = renderFontList;
GOOGLE_FONTS.forEach(name => ensureFontOption(`google:${name}`));
document.getElementById('fontFileInput').addEventListener('change', event => { addFontFiles([...event.target.files]); event.target.value = ''; });
document.getElementById('btnAddGoogleFont').addEventListener('click', addGoogleFont);
document.getElementById('googleFontName').addEventListener('keydown', event => { if(event.key === 'Enter'){ event.preventDefault(); addGoogleFont(); } });
