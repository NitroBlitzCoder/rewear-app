import EmblaCarousel from './vendor/embla-8.6.0.mjs';
import {
  slots,types,colors,patterns,levels,weights,filters,profileFields,protectionOptions,
  defaultsFor,samples,buildLooks
} from './core.mjs?v=2';
import {openLocal,cloudEnabled,openCloud} from './storage.mjs';
import {autoTag,preparePhoto} from './vision.mjs?v=3';

const svg = {
  previous:'<path d="m14 6-6 6 6 6"/>',
  next:'<path d="m10 6 6 6-6 6"/>',
  hanger:'<path d="M9 8a3 3 0 1 1 4.1 2.8L12 12l8.5 4.4a1.5 1.5 0 0 1-.7 2.8H4.2a1.5 1.5 0 0 1-.7-2.8L12 12"/>',
  spark:'<path d="M12 2.5 14.5 9.5 21.5 12 14.5 14.5 12 21.5 9.5 14.5 2.5 12 9.5 9.5 12 2.5Z"/>',
  bookmark:'<path d="M6 5a1 1 0 0 1 1-1h10a1 1 0 0 1 1 1v15l-6-4-6 4z"/>',
  user:'<circle cx="12" cy="8" r="3.5"/><path d="M4.5 20c0-4 3.5-6 7.5-6s7.5 2 7.5 6"/>',
  lock:'<rect x="5.5" y="10" width="13" height="10" rx="2"/><path d="M8.5 10V7a3.5 3.5 0 0 1 7 0v3"/>',
  cloud:'<path d="M6 18h12a4 4 0 1 0-.6-8 5.5 5.5 0 0 0-10.5 1.1A3.5 3.5 0 1 0 6 18Z"/>',
  plus:'<path d="M12 5v14M5 12h14"/>',
  close:'<path d="m6 6 12 12M18 6 6 18"/>',
  check:'<path d="m5 12 4 4L19 6"/>',
  sun:'<circle cx="12" cy="12" r="4"/><path d="M12 2v2m0 16v2M2 12h2m16 0h2M5 5l1.5 1.5m11 11L19 19M5 19l1.5-1.5m11-11L19 5"/>',
  moon:'<path d="M20.4 15.3A8.8 8.8 0 0 1 8.7 3.6 8.8 8.8 0 1 0 20.4 15.3Z"/>',
  wind:'<path d="M3 9h13a2.5 2.5 0 1 0-2.5-2.5M3 13.5h16a2 2 0 1 1-2 2M3 18h9"/>',
  rain:'<path d="M7 15H6a4 4 0 1 1 1.1-7.8 5 5 0 0 1 9.5 1.4A3.2 3.2 0 1 1 18 15h-2M9 16l-1 3m5-3-1 3m5-3-1 3"/>'
};
const icon = name => `<svg viewBox="0 0 24 24" width="20" height="20" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="1.65" stroke-linecap="round" stroke-linejoin="round">${svg[name] ?? ''}</svg>`;
const h = value => String(value ?? '').replace(/[&<>"']/g,char=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[char]));
const root = document.querySelector('#main');
const dialog = document.querySelector('#editor');
const nav = document.querySelector('#navigation');
const toast = document.querySelector('#toast');

const state = {
  view:'closet', layout:'rail', items:[], saved:[], profile:{}, category:'all',
  demo:true, profileSeen:false, options:{time:'day',weather:'mild',conditions:'any',formality:'1',palette:'any',anchor:''},
  result:null, draft:null, user:null, cloudPending:false, cloudReady:false, busy:false, cloudError:''
};
let localStore, store, cloud, authGeneration = 0, toastTimer;

const profileLabels = {
  gender:'Gender', style:'Styling preference', skin:'Skin tone', build:'Body build',
  fit:'Preferred fit', color:'Preferred palette', temperature:'Temperature comfort'
};
const defaults = {name:'',type:'',color:'other',pattern:'other',formality:1,weight:1,fit:'Unknown',style:'Any',protection:'none',image:''};
const mapOptions = list => Object.fromEntries(list.map(value=>[value,value]));
const options = (list,selected) => Object.entries(list).map(([value,label])=>
  `<option value="${h(value)}"${String(selected)===value?' selected':''}>${h(label)}</option>`).join('');
const selector = (name,label,values,selected) =>
  `<label class="field"><span>${h(label)}</span><select name="${h(name)}">${options(values,selected)}</select></label>`;
const action = (key,label,iconName,kind='secondary') =>
  `<button type="button" class="button ${kind}" data-action="${key}">${iconName?icon(iconName):''}${label}</button>`;
const feedback = (message) => {
  toast.textContent = message;
  toast.classList.add('visible');
  clearTimeout(toastTimer);
  toastTimer = setTimeout(()=>toast.classList.remove('visible'),4000);
};

const itemsInUse = () => state.demo ? samples : state.items;
const lookup = id => [...state.items,...samples].find(item=>item.id===id);
const safePhoto = item => {
  if (item.demo) return item.image;
  return /^data:image\/jpeg;base64,[A-Za-z0-9+/=]+$/.test(item.image) && item.image.length < 320_000 ? item.image : '';
};
const itemPhoto = (item, decorative=false, cutout=false) => {
  const photo = safePhoto(item);
  const source = cutout && item.demo ? photo.replace('/assets/','/assets/cutouts/') : photo;
  return source ? `<img src="${h(source)}" alt="${decorative?'':h(item.name)}" decoding="async">`
    : `<span class="photo-placeholder" aria-label="No photo">${icon('hanger')}</span>`;
};

function heading(title,description) {
  return `<header class="view-head"><div><h1>${title}</h1><p>${description}</p></div></header>`;
}
function guide() {
  return state.profileSeen?'':`<div class="setup">
    <div><strong>Make it yours</strong><p>Tell us how you like clothes to fit and which colors you reach for.</p></div>
    <div class="setup-actions">${action('profile','Set style preferences',null,'text')}${action('skip-profile','Skip',null,'text muted')}</div>
  </div>`;
}
function closet() {
  const all = itemsInUse();
  const counts = Object.fromEntries(Object.keys(slots).map(slot=>[slot,all.filter(item=>types[item.type]===slot).length]));
  const visible = state.category==='all'?all:all.filter(item=>types[item.type]===state.category);
  const rail = state.layout === 'rail';
  const cards = visible.map(item=>`
    <button class="item" type="button" data-item="${h(item.id)}">
      <div class="item-art ${item.demo?'sample':''}">${itemPhoto(item,true,rail)}</div>
      <div class="item-label"><div><strong>${h(item.name)}</strong><small>${h(item.type)}${item.protection && item.protection!=='none'?` · ${h(protectionOptions[item.protection])}`:''}</small></div>
      <span class="swatch" style="background:${colors[item.color] ?? colors.other}" title="${h(item.color)}"></span></div>
    </button>`);
  return `<header class="closet-intro">
    <h1>The <em>wardrobe.</em></h1>
    <div class="intro-actions">${action('add','Add clothing','plus','primary')} ${action('outfits','Style an outfit',null,'secondary')}</div>
  </header>
    <section class="closet-tools" aria-label="Wardrobe display">
      <div class="segmented" aria-label="Select wardrobe">
        <button type="button" data-demo="false" aria-pressed="${!state.demo}">My clothes <span>${state.items.length}</span></button>
        <button type="button" data-demo="true" aria-pressed="${state.demo}">Sample wardrobe</button>
      </div>
      <div class="segmented" aria-label="Browse layout">
        <button type="button" data-layout="rail" aria-pressed="${rail}">Rail</button>
        <button type="button" data-layout="grid" aria-pressed="${!rail}">Grid</button>
      </div>
    </section>
    <div class="category-tabs" aria-label="Filter by clothing category">
      ${[['all','All items'],...Object.entries(slots)].map(([slot,label])=>`<button type="button" data-category="${slot}" aria-pressed="${state.category===slot}">${label}${slot==='all'?'':` <span>${counts[slot]}</span>`}</button>`).join('')}
    </div>
    ${visible.length ? (rail ? `<section class="wardrobe-rail" aria-label="Clothing rail" tabindex="0">
      <div class="rail-viewport"><div class="rail-track">${cards.map(card=>`<div class="rail-slide">${card}</div>`).join('')}</div></div>
      <div class="rail-controls">
        <button type="button" class="rail-arrow" data-rail-step="-1" aria-label="Previous garment">${icon('previous')}</button>
        <p class="rail-counter" aria-live="polite"></p>
        <button type="button" class="rail-arrow" data-rail-step="1" aria-label="Next garment">${icon('next')}</button>
      </div>
    </section>` : `<section class="wardrobe-grid" aria-label="Clothing items">${cards.join('')}</section>`) : `<div class="empty">${icon('hanger')}<h2>${all.length?'No items in this category':'Start with something you wear often'}</h2><p>${all.length?'Choose a different category to see more.':'Photograph a favorite top, a bottom, and a pair of shoes to start making outfits.'}</p>${all.length?'':action('add','Add your first item','plus','primary')}</div>`}` + guide();
}

let carousel;
let railScope;
function mountRail(start, previousScope) {
  const rail = root.querySelector('.wardrobe-rail');
  if (!rail) return;
  railScope = `${state.user?.uid ?? 'device'}:${state.demo}:${state.category}`;
  const slides = [...rail.querySelectorAll('.rail-slide')];
  const [previous,next] = rail.querySelectorAll('.rail-arrow');
  const counter = rail.querySelector('.rail-counter');
  const viewport = rail.querySelector('.rail-viewport');
  const motion = matchMedia('(prefers-reduced-motion: reduce)');
  carousel = EmblaCarousel(viewport, {
    align:'center', containScroll:false, duration:42,
    startIndex:previousScope===railScope?Math.min(start,slides.length-1):0,
    breakpoints:{'(prefers-reduced-motion: reduce)':{duration:0}}
  });
  const update = () => {
    const index = carousel.selectedScrollSnap();
    slides.forEach((slide,i)=>slide.toggleAttribute('data-current',i===index));
    previous.disabled = !carousel.canScrollPrev();
    next.disabled = !carousel.canScrollNext();
    counter.textContent = `${index+1} / ${slides.length}`;
  };
  const step = direction => direction < 0 ? carousel.scrollPrev() : carousel.scrollNext();
  previous.addEventListener('click',()=>step(-1));
  next.addEventListener('click',()=>step(1));
  rail.addEventListener('keydown',event=>{
    if (event.key !== 'ArrowLeft' && event.key !== 'ArrowRight') return;
    event.preventDefault();
    step(event.key==='ArrowLeft'?-1:1);
  });
  const paint = () => {
    if (motion.matches) return;
    const frame = viewport.getBoundingClientRect();
    const center = frame.left + frame.width/2;
    const offsets = slides.map(slide=>{
      const box = slide.getBoundingClientRect();
      return Math.max(-2,Math.min(2,(box.left + box.width/2 - center)/box.width));
    });
    slides.forEach((slide,i)=>{
      const distance = Math.abs(offsets[i]);
      slide.style.setProperty('--rail-lift', `${distance*19}px`);
      slide.style.setProperty('--rail-tilt', `${offsets[i]*5}deg`);
      slide.style.setProperty('--rail-yaw', `${offsets[i]*11}deg`);
      slide.style.setProperty('--rail-scale', String(1-distance*.105));
      slide.style.setProperty('--rail-opacity', String(1-distance*.16));
    });
  };
  carousel.on('select',update).on('scroll',paint).on('settle',paint).on('reInit',()=>{
    update();
    paint();
  });
  update();
  paint();
}
function lookCard(look) {
  const saved = state.saved.some(item=>item.id===look.id);
  return `<article class="look-card">
    <div class="look-art" aria-label="Outfit pieces">${look.items.map(item=>`<figure class="${item.demo?'sample':''}">${itemPhoto(item,true)}<figcaption>${h(item.name)}</figcaption></figure>`).join('')}</div>
    <div class="look-content"><div class="look-title"><h3>${h(look.title)}</h3>
      <button class="icon-button ${saved?'selected':''}" type="button" data-save="${h(look.id)}" aria-pressed="${saved}" aria-label="${saved?'Remove saved look':'Save look'}" title="${saved?'Remove saved look':'Save look'}">${icon('bookmark')}</button></div>
      <p>${look.reasons.map(h).join(' ')}</p>${look.tip?`<p class="wear-tip">${h(look.tip)}</p>`:''}</div></article>`;
}
function outfits() {
  const primary = state.result?.looks[0];
  const heroPieces = primary?.items.slice(0,4) ?? samples.slice(0,3);
  const filterLabel = [['time','Time of day'],['weather','Temperature'],['formality','Dress code'],['palette','Color palette']];
  const anchorOptions = Object.fromEntries([['','Any item'],...itemsInUse().map(item=>[item.id,item.name])]);
  const wardrobe = state.demo?'Sample wardrobe':'My clothes';
  const weatherIcons = {calm:'sun',wind:'wind',rain:'rain',windrain:'rain'};
  return heading('Outfit <em>studio.</em>','Build a look around the forecast, the occasion, or a piece you already love.') +
    `<div class="studio-layout">
      <figure class="feature" aria-label="${primary?'Suggested outfit preview':'Example outfit'}">
        <div class="feature-art">${heroPieces.map(item=>`<div class="${item.demo?'sample':''}">${itemPhoto(item)}</div>`).join('')}</div>
        <figcaption><span>${primary?'On the board':'Sample outfit'}</span><strong>${h(primary?.title ?? 'Ivory, indigo & white')}</strong></figcaption>
      </figure>
      <form class="filter-form" id="filters">
        <div class="form-grid">
          ${filterLabel.map(([key,label])=>selector(key,label,filters[key],state.options[key])).join('')}
          <fieldset class="condition-field">
            <legend>Wind & rain</legend>
            <div class="condition-options">${Object.entries(filters.conditions).map(([value,label])=>`
              <label class="condition-option"><input type="radio" name="conditions" value="${value}"${value===state.options.conditions?' checked':''}>
                <span>${weatherIcons[value]?icon(weatherIcons[value]):''}${label}</span>
              </label>`).join('')}</div>
            <small>Mark weather protection on outerwear and shoes in your wardrobe.</small>
          </fieldset>
          ${selector('anchor','Build around',anchorOptions,state.options.anchor)}
          ${selector('closet','Wardrobe', {mine:'My clothes',sample:'Sample wardrobe'},state.demo?'sample':'mine')}
        </div>
        <div class="filter-footer"><button class="button primary" type="submit">Find outfits</button></div>
      </form>
    </div>
    <section class="results" aria-labelledby="results-title">
      <div class="section-head"><h2 id="results-title">${state.result?'Suggested outfits':'Your outfits'}</h2><span>${h(wardrobe)}${state.result?.looks.length?` · ${state.result.looks.length} looks`:''}</span></div>
      ${state.result ? (state.result.looks.length ? `<div class="looks-grid">${state.result.looks.map(lookCard).join('')}</div>` : `<div class="empty"><h3>No complete outfit found</h3><p>${state.result.missing.length?`Your wardrobe needs ${h(state.result.missing.join(' and '))} for these filters. Add clothing or edit the tags on a suitable piece.`:'Try a different temperature, dress code, palette, or piece to build around.'}</p></div>`)
      : '<p class="muted">Choose your filters, then find outfits to see combinations here.</p>'}
    </section>`;
}
function savedLooks() {
  const looks = state.saved.map(record=>({...record,items:record.itemIds.map(lookup).filter(Boolean)}));
  return heading('Saved <em>looks.</em>','Keep the combinations you want to wear again.') +
    (looks.length ? `<div class="looks-grid">${looks.map(look=>
      look.items.length===look.itemIds.length ? lookCard(look) :
      `<article class="unavailable"><h2>${h(look.title)}</h2><p>A piece from this outfit is no longer in your wardrobe.</p><button type="button" class="button secondary" data-save="${h(look.id)}">Remove look</button></article>`).join('')}</div>`
      : `<div class="empty">${icon('bookmark')}<h2>Nothing saved yet</h2><p>Find outfits in the studio and bookmark the ones you like.</p>${action('outfits','Open outfit studio','spark','primary')}</div>`);
}
function profile() {
  const status = state.cloudPending?'Connecting to Firebase…':state.user&&state.cloudReady?'Synced to your Google account':state.user?'Cloud wardrobe unavailable':cloudEnabled?'Local wardrobe':'Local wardrobe · cloud setup optional';
  return heading('Style <em>profile.</em>','Use the fields you want to share. You can leave any of them blank.') +
    `<form class="profile-form" id="profile-form">
      <div class="form-grid">
        ${Object.entries(profileFields).map(([key,values])=>selector(key,profileLabels[key],{'':'Skip',...mapOptions(values)},state.profile[key])).join('')}
      </div>
      <p class="muted">Fit, palette, styling preference, and temperature comfort help rank outfits. Gender, skin tone, and build are optional profile notes.</p>
      <button class="button primary" type="submit">${icon('check')} Save profile</button>
    </form>
    <section class="account" aria-labelledby="account-title">
      <div><h2 id="account-title">Storage and account</h2><p>${h(status)}</p>
      <p class="muted">${state.user?'This cloud wardrobe is separate from this browser’s local wardrobe.':'Local photos and preferences are saved in this browser. Signing in opens a separate cloud wardrobe.'}</p>
      ${state.cloudError?`<p class="error" role="alert">${h(state.cloudError)}</p>`:''}</div>
      <div class="account-actions">
      ${state.user ? action('refresh','Refresh from cloud','cloud')+action('logout','Sign out',null)
      : cloudEnabled ? action('login','Continue with Google','cloud','primary')
      : '<span class="muted">Firebase is unconfigured.</span>'}
      </div>
    </section>`;
}

function render() {
  const previousIndex = carousel?.selectedScrollSnap() ?? 0;
  const previousScope = railScope;
  carousel?.destroy();
  carousel = undefined;
  const links = [['closet','Wardrobe'],['outfits','Outfit studio'],['saved','Saved looks']];
  nav.innerHTML = links.map(([id,title])=>`<button type="button" class="nav-button" data-view="${id}"${state.view===id?' aria-current="page"':''}>${title}</button>`).join('');
  const profileButton = document.querySelector('[data-view="profile"]');
  profileButton.toggleAttribute('aria-current',state.view==='profile');
  if (state.view==='profile') profileButton.setAttribute('aria-current','page');
  document.querySelector('.device-note').innerHTML = state.user ? `${icon('cloud')} Cloud wardrobe` : `${icon('lock')} Stored on this device`;
  root.innerHTML = ({closet,outfits,saved:savedLooks,profile})[state.view]();
  mountRail(previousIndex,previousScope);
  if (state.busy || state.cloudPending || state.user && !state.cloudReady) {
    root.querySelectorAll('[data-action="add"],#profile-form [type="submit"],[data-save]').forEach(button=>{button.disabled=true;});
  }
  if (state.busy || state.cloudPending || cloudEnabled && !cloud) root.querySelectorAll('.account-actions button').forEach(button=>{button.disabled=true;});
}
function navigate(view) {
  const apply = () => {
    state.view = view;
    render();
    root.focus({preventScroll:true});
    window.scrollTo(0,0);
  };
  if (state.view !== view && document.startViewTransition &&
      !matchMedia('(prefers-reduced-motion: reduce)').matches) {
    document.startViewTransition(apply);
  } else {
    apply();
  }
}
function resetResults() {
  if (!itemsInUse().some(item=>item.id===state.options.anchor)) state.options.anchor = '';
  if (state.result) state.result = buildLooks(itemsInUse(),state.options,state.profile);
}
function useDemo(value) {
  state.demo = value;
  state.category = 'all';
  resetResults();
}
function editable(item) {
  state.draft = {
    item:item?{...defaults,...item}:{...defaults,id:crypto.randomUUID()}, phase:item?'ready':'choose',
    working:false, notice:'', alternatives:[]
  };
  renderEditor();
  dialog.showModal();
}

function renderEditor() {
  const {item,phase,working,notice,alternatives} = state.draft;
  const isSample = Boolean(item.demo);
  dialog.innerHTML = `<div class="dialog-head"><h2 id="editor-title">${isSample?'Sample garment':phase==='choose'?'Add clothing':state.items.some(other=>other.id===item.id)?'Edit clothing':'Review clothing tags'}</h2>
    <button class="icon-button" type="button" data-action="close" aria-label="Close" ${state.busy?'disabled':''}>${icon('close')}</button></div>
    ${phase==='choose'? `<div class="upload-area"><span class="upload-icon">${icon('hanger')}</span><h3>One garment per photo</h3><p>Lay the piece flat on a plain background and photograph it in natural light.</p>
      <label class="button primary file-button">${icon('plus')} Choose a photo<input id="photo-input" type="file" accept="image/jpeg,image/png,image/webp" ${state.busy?'disabled':''}></label><p class="muted">JPG, PNG, or WebP · up to 16 MB</p></div>`
    : `<form id="item-form" class="item-form"><div class="editor-photo ${isSample?'sample':''}">${itemPhoto(item)}</div>
      <div class="editor-fields"><fieldset ${isSample?'disabled':''}>
        <label class="field"><span>Item name</span><input name="name" required maxlength="80" value="${h(item.name)}" placeholder="e.g. Olive chore jacket"></label>
        ${selector('type','Clothing type',{'':'Choose a type',...mapOptions(Object.keys(types))},item.type)}
        ${selector('color','Main color',Object.fromEntries(Object.keys(colors).map(color=>[color,color[0].toUpperCase()+color.slice(1)])),item.color)}
        ${selector('pattern','Pattern',patterns,item.pattern)}
        ${selector('formality','Dress code',levels,item.formality)}
        ${selector('weight','Warmth',weights,item.weight)}
        ${selector('protection','Weather protection',protectionOptions,item.protection)}
        ${selector('fit','Fit',mapOptions(['Unknown','Fitted','Regular','Relaxed']),item.fit)}
        ${selector('style','Styling',mapOptions(['Any','Feminine','Masculine']),item.style)}
      </fieldset>
      ${isSample?'':`<div class="recognition"><button class="button secondary" type="button" data-action="scan" ${working||state.busy?'disabled':''}>${icon('spark')} ${working?'Reading photo…':'Suggest tags'}</button>
      <small>First use downloads a vision model. Analysis runs in your browser.</small>
      ${alternatives.length?`<small>Other possible types: ${alternatives.map(h).join(', ')}</small>`:''}</div>`}</div>
      ${isSample?'':`<div class="editor-actions">${state.items.some(other=>other.id===item.id)?action('delete','Delete item',null,'text danger'):''}<button class="button primary" type="submit" ${state.busy?'disabled':''}>Save clothing</button></div>`}</form>`}
    <p class="editor-status" role="status" aria-live="polite">${h(notice)}</p>`;
}

function syncDraft(form) {
  const fields = Object.fromEntries(new FormData(form));
  Object.assign(state.draft.item,fields,{formality:Number(fields.formality),weight:Number(fields.weight)});
}

async function loadWardrobe(workspace) {
  const [items,saved,settings] = await Promise.all([workspace.all('items'),workspace.all('looks'),workspace.get('settings','profile')]);
  return {items,saved,profile:settings?.values??{},profileSeen:Boolean(settings?.seen)};
}
function applyWardrobe(data) {
  Object.assign(state,data);
  state.items.sort((a,b)=>b.createdAt-a.createdAt || a.name.localeCompare(b.name));
  state.saved.sort((a,b)=>b.savedAt-a.savedAt);
  state.demo = !state.items.length;
  state.result = null;
  state.options.anchor = '';
  state.category = 'all';
}
async function switchAccount(user) {
  const generation = ++authGeneration;
  if (dialog.open) dialog.close();
  state.user = user;
  state.cloudReady = false;
  state.cloudPending = true;
  state.cloudError = '';
  store = null;
  applyWardrobe({items:[],saved:[],profile:{},profileSeen:false});
  render();
  try {
    const target = user ? cloud.store(user.uid) : localStore;
    const records = await loadWardrobe(target);
    if (generation!==authGeneration) return;
    store = target;
    applyWardrobe(records);
    state.cloudReady = Boolean(user);
  } catch {
    if (generation!==authGeneration) return;
    state.cloudError = user ? 'Could not load your cloud wardrobe. Check your connection or sign out to use local storage.' : 'This browser blocked local storage.';
  } finally {
    if (generation===authGeneration) {
      state.cloudPending = false;
      render();
    }
  }
}

async function write(change) {
  if (state.busy) return;
  if (!store) {
    feedback('Storage is unavailable. Try refreshing the app.');
    return;
  }
  state.busy = true;
  render();
  try {
    await change(store);
  } catch {
    feedback(state.user?'Cloud storage could not be updated. Check your connection and try again.':'This browser could not save your changes.');
  } finally {
    state.busy = false;
    render();
    if (dialog.open && state.draft && !state.draft.working) renderEditor();
  }
}

async function choosePhoto(file) {
  if (!file || state.busy || !state.draft) return;
  const draft = state.draft;
  draft.notice = 'Preparing photo…';
  renderEditor();
  try {
    const image = await preparePhoto(file);
    if (state.draft!==draft) return;
    const name = file.name.replace(/\.[^.]+$/,'').replace(/[-_]+/g,' ').trim();
    draft.item.image = image;
    draft.item.name = /^(?:img|pxl|dsc|image|photo|screenshot)\b|^(?:img|pxl|dsc)\d/i.test(name)?'':name.slice(0,80);
    draft.phase = 'ready';
    draft.notice = '';
  } catch (error) {
    draft.notice = error.message;
  }
  if (state.draft===draft) renderEditor();
}

let activeScan = null;
async function scan() {
  const draft = state.draft;
  if (activeScan || !draft || draft.working) {
    feedback('Photo recognition is already running.');
    return;
  }
  syncDraft(dialog.querySelector('#item-form'));
  const previous = {...draft.item};
  activeScan = draft;
  draft.working = true;
  draft.notice = 'Loading photo recognition. The first download can take a minute.';
  renderEditor();
  try {
    const result = await autoTag(draft.item.image,event=>{
      if (state.draft!==draft) return;
      const status = dialog.querySelector('.editor-status');
      if (event.status==='classifying') status.textContent = 'Looking for clothing type, color, and pattern…';
      if (event.status==='progress' && event.total > 5_000_000 && Number.isFinite(event.progress)) {
        status.textContent = `Downloading a model file… ${Math.round(event.progress)}%`;
      }
    });
    if (state.draft!==draft) return;
    syncDraft(dialog.querySelector('#item-form'));
    for (const key of ['type','color','pattern']) {
      if (result[key] && result[key]!=='other' && draft.item[key]===previous[key]) draft.item[key] = result[key];
    }
    if (!draft.item.name && result.type) draft.item.name = result.type;
    if (result.type && !state.items.some(item=>item.id===draft.item.id) && draft.item.formality===1 && draft.item.weight===1) {
      [draft.item.formality,draft.item.weight] = defaultsFor(draft.item.type);
    }
    draft.alternatives = result.alternatives.filter(label=>label!==draft.item.type);
    draft.notice = result.type?'Review the suggested tags before saving.':'Could not suggest a clothing type. Choose one from the list.';
  } catch {
    if (state.draft!==draft) return;
    syncDraft(dialog.querySelector('#item-form'));
    draft.notice = 'Recognition could not run. You can fill in the tags and save this photo.';
  } finally {
    activeScan = null;
    draft.working = false;
    if (state.draft===draft) renderEditor();
  }
}

async function saveItem(form) {
  syncDraft(form);
  const item = {...state.draft.item,name:state.draft.item.name.trim()};
  if (!item.name || !Object.hasOwn(types,item.type)) {
    state.draft.notice = 'Add a name and choose a clothing type.';
    renderEditor();
    return;
  }
  item.createdAt ??= Date.now();
  const existing = state.items.some(other=>other.id===item.id);
  await write(async workspace=>{
    await workspace.put('items',item.id,item);
    state.items = [item,...state.items.filter(other=>other.id!==item.id)].sort((a,b)=>b.createdAt-a.createdAt);
    if (!existing) useDemo(false);
    resetResults();
    dialog.close();
    feedback(existing?'Clothing updated.':'Clothing added to your wardrobe.');
  });
}

async function toggleSaved(id) {
  const saved = state.saved.some(look=>look.id===id);
  if (saved) {
    await write(async workspace=>{
      await workspace.drop('looks',id);
      state.saved = state.saved.filter(look=>look.id!==id);
      feedback('Look removed.');
    });
    return;
  }
  const look = state.result?.looks.find(candidate=>candidate.id===id);
  if (!look) return;
  const record = {id,title:look.title,itemIds:look.items.map(item=>item.id),reasons:look.reasons,tip:look.tip,savedAt:Date.now()};
  await write(async workspace=>{
    await workspace.put('looks',id,record);
    state.saved = [record,...state.saved];
    feedback('Look saved.');
  });
}

const actions = {
  add:()=>editable(),
  close:()=>dialog.close(),
  profile:()=>navigate('profile'),
  outfits:()=>navigate('outfits'),
  'skip-profile':()=>write(async workspace=>{
    await workspace.put('settings','profile',{values:state.profile,seen:true});
    state.profileSeen = true;
  }),
  scan,
  delete:async ()=>{
    const item = state.draft?.item;
    if (!item || item.demo || !window.confirm(`Delete ${item.name} from this wardrobe?`)) return;
    await write(async workspace=>{
      await workspace.drop('items',item.id);
      state.items = state.items.filter(other=>other.id!==item.id);
      resetResults();
      dialog.close();
      feedback('Clothing deleted.');
    });
  },
  login:async ()=>{
    if (!cloud || state.cloudPending) return;
    state.cloudPending = true;
    state.cloudError = '';
    render();
    try {
      await cloud.signIn();
    } catch (error) {
      state.cloudPending = false;
      state.cloudError = error.code==='auth/unauthorized-domain'?'This domain is missing from Firebase Authentication’s authorized domains.':'Google sign-in could not finish. Try again and allow the sign-in popup.';
      render();
    }
  },
  logout:async ()=>{
    try { await cloud.signOut(); } catch { feedback('Sign-out failed. Try again.'); }
  },
  refresh:()=>switchAccount(state.user)
};
document.addEventListener('click',event=>{
  const button = event.target.closest('button');
  if (!button || button.disabled) return;
  const {view,action,demo,category,item,save,layout} = button.dataset;
  if (view) navigate(view);
  if (action) actions[action]?.();
  if (demo!==undefined) { useDemo(demo==='true'); render(); }
  if (layout && layout !== state.layout) {
    state.layout = layout;
    render();
    root.querySelector(`[data-layout="${layout}"]`)?.focus();
  }
  if (category) { state.category = category; render(); }
  if (item && lookup(item)) editable(lookup(item));
  if (save) toggleSaved(save);
});
document.addEventListener('change',event=>{
  const field = event.target;
  if (field.id==='photo-input') choosePhoto(field.files[0]);
  if (field.form?.id==='filters' && field.name==='closet') {
    const fields = Object.fromEntries(new FormData(field.form));
    delete fields.closet;
    state.options = fields;
    useDemo(field.value==='sample');
    render();
    root.querySelector('select[name="closet"]')?.focus();
  }
  if (field.form?.id==='item-form' && field.name==='type' && !state.items.some(item=>item.id===state.draft.item.id)) {
    const [formality,weight] = defaultsFor(field.value);
    field.form.elements.formality.value = formality;
    field.form.elements.weight.value = weight;
  }
});
document.addEventListener('submit',event=>{
  const form = event.target;
  if (!['filters','profile-form','item-form'].includes(form.id)) return;
  event.preventDefault();
  if (form.id==='filters') {
    const fields = Object.fromEntries(new FormData(form));
    delete fields.closet;
    state.options = fields;
    state.result = buildLooks(itemsInUse(),state.options,state.profile);
    render();
    root.querySelector('.results').scrollIntoView({behavior:'instant',block:'nearest'});
    root.querySelector('#filters button').focus({preventScroll:true});
  }
  if (form.id==='profile-form') {
    const values = Object.fromEntries([...new FormData(form)].filter(([,value])=>value));
    write(async workspace=>{
      await workspace.put('settings','profile',{values,seen:true});
      state.profile = values;
      state.profileSeen = true;
      resetResults();
      feedback('Style profile saved.');
    });
  }
  if (form.id==='item-form') saveItem(form);
});
dialog.addEventListener('close',()=>{ state.draft = null; });
dialog.addEventListener('cancel',event=>{if (state.busy) event.preventDefault();});

for (const wrapper of document.querySelectorAll('[data-icon]')) wrapper.innerHTML = icon(wrapper.dataset.icon);
try {
  localStore = await openLocal();
  await switchAccount(null);
} catch {
  render();
  feedback('Local storage could not open in this browser.');
}
if (cloudEnabled) {
  try {
    cloud = await openCloud();
    render();
    cloud.watch(user=>{
      if (user || state.user || state.cloudPending) switchAccount(user);
    });
  } catch {
    state.cloudError = 'Firebase could not load. The local wardrobe is still available.';
    render();
  }
}
