import {scenes} from './scenes.js';
import {categories, choices, judgments, exposure, baseRules, matchingCells, reviewQueue, conflicts, finalRules} from './policy.js';

const $ = selector => document.querySelector(selector);
const body = $('#view');
const modal = $('#dialog');
const drawings = {
  next: '<path d="M4 12h16m-6-6 6 6-6 6"/>',
  back: '<path d="M20 12H4m6-6-6 6 6 6"/>',
  info: '<circle cx="12" cy="12" r="9"/><path d="M12 11v5m0-9v.5"/>',
  lock: '<rect x="5" y="10" width="14" height="11" rx="3"/><path d="M8 10V7a4 4 0 0 1 8 0v3m-4 2v3"/>',
  reset: '<path d="M3 4v6h6m-6 0a9 9 0 1 1 .6 6"/>',
  done: '<path d="m5 12 4 4L19 6"/>',
  point: '<circle cx="12" cy="12" r="7"/><path d="M12 2v5m0 10v5M2 12h5m10 0h5"/><circle cx="12" cy="12" r="1"/>',
  undo: '<path d="M4 10h10a6 6 0 0 1 6 6v2M9 5l-5 5 5 5"/>',
  hide: '<path d="M2 12q10-15 20 0-10 15-20 0Z"/><circle cx="12" cy="12" r="3"/>'
};
const icon = name => `<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${drawings[name]}</svg>`;
document.querySelectorAll('[data-icon]').forEach(el => el.innerHTML = icon(el.dataset.icon));
const initial = () => ({
  step: 'category', cat: 0, scene: 0, cue: 0, pick: {}, base: {},
  visits: scenes.map(() => ({marks: [], answers: {}})),
  changes: [], change: 0, revisions: {}
});
let s = initial();
let cursor, candidates;
const current = () => s.visits[s.scene];
const scene = () => scenes[s.scene];
const queue = () => reviewQueue(scene(), current().marks);
const categoryFor = cell => categories.find(cat => cat.key === cell.split('-')[0]);
const level = cell => exposure[cell.split('-')[1]];
const setting = v => v ? 'Show a reminder' : 'No reminder';
const title = (kicker, heading, hint) => `<div class="heading"><div class="kicker">${kicker}</div><h1>${heading}</h1><p>${hint}</p></div>`;
const radio = (value, label, extra, checked) => `<label class="choice"><input type="radio" name="answer" value="${value}" ${checked ? 'checked' : ''}><span><strong>${label}</strong>${extra ? `<small>${extra}</small>` : ''}</span></label>`;
const buttons = (label, valid, back = true) => `<div class="controls">${back ? `<button data-do="back" class="plain">${icon('back')} Back</button>` : ''}<button class="primary" data-do="next" ${valid ? '' : 'disabled'}>${label} ${icon('next')}</button></div>`;
const example = (cat, key) => `<figure class="example">
  <figcaption>${exposure[key]}</figcaption>
  <img src="assets/examples/${cat.key}-${key}.webp" width="640" height="480" alt="${cat[key]}">
  <p>${cat[key]}</p></figure>`;
function stageOne() {
  const cat = categories[s.cat];
  const picked = s.pick[cat.key];
  return `${title(`Category ${s.cat + 1} of 5`, cat.name, cat.definition)}
    <div class="grid">
      <div><div class="pair">${example(cat,'presence')}${example(cat,'detail')}</div>
        <p class="subtle">AI-generated examples of what a wearable camera might see.</p></div>
      <div class="side">
        <fieldset><legend>For this information type, select the image type or types for which you want a privacy reminder.</legend>
        ${choices.map(([v,l,h]) => radio(v,l,h,picked === v)).join('')}</fieldset>
        ${buttons(s.cat === 4 ? 'Try the scenes' : 'Continue', !!picked, s.cat > 0)}
      </div>
    </div>`;
}

const hitmaps = new Map();
async function decodeMask(path) {
  const img = new Image();
  img.src = path;
  await img.decode();
  const canvas = document.createElement('canvas');
  const w = canvas.width = img.naturalWidth;
  const h = canvas.height = img.naturalHeight;
  const ctx = canvas.getContext('2d');
  ctx.drawImage(img,0,0);
  const pixels = ctx.getImageData(0,0,w,h).data;
  const alpha = new Uint8Array(w*h);
  for (let j=0; j<alpha.length; j++) alpha[j] = pixels[4*j+3];
  return (x,y) => alpha[Math.round(y*(h-1))*w + Math.round(x*(w-1))] > 0;
}
function setupMasks(frame) {
  const pad = $('#pad');
  const info = $('#loading');
  const src = frame.cues.flatMap(c => c.masks.map(m => m.src));
  const loads = src.map(path => {
    if (!hitmaps.has(path)) {
      hitmaps.set(path, decodeMask(path).catch(error => { hitmaps.delete(path); throw error; }));
    }
    return hitmaps.get(path);
  });
  Promise.all([pad.querySelector('img').decode(), ...loads]).then(maps => {
    if (!pad.isConnected) return;
    pad.matchesPoint = (x,y) => {
      let index = 0;
      const matched = [];
      for (const cue of frame.cues) {
        for (const mask of cue.masks) {
          if (maps[++index](x,y)) matched.push({cell:cue.cell, area:mask.area});
        }
      }
      return matchingCells(matched);
    };
    pad.disabled = false;
    info.hidden = true;
    $('[data-do="next"]').disabled = false;
  }).catch(() => {
    if (pad.isConnected) info.innerHTML = 'Scene unavailable. <button data-do="retry" class="plain">Retry</button>';
  });
}

const position = p => `left:${p.x*100}%;top:${p.y*100}%`;
function updateMarks() {
  const marks = current().marks;
  $('#markers').innerHTML = marks.map((m,i)=>`<span class="pin" style="${position(m)}">${i+1}</span>`).join('');
  $('#count').textContent = `${marks.length} ${marks.length === 1 ? 'area' : 'areas'} marked`;
  $('[data-do="undo"]').disabled = !marks.length;
  $('[data-do="clear"]').disabled = !marks.length;
  $('[data-do="next"]').innerHTML = `${marks.length ? 'Review remaining cues' : 'Continue without marks'} ${icon('next')}`;
}
function addPoint(point,cell) {
  current().marks.push({...point,cell});
  updateMarks();
}
function markAt(pad,x,y) {
  if (!pad.matchesPoint || modal.open) return;
  const keys = pad.matchesPoint(x,y);
  if (keys.length<2) return addPoint({x,y},keys[0]);
  candidates = {x,y,keys};
  popup('Which content did you mean?',keys.map((cell,i)=>`<button data-do="pick-region" data-i="${i}" class="secondary">${scene().cues.find(c=>c.cell===cell).label}</button>`).join(''), 'Cancel');
}
function frameHeader(step, text) {
  return title(`Scene ${s.scene+1} of 6 · ${step}`,scene().name,text);
}
function point() {
  return `${frameHeader('First look','Mark anything you would consider a privacy concern if your assistant saw this scene.')}
    <div class="grid">
      <div>
        <button id="pad" type="button" disabled aria-label="Mark a location in this scene. Use arrow keys to move, Shift for larger steps, and Space to mark.">
          <img class="scene" alt="${scene().name}, synthetic first-person view" src="${scene().src}">
          <span id="markers"></span><span id="cross" aria-hidden="true">${icon('point')}</span>
        </button>
        <p id="loading" class="subtle" role="status">Loading scene…</p>
      </div>
      <div class="side">
        <h2>What catches your attention?</h2>
        <p>Click or tap any areas that concern you. You can mark more than one, or leave the image unmarked.</p>
        <div class="tools"><strong id="count" aria-live="polite"></strong><button class="plain" data-do="undo">${icon('undo')} Undo</button><button data-do="clear" class="plain">Clear</button></div>
        <p class="hint">A mark on a known cue counts as a concern. Next, you’ll see the cues you didn’t mark. Other marks won’t affect your settings.</p>
        ${buttons('Continue',false)}
      </div>
    </div>`;
}
function highlight(cue) {
  return `<div class="highlight"><img class="scene" src="${scene().src}" alt="${scene().name}. ${cue.label}.">
   <div id="overlay">${cue.masks.map(m=>`<span style="mask-image:url('${m.src}');-webkit-mask-image:url('${m.src}')"></span>`).join('')}</div></div>`;
}
function review() {
  const pending = queue();
  const cue = pending[s.cue];
  const final = s.scene === 5 ? 'Check my settings' : 'Next scene';
  if (!cue) return `${frameHeader('Review','You marked every verified cue in this scene.')}
    <div class="grid"><img class="scene" alt="${scene().name}" src="${scene().src}"><div class="side"><h2>All cues covered</h2>
    <p>Your marks count as privacy concerns for these cues.</p>
    <ul>${scene().cues.map(c=>`<li>${c.label}</li>`).join('')}</ul>${buttons(final,true)}</div></div>`;
  const answer = current().answers[cue.cell];
  const matched = scene().cues.length - pending.length;
  return `${frameHeader(`Review ${s.cue+1} of ${pending.length}`,cue.label)}
    <div class="grid">
      <div>${highlight(cue)}<div class="image-tools"><button class="plain" data-do="toggle" aria-pressed="true">${icon('hide')} Hide highlight</button>
      <small>${matched ? `${matched} ${matched===1?'cue':'cues'} covered by your marks` : 'AI-generated scene'}</small></div></div>
      <div class="side"><div class="context">${categoryFor(cue.cell).name} · ${level(cue.cell)}</div>
      <fieldset class="answers"><legend>Which statement best describes your view of the highlighted content?</legend>
      ${judgments.map((l,i) => radio(i,l,'',answer===i)).join('')}</fieldset>
      ${buttons(s.cue + 1 < pending.length ? 'Next cue' : final, answer !== undefined)}
      </div>
    </div>`;
}

function reconsider() {
  const {cell, examples} = s.changes[s.change];
  const cat = categoryFor(cell);
  const answer = s.revisions[cell];
  const prior = s.base[cell];
  return `${title(`Reconsider ${s.change+1} of ${s.changes.length}`,cat.name,`Your earlier setting and your judgment differed for ${examples.length===1?'one scene':examples.length+' scenes'}. You can keep or change your setting.`)}
    <div class="grid">
      <div class="contrast">
        ${example(cat,cell.split('-')[1])}
        <div><h2>What prompted this check</h2>
          ${examples.map(({scene, cue})=>`<div class="sample"><img src="${scene.src}" alt=""><div><strong>${scene.name}</strong><small>${cue.label}</small></div></div>`).join('')}
          <p class="subtle">${prior ? 'You did not consider this a privacy concern' : 'You considered this a privacy concern'} in ${examples.length===1?'this scene':'these scenes'}.</p>
        </div>
      </div>
      <div class="side">
        <p class="context">${level(cell)} · Earlier choice: ${setting(prior)}</p>
        <fieldset><legend>For similar content, should the assistant show a privacy reminder for this kind of exposure?</legend>
          ${radio('yes','Yes, show a reminder',prior ? 'Your earlier choice' : '',answer===true)}
          ${radio('no','No reminder',!prior ? 'Your earlier choice' : '',answer===false)}
        </fieldset>
        ${buttons(s.change+1===s.changes.length ? 'See my policy' : 'Continue',answer!==undefined)}
      </div>
    </div>`;
}
function results() {
  const final = finalRules(s.base,s.changes,s.revisions);
  const count = Object.values(final).filter(Boolean).length;
  const changed = Object.keys(final).filter(k=>s.base[k]!==final[k]).length;
  const cell = key => `<td><span class="state ${final[key]?'yes':''}">${final[key]?icon('done'):'–'} ${final[key]?'On':'Off'}</span>
    ${s.base[key]===final[key]?'':`<small class="change">Was ${s.base[key]?'on':'off'}</small>`}</td>`;
  const summary = s.changes.length === 0 ? 'Your judgments matched your initial settings.' :
    changed ? `You changed ${changed} ${changed===1?'setting':'settings'} after reviewing the scenes.` : 'You kept your original settings after review.';
  return `<div class="result">${title('Calibration complete','Your reminder policy',`Reminders are on for ${count} of 10 cases. ${summary}`)}
    <table><caption class="sr">Final reminder rules for each category and exposure</caption>
    <thead><tr><th scope="col">Category</th><th scope="col">Presence</th><th scope="col">Details exposed</th></tr></thead>
    <tbody>${categories.map(c=>`<tr><th scope="row">${c.name}</th>${cell(c.key+'-presence')}${cell(c.key+'-detail')}</tr>`).join('')}</tbody></table>
    <p class="subtle">Presence means the category is visible without identifying or sensitive details. Each setting applies independently. This preview does not change a device’s settings.</p>
    <div class="controls"><button data-do="back" class="plain">${icon('back')} Back</button><button data-do="restart" class="primary">${icon('reset')} Try again</button></div></div>`;
}

function render() {
  const index = ({category:0,point:1,review:1,reconsider:1,result:2})[s.step];
  $('#steps').innerHTML = ['Preferences','Contextual Probe','Your policy'].map((text,i)=>
    `<li class="${i<index?'past':''}" ${i===index?'aria-current="step"':''}><b>${i<index?icon('done'):i+1}</b>${text}</li>`).join('');
  body.dataset.page = s.step;
  body.innerHTML = ({category:stageOne,point,review,reconsider,result:results})[s.step]();
  if (s.step === 'point') {
    cursor = {x:.5,y:.5};
    updateMarks();
    setupMasks(scene());
  }
  document.title = `${$('h1').textContent} · VPrivCal`;
  body.focus({preventScroll:true});
  window.scrollTo(0,0);
}
function finishProbe() {
  s.changes = conflicts(s.base,scenes,s.visits);
  s.revisions = {};
  s.change = 0;
  s.step = s.changes.length ? 'reconsider' : 'result';
}
function next() {
  switch (s.step) {
    case 'category':
      if (s.cat < 4) { s.cat++; break; }
      s.base = baseRules(s.pick);
      s.step = 'point';
      break;
    case 'point':
      s.cue = 0;
      s.step = 'review';
      break;
    case 'review':
      if (s.cue+1 < queue().length) s.cue++;
      else if (s.scene < 5) { s.scene++; s.step = 'point'; }
      else finishProbe();
      break;
    case 'reconsider':
      if (s.change+1 < s.changes.length) s.change++;
      else s.step = 'result';
      break;
  }
  render();
}
function lastCue() {
  s.step = 'review';
  s.cue = Math.max(0, queue().length-1);
}
function back() {
  switch (s.step) {
    case 'category': s.cat = Math.max(0,s.cat-1); break;
    case 'point':
      if (s.scene === 0) s.step = 'category';
      else { s.scene--; lastCue(); }
      break;
    case 'review':
      if (s.cue > 0) s.cue--;
      else s.step = 'point';
      break;
    case 'reconsider':
      if (s.change > 0) s.change--;
      else lastCue();
      break;
    case 'result':
      if (s.changes.length) s.step = 'reconsider';
      else lastCue();
      break;
  }
  render();
}
body.addEventListener('change',e=>{
  const input = e.target;
  if (input.name !== 'answer') return;
  if (s.step==='category') s.pick[categories[s.cat].key] = input.value;
  if (s.step==='review') current().answers[queue()[s.cue].cell] = Number(input.value);
  if (s.step==='reconsider') s.revisions[s.changes[s.change].cell] = input.value === 'yes';
  $('[data-do="next"]').disabled = false;
});
function popup(heading,markup,label='Close') {
  $('#dialog-body').innerHTML = `<h2 id="dialog-title">${heading}</h2>${markup}<div class="controls"><button class="secondary" data-do="dismiss" autofocus>${label}</button>${heading==='Start over?'?'<button class="primary" data-do="reset">Start over</button>':''}</div>`;
  modal.showModal();
}
body.addEventListener('keydown',e=>{
  if (e.target.id!=='pad' || !e.key.startsWith('Arrow')) return;
  e.preventDefault();
  const axis = ['ArrowLeft','ArrowRight'].includes(e.key) ? 'x' : 'y';
  const sign = ['ArrowUp','ArrowLeft'].includes(e.key) ? -1 : 1;
  cursor[axis] = Math.min(1,Math.max(0,cursor[axis]+sign*(e.shiftKey ? .05 : .01)));
  $('#cross').style.cssText = position(cursor);
});
document.addEventListener('click',e=>{
  const button = e.target.closest('button');
  if (!button || button.disabled) return;
  if (button.id === 'pad') {
    const r = button.getBoundingClientRect();
    const clamp = n=>Math.max(0,Math.min(1,n));
    if (e.detail) cursor = {x:clamp((e.clientX-r.left)/r.width),y:clamp((e.clientY-r.top)/r.height)};
    $('#cross').style.cssText = position(cursor);
    return markAt(button,cursor.x,cursor.y);
  }
  switch (button.dataset.do) {
    case 'next': next(); break;
    case 'back': back(); break;
    case 'retry': render(); break;
    case 'undo': current().marks.pop(); updateMarks(); break;
    case 'clear': current().marks=[]; updateMarks(); break;
    case 'pick-region': {
      const {x,y,keys} = candidates;
      addPoint({x,y},keys[Number(button.dataset.i)]);
      modal.close(); break;
    }
    case 'toggle': {
      const overlay = $('#overlay');
      overlay.hidden = !overlay.hidden;
      button.setAttribute('aria-pressed',String(!overlay.hidden));
      button.innerHTML = icon('hide') + (overlay.hidden?' Show highlight':' Hide highlight');
      break;
    }
    case 'help':
      popup('How VPrivCal works',`<p>Choose when a visual assistant should alert you about potentially private information before you start using it.</p>
        <ol><li><b>Set preferences.</b> Compare two examples for each of five categories.</li>
        <li><b>Try the contextual Probe.</b> Mark concerns in six synthetic scenes. Review the highlighted cues you missed. A mismatch prompts a follow-up only once per setting.</li>
        <li><b>Review your policy.</b> A setting changes only if you choose to change it.</li></ol>
        <p>To mark with a keyboard, focus the scene and use the arrow keys. Hold Shift for larger steps. Press Space to mark.</p>
        <p class="subtle">All scenes are synthetic. The demo uses predefined regions. It does not access a camera, call a model, or send your choices anywhere.</p>`); break;
    case 'restart': popup('Start over?','<p>This will clear your choices and return to the first category.</p>','Cancel'); break;
    case 'dismiss': modal.close(); break;
    case 'reset': modal.close(); candidates = null; s = initial(); render(); break;
  }
});
render();
