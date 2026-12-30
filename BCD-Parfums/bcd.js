'use strict';
const $ = (sel, scope=document) => scope.querySelector(sel);
const $$ = (sel, scope=document) => Array.from(scope.querySelectorAll(sel));
const findPerfume = id => perfumes.find(p => p.id===id);
const icon = (id,css='') => `<svg class="icon ${css}" aria-hidden="true"><use href="#${id}"/></svg>`;
const normalise = s => s.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g,'').replace(/œ/g,'oe').replace(/[^a-z0-9]+/g,' ').trim();
const plural = (n,word) => n+' '+word+(n>1?'s':'');
const reduced = matchMedia('(prefers-reduced-motion: reduce)');
const large = matchMedia('(min-width: 761px)');
const panel = $('#panel'), view = $('#view'), searchInput = $('#filtre'), familySelect = $('#family-select');
const root = document.documentElement;
const key = 'bcd.selection.v1';
let selection = new Set(), active = 0, expanded = false, notification;
const state = {family:'', query:''};
let pages = [], anchorEl, answers = [], quickQuery = '';

function readSelection(){
  try{
    const list = JSON.parse(localStorage.getItem(key) || '[]');
    selection = new Set(Array.isArray(list) ? list.filter(findPerfume) : []);
  } catch { selection = new Set(); }
}
readSelection();
function heartAttrs(p){
  const has = selection.has(p.id);
  return `data-save="${p.id}" aria-pressed="${has}" aria-label="${has?'Retirer':'Ajouter'} ${p.name} ${has?'de':'à'} ma sélection"`;
}
function refreshHearts(){
  $$('[data-save]').forEach(button=>{
    const p=findPerfume(button.dataset.save);
    const yes=selection.has(p.id);
    button.classList.toggle('on',yes);
    button.setAttribute('aria-pressed',String(yes));
    button.setAttribute('aria-label',(yes?'Retirer ':'Ajouter ')+p.name+(yes?' de':' à')+' ma sélection');
    if($('span',button)) $('span',button).textContent=yes?'Retirer de ma sélection':'Ajouter à ma sélection';
  });
  const count = selection.size;
  $$('[data-count]').forEach(el=>{el.textContent=count; el.hidden=!count});
  const btn = $('.selection-key');
  btn.classList.toggle('on',count>0);
  btn.setAttribute('aria-label','Ma sélection, '+plural(count,'parfum'));
}
function notify(text){
  let notice = $('#notice');
  if(panel.open !== (notice.parentNode === panel)) (panel.open?panel:document.body).append(notice);
  notice.textContent=text;notice.classList.add('visible');
  clearTimeout(notification);
  notification=setTimeout(()=>notice.classList.remove('visible'),2200);
}
function save(id){
  const adding=!selection.has(id);
  if(adding) selection.add(id); else selection.delete(id);
  let persisted=true;
  try {localStorage.setItem(key,JSON.stringify([...selection]))} catch {persisted=false}
  if(panel.open && pages.at(-1)?.name==='selection'){
    const idx = $$('[data-save]',view).findIndex(e=>e.dataset.save===id);
    const scroll = $('.sheet-content',view)?.scrollTop;
    renderPage();
    if(scroll) $('.sheet-content',view).scrollTop=scroll;
    const buttons=$$('[data-save]',view);
    buttons[Math.min(idx,buttons.length-1)]?.focus({preventScroll:true});
  }
  refreshHearts();
  notify(findPerfume(id).name+(adding?' dans ta sélection':' retiré de ta sélection')+(persisted?'':' · Pour cette visite uniquement'));
}
addEventListener('storage',e=>{
  if(e.key!==key && e.key!==null) return;
  readSelection();
  if(pages.at(-1)?.name==='selection') renderPage();
  refreshHearts();
});

// Le visuel des six variantes est commun. Chaque étiquette est nette même en plein écran.
function bottle(p){
  const x = [75,467,859][p.bottle%3] / 934*100;
  const y = (p.bottle<3?46:647)/704*100;
  const size = p.name.length>11 ? 14.8 : 16;
  return `<span class="pack" aria-hidden="true" style="--x:${x}%;--y:${y}%">
    <span class="glass"></span><svg viewBox="0 0 320 550">
    <text x="160" y="269" text-anchor="middle" font-weight="bold" letter-spacing="1.5" font-size="${size}">${p.name.toLocaleUpperCase('fr-FR')}</text>
    <use href="#monogramme" x="109" y="296" width="102" height="41"/>
    <text x="160" y="372" font-size="10.8" letter-spacing=".85" text-anchor="middle">EXTRAIT DE PARFUM</text>
    <text x="160" y="398" font-size="11.5" font-family="Arial, sans-serif" text-anchor="middle">50 ml</text></svg>
  </span>`;
}
const catalogIndex = new Map(perfumes.map(p=>[p.id,normalise([p.name,p.ref,p.house,p.notes,p.aliases||'',families[p.family].name,families[p.family].extra||'',p.house==='Louis Vuitton'?'LV':''].join(' '))]));
function matching(query,family=''){
  const tokens=normalise(query).split(' ');
  return perfumes.filter(p=>(!family||p.family===family) && tokens.every(term=>catalogIndex.get(p.id).includes(term)));
}

function familyStrip(){
  const familyButtons = [];
  for(const [id,f] of Object.entries(families)){
    const count = perfumes.filter(p=>p.family===id).length;
    familySelect.add(new Option(f.name,id));
    familyButtons.push(`<button class="family ${f.texture}" data-family="${id}" aria-pressed="false" aria-label="Famille ${f.name.toLowerCase()}, ${count} extraits">
      <span class="texture"></span><span class="family-name">${f.name}</span><span class="family-count">${count} extraits</span></button>`);
  }
  $('#familles').innerHTML=familyButtons.join('');
}
function card(p){
  const f=families[p.family];
  return `<article class="product ${f.texture}">
    <button class="product-open" data-id="${p.id}" aria-label="Découvrir ${p.name}, famille ${f.name.toLowerCase()}, inspiration ${p.ref}, ${p.house}">
      <span class="stage">${bottle(p)}</span>
      <span class="p-caption"><span><span class="family-label">${f.name}</span>
      <span class="p-name">${p.name}</span><span class="p-sub">Inspiration ${p.ref} · ${p.house}</span></span>${icon('plus')}</span>
    </button>
    <button class="card-heart icon-btn" ${heartAttrs(p)}>${icon('heart')}</button>
  </article>`;
}
function drawGrid(){
  const list=matching(state.query,state.family);
  const family=families[state.family];
  const visible=(expanded || state.query)?list:list.slice(0,8);
  const remaining=list.length-visible.length;
  $('#total').textContent=list.length;
  $('#result-count').textContent=plural(list.length,'parfum')+' dans la collection';
  $('#grid').innerHTML = visible.length ? visible.map(card).join('') :
    `<div class="empty">${icon('search')}<h3>Aucun parfum trouvé</h3><p>Essaie une autre note ou élargis ta recherche à toutes les familles.</p><button class="btn outline" data-action="reset">Réinitialiser la recherche</button></div>`;
  $('#more-wrap').hidden=!remaining;
  $('[data-action="more"]').textContent='Voir les '+remaining+' autres parfums';
  $('#catalog-line').hidden=!state.family&&!state.query;
  $('#catalog-line').innerHTML=`<span>${family?'Famille '+family.name.toLowerCase()+(family.extra?' · '+family.extra:''):plural(list.length,'résultat')}</span><button data-action="reset">Voir toute la collection</button>`;
  $$('.family').forEach(b=>b.setAttribute('aria-pressed',String(b.dataset.family===state.family)));
  refreshHearts();
}
function resetFilter(family=''){
  familySelect.value=state.family=family;
  searchInput.value=state.query='';
  expanded=false;
  drawGrid();
}
function goTo(id){
  if(panel.open) panel.close();
  document.getElementById(id).scrollIntoView({block:'start',behavior:reduced.matches?'instant':'smooth'});
  if(location.hash!=='#'+id) history.replaceState(null,'','#'+id);
}
searchInput.addEventListener('input',()=>{
  state.query=searchInput.value.trim();expanded=false;drawGrid();
});
familySelect.addEventListener('change',()=>{
  state.family=familySelect.value;expanded=false;drawGrid();
});

// Chaque visuel ne se charge qu’une fois. L’index cible reste prioritaire si on balaye vite.
let sceneRequest=0;
function makeScene(i){
  const f = findPerfume(highlights[i]).family;
  let scene = $('.scene[data-scene="'+i+'"]');
  if(!scene){
    scene=document.createElement('div');scene.className='scene';scene.dataset.scene=i;
    scene.style.setProperty('--photo','url("images/'+f+'.webp")');
    const img = new Image(1672,941);img.alt='';img.draggable=false;img.src='images/'+f+'.webp';
    scene.append(img);$('.scenes').append(scene);
  }
  return scene;
}
async function slide(by){
  const n=++sceneRequest;
  active=(active+by+highlights.length)%highlights.length;
  const p=findPerfume(highlights[active]),f=families[p.family],el=makeScene(active);
  try{await $('img',el).decode()}catch{if(n===sceneRequest){active=Number($('.scene.current').dataset.scene);notify('Image indisponible. Réessaie dans un instant.')}return}
  if(n!==sceneRequest) return;
  $$('.scene').forEach(s=>s.classList.toggle('current',s===el));
  root.style.setProperty('--scene-bg',f.dark);
  root.style.setProperty('--scene-accent',f.light);
  root.style.setProperty('--pos',active);
  $('#current').textContent='0'+(active+1);
  const caption=$('.feature-copy');
  caption.innerHTML=`<strong>${p.name}</strong><small>Famille ${f.name.toLowerCase()}</small>`;
  $('.hit').setAttribute('aria-label','Découvrir '+p.name);
  caption.classList.remove('play');void caption.offsetWidth;caption.classList.add('play');
}
const hero = $('.hero');
let touchOrigin, ignoreClick=0;
hero.addEventListener('touchstart',e=>{
  touchOrigin=e.touches.length===1 ? e.touches[0] : null;
},{passive:true});
hero.addEventListener('touchend',e=>{
  if(!touchOrigin||!e.changedTouches.length) return;
  const dx=e.changedTouches[0].clientX-touchOrigin.clientX,dy=e.changedTouches[0].clientY-touchOrigin.clientY;
  if(Math.abs(dx)>50 && Math.abs(dx)>Math.abs(dy)*1.6){
    ignoreClick=performance.now()+360;slide(dx<0?1:-1);
  }
  touchOrigin=null;
},{passive:true});
hero.addEventListener('keydown',e=>{
  if(['ArrowLeft','ArrowRight'].includes(e.key)) {e.preventDefault();slide(e.key==='ArrowRight'?1:-1)}
});
hero.addEventListener('pointermove',e=>{
  if(!large.matches||reduced.matches||e.pointerType!=='mouse')return;
  $('.scenes').style.translate=(e.clientX/innerWidth-.5)*-10+'px '+(e.clientY/innerHeight-.5)*-5+'px';
});
hero.addEventListener('pointerleave',()=>{$('.scenes').style.translate='0px 0px'});
addEventListener('load',()=>{
  if(!navigator.connection?.saveData) setTimeout(()=>highlights.forEach((_,i)=>makeScene(i)),1300);
},{once:true});
let scrollHeld=false;
function navStatus(){
  scrollHeld=false;
  const head=$('#header'), h=head.offsetHeight+12;
  const section=$('#quiz').getBoundingClientRect().top<=h?'quiz':$('#collection').getBoundingClientRect().top<=h?'collection':$('#familles').getBoundingClientRect().top<=h?'familles':'accueil';
  head.classList.toggle('scrolled',scrollY>35);
  $$('.head-links a').forEach(a=>{
    if(a.hash==='#'+section) a.setAttribute('aria-current','location');
    else a.removeAttribute('aria-current');
  });
}
addEventListener('scroll',()=>{if(!scrollHeld){scrollHeld=true;requestAnimationFrame(navStatus)}},{passive:true});
addEventListener('resize',navStatus);
familyStrip();
drawGrid();
navStatus();


// Une seule fenêtre accessible pour les fiches, la sélection, la recherche et le quiz.
const backLink = () => pages.length>1 ? `<button class="back" data-action="back">${icon('prev')}Retour</button>` : '';
function openPage(name,id,replace=false){
  if(panel.open){
    const previous=pages.at(-1);
    previous.scroll=$('.sheet-content',view)?.scrollTop||0;
    previous.focus=Array.from($$('button,input',view)).indexOf(document.activeElement);
    if(replace) pages.pop();
  }else{
    pages=[];anchorEl=document.activeElement;
  }
  pages.push({name,id});
  renderPage();
}
function renderPage(restore=false){
  const page=pages.at(-1);
  panel.className=page.name;
  if(page.name==='detail') view.innerHTML=detail(findPerfume(page.id));
  if(page.name==='selection') view.innerHTML=selectionPage();
  if(page.name==='search') view.innerHTML=searchPage();
  if(page.name==='quiz') view.innerHTML=quizPage();
  if(page.name==='menu') view.innerHTML=menuPage();
  if(page.name==='guide') view.innerHTML=guidePage();
  refreshHearts();
  if(!panel.open) panel.showModal();
  else $('#notice').classList.remove('visible');
  panel.scrollTop=0;
  if(page.name==='search'){
    const field=$('#quick');
    field.value=quickQuery;
    updateHits();
    field.addEventListener('input',()=>{quickQuery=field.value;updateHits()});
  }
  if(restore && page.scroll && $('.sheet-content',view)) $('.sheet-content',view).scrollTop=page.scroll;
  let focusTarget=restore?$$('button,input',view)[page.focus]:null;
  if(!focusTarget) focusTarget=$('#quick') || $('#panel-title');
  focusTarget?.focus({preventScroll:true});
}
panel.addEventListener('close',()=>{
  pages=[];
  const notice = $('#notice');
  notice.classList.remove('visible');
  document.body.append(notice);
  if(anchorEl?.isConnected && anchorEl!==document.body) anchorEl.focus({preventScroll:true});
});
panel.addEventListener('click',e=>{if(e.target===panel)panel.close()});
function detail(p){
  const f=families[p.family];
  const image = highlights.includes(p.id) ?
    `<img class="detail-photo" src="images/${p.family}.webp" alt="Flacon BCD ${p.name}, extrait de parfum 50 ml">`:
    `<div class="detail-pack stage">${bottle(p)}</div>`;
  return `<div class="detail-grid ${f.texture}">
    <div class="detail-art">${image}</div>
    <div class="detail-info">
      ${backLink()}
      <div class="family-label">Famille ${f.name.toLowerCase()}</div>
      <h2 tabindex="-1" id="panel-title">${p.name}</h2>
      <div class="type-info">Extrait de parfum · 50 ml</div>
      <div class="detail-story"><div class="ref-title">Inspiration</div>
        <p class="inspiration">${p.ref} <span>· ${p.house}</span></p>
        <p>${p.story}</p>
        <div class="repere"><strong>Notes de l’inspiration</strong><span>${p.notes}</span></div>
      </div>
      <button class="btn dark" ${heartAttrs(p)}>${icon('heart')}<span>Ajouter à ma sélection</span></button>
      <button class="text-link" data-action="selection">Voir ma sélection</button>
    </div></div>`;
}
function itemRow(p,quizResult=false){
  return `<li class="list-row ${families[p.family].texture}">
    <button class="row-main" data-id="${p.id}" aria-label="Découvrir ${p.name}">
      <span class="mini-pack">${bottle(p)}</span>
      <span><span class="small-name">${p.name}</span><span class="row-info">${quizResult?p.notes:p.ref+' · '+p.house}</span></span>
    </button>
    <button class="row-fav icon-btn" ${heartAttrs(p)}>${icon('heart')}</button></li>`;
}
function selectionPage(){
  const count=selection.size;
  const list=[...selection].map(findPerfume);
  return `<div class="sheet">
    <div class="sheet-head"><h2 id="panel-title" tabindex="-1">Ma sélection</h2>
    ${count?`<p>${plural(count,'extrait')} de parfum · 50 ml</p>`:''}</div>
    <div class="sheet-content">
    ${count?`<ul class="items">${list.map(p=>itemRow(p)).join('')}</ul>
    <button class="text-link" data-action="browse">Continuer à explorer</button>`:
    `<div class="empty">${icon('heart')}<h3>Un coup de cœur&nbsp;?</h3>
      <p>Touche le cœur d’un parfum pour le retrouver ici et partager ta sélection avec le vendeur.</p>
      <button class="btn dark" data-action="browse">Explorer les parfums</button>
      <button class="text-link" data-action="quiz">Trouver mon parfum</button></div>`}
    </div>
    ${count?`<div class="sheet-foot">
      <label for="message">Ton message au vendeur</label>
      <textarea id="message" rows="5" readonly>${messageText()}</textarea>
      <div class="sharing"><button class="btn dark" data-action="share">${icon('share')}Partager</button>
      <button class="btn outline" data-action="copy">${icon('copy')}Copier</button></div>
      <div class="channel-options" hidden>
        <a target="_blank" rel="noreferrer" href="https://wa.me/?text=${encodeURIComponent(messageText())}">WhatsApp</a>
        <a href="mailto:?subject=Ma%20s%C3%A9lection%20BCD&amp;body=${encodeURIComponent(messageText())}">E-mail</a>
      </div>
      <p id="share-help" role="status">Partage cette liste ou colle-la dans ta conversation avec le vendeur.</p>
    </div>`:''}
  </div>`;
}
function messageText(){
  const list=[...selection].map(id=>'• '+findPerfume(id).name+' — 50 ml').join('\n');
  return (selection.size===1?'Bonjour, est-ce que cet extrait BCD est disponible ?':'Bonjour, est-ce que ces extraits BCD sont disponibles ?')+'\n'+list+'\nMerci !';
}
async function copyMessage(){
  const field=$('#message');
  let done=false;
  try {await navigator.clipboard.writeText(field.value);done=true}catch{
    field.focus();field.select();
    try {done=document.execCommand('copy')}catch{}
  }
  if(!field.isConnected)return;
  if(!done){field.focus();field.select();field.setSelectionRange(0,field.value.length)}
  $('#share-help').textContent=done ?
    'Message copié, prêt à envoyer au vendeur.' :
    'Sélectionne « Copier » dans le menu du texte, puis colle le message dans ta conversation.';
  if(done) notify('Message copié');
}
async function shareMessage(){
  const data={text:messageText()};
  try{
    if(navigator.share && (!navigator.canShare || navigator.canShare(data))){
      await navigator.share(data);return;
    }
  }catch(err){if(err.name==='AbortError')return}
  const options = $('.channel-options');
  if(!options)return;
  options.hidden=!options.hidden;
  $('#share-help').textContent=options.hidden?'Partage cette liste ou colle-la dans ta conversation avec le vendeur.':'Choisis une application, puis le destinataire du message.';
  $('.sharing [data-action="share"]').setAttribute('aria-expanded',String(!options.hidden));
}

function searchPage(){
  return `<div class="sheet">
    <div class="sheet-head"><h2 id="panel-title" tabindex="-1">Recherche</h2>
    <div class="input-wrap">${icon('search')}<input type="search" id="quick" aria-label="Chercher un parfum, une maison ou une note" placeholder="Parfum, maison, note…" autocomplete="off"></div></div>
    <div class="sheet-content"><div id="hits-count" class="ref-title" aria-live="polite"></div><ul id="hits" class="items"></ul></div>
  </div>`;
}
function updateHits(){
  const hits=matching(quickQuery);
  $('#hits-count').textContent=quickQuery?plural(hits.length,'résultat'):'Les 20 extraits';
  $('#hits').innerHTML=hits.length?hits.map(p=>itemRow(p)).join(''):'<li class="empty"><p>Pas de résultat. Essaie « vanille », « Météore » ou « rose ».</p><button class="text-link" data-action="clear">Effacer la recherche</button></li>';
  $('.sheet-content',view).scrollTop=0;
  refreshHearts();
}
function menuPage(){
  return `<nav class="phone-menu" aria-label="Navigation mobile">
    <svg id="panel-title" tabindex="-1" class="brand" role="img" aria-label="BCD" viewBox="0 0 184 73"><use href="#monogramme"/></svg>
    <a href="#accueil">Accueil</a>
    <a href="#familles">Les familles</a>
    <a href="#collection">La collection</a>
    <button data-action="quiz">Quiz olfactif ${icon('glow')}</button>
    <button data-action="selection">Ma sélection ${icon('heart')}</button>
    <button data-action="guide">À propos des extraits</button>
  </nav>`;
}
function guidePage(){
  return `<div class="guide-content">
    <h2 id="panel-title" tabindex="-1">Les extraits BCD</h2>
    <h3>La collection</h3>
    <p>Les 20 parfums BCD se présentent en flacon de 50 ml. Cinq familles permettent de les explorer, du gourmand vanillé au boisé épicé.</p>
    <h3>Les inspirations</h3>
    <p>Chaque fiche présente un extrait BCD. Les noms des autres maisons servent de repères olfactifs. Les évocations et les notes décrivent le style du parfum d’inspiration. Pour connaître les ingrédients exacts d’un extrait BCD, consulte son emballage ou demande au vendeur.</p>
    <h3>Ta sélection</h3>
    <p>Choisis tes parfums avec le cœur. Ta liste reste dans ce navigateur. Tu peux la copier ou la partager dans ta messagerie pour vérifier les disponibilités avec le vendeur.</p>
    <p class="fineprint">Les visuels des flacons sont des illustrations recréées à partir des photos de la collection.</p>
    <button class="btn dark" data-action="browse">Voir les extraits</button>
  </div>`;
}


// Les trois réponses classent les extraits. La famille choisie reste prioritaire.
const questions=[
  {title:'Quelles senteurs t’attirent le plus ?',options:Object.entries(families).map(([id,f])=>[id,f.hint])},
  {title:'Quelle sensation recherches-tu ?',options:[
    ['vif','Une fraîcheur vive'],['doux','Une douceur enveloppante'],['chaud','Une chaleur sensuelle'],['franc','Du caractère et du contraste']]},
  {title:'Quand veux-tu le porter ?',options:[
    ['jour','En journée'],['soir','En soirée'],['tout','Du matin au soir']]}
];
function recommendations([family,mood,time]){
  const score=p=>(p.family===family?10:0)+(p.mood[0]===mood?4:p.mood.includes(mood)?3:0)+(time===p.time?3:(p.time==='tout'||time==='tout')?1:0);
  return perfumes.slice().sort((a,b)=>score(b)-score(a)).slice(0,2);
}
function quizPage(){
  const n=answers.length;
  const q=questions[n];
  const matches=q ? null : recommendations(answers);
  const showCampaign=n>0 && (!matches || highlights.includes(matches[0].id));
  const photo=showCampaign?'images/'+answers[0]+'.webp':'images/signature.webp';
  const picture=`<div class="quiz-art ${showCampaign?'campaign':''}"><img alt="" src="${photo}"></div>`;
  const prev = n ? `<button class="back" data-action="previous-question">${icon('prev')}Précédent</button>` : '';
  if(q){
    return `<div class="quiz-layout">${picture}
      <div class="question"><div class="steps">Quiz olfactif <span>${n+1} / 3</span></div>
        <div class="step-track"><i style="width:${(n+1)/3*100}%"></i></div>
        <h2 tabindex="-1" id="panel-title">${q.title}</h2><div class="answers">
        ${q.options.map(([id,text])=>`<button data-choice="${id}">
          ${n?'':`<span class="swatch ${families[id].texture}"><span class="texture"></span></span>`}<span>${text}</span><span class="radio"></span>
          </button>`).join('')}</div>
        ${prev}
      </div></div>`;
  }
  const feeling={vif:'une fraîcheur vive',doux:'une douceur enveloppante',chaud:'une chaleur sensuelle',franc:'un sillage affirmé'}[answers[1]];
  const when={jour:'en journée',soir:'en soirée',tout:'du matin au soir'}[answers[2]];
  return `<div class="quiz-layout">${picture}
    <div class="question result">
      <div class="steps">Famille ${families[answers[0]].name.toLowerCase()}</div>
      <h2 id="panel-title" tabindex="-1">Tes deux parfums</h2>
      <p>Pour ${feeling} ${when}, commence par <strong>${matches[0].name}</strong>.</p>
      <ul class="items">${matches.map(p=>itemRow(p,true)).join('')}</ul>
      <button class="btn dark" data-action="selection">${icon('heart')}Voir ma sélection</button>
      <div class="restart">${prev}<button class="text-link" data-action="restart">Refaire le quiz</button></div>
    </div></div>`;
}
const actions={
  prev:()=>slide(-1),next:()=>slide(1),
  featured:()=>openPage('detail',highlights[Number($('.scene.current').dataset.scene)]),
  all:()=>resetFilter(),
  reset:()=>{resetFilter();goTo('collection')},
  browse:()=>{resetFilter();goTo('collection')},
  more:()=>{
    const firstNew=$$('.product-open').length;
    expanded=true;drawGrid();
    const item=$$('.product-open')[firstNew];
    if(item){item.focus({preventScroll:true});item.scrollIntoView({block:'start',behavior:reduced.matches?'instant':'smooth'})}
  },
  close:()=>panel.close(),
  back:()=>{pages.pop();if(pages.length)renderPage(true);else panel.close()},
  selection:()=>openPage('selection',null,true),
  search:()=>{quickQuery='';openPage('search')},
  clear:()=>{$('#quick').value=quickQuery='';updateHits();$('#quick').focus()},
  share:shareMessage,copy:()=>copyMessage(),
  menu:()=>openPage('menu'),
  quiz:()=>{answers=[];openPage('quiz',null,true)},
  'previous-question':()=>{answers.pop();renderPage()},
  restart:()=>{answers=[];renderPage()},
  guide:()=>openPage('guide',null,true)
};
document.addEventListener('click',e=>{
  const el=e.target.closest('button,a');
  if(!el)return;
  if(ignoreClick>performance.now()&&hero.contains(el)){e.preventDefault();return}
  const {action,id,save:saveId,family,choice}=el.dataset;
  if(saveId){save(saveId);return}
  if(id){openPage('detail',id);return}
  if(family){resetFilter(family);goTo('collection');return}
  if(choice){answers.push(choice);renderPage();return}
  if(el.tagName==='A' && el.hash && panel.open){
    e.preventDefault();goTo(el.hash.slice(1));return;
  }
  if(action) actions[action]?.();
});

