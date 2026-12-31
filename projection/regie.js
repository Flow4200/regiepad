/* Régie Pad, projection : menu, son de l'application, régie et notes. Créé le 31/12/2026. */
(function(){
'use strict';
const DOSSIER=document.currentScript.src.replace(/[^/]*$/,'');
const lire=(k,d)=>{try{const v=localStorage.getItem(k);return v===null?d:v}catch(e){return d}};
const poser=(k,v)=>{try{window.COMPTE?COMPTE.poser(k,v):localStorage.setItem(k,v)}catch(e){}};
const esc=s=>String(s).replace(/[&<>"]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]));

/* ---------- notes (1 à 5), gardées dans le compte : 7 lettres pour le visuel, 1 chiffre pour la note ---------- */
const hache=s=>{let h=2166136261;for(let i=0;i<s.length;i++)h=Math.imul(h^s.charCodeAt(i),16777619)>>>0;return h.toString(36).padStart(7,'0')};
let paquet=lire('projNotes','');
const decoder=s=>{const m=new Map();for(let i=0;i+8<=s.length;i+=8)m.set(s.slice(i,i+7),+s[i+7]);return m};
let parHache=decoder(paquet),notes={};
const noteDe=(cle)=>parHache.get(hache(cle));
function garderNote(cle,n){const h=hache(cle);parHache.delete(h);if(n!==3)parHache.set(h,n);
 while(parHache.size>180)parHache.delete(parHache.keys().next().value);paquet=[...parHache].map(([k,v])=>k+v).join('');poser('projNotes',paquet)}
function notesPour(liste){const o={};for(const c of liste){const n=noteDe(c);if(n)o[c]=n}return o}
if(window.COMPTE&&COMPTE.suivre)COMPTE.suivre('projNotes',v=>{paquet=v;parHache=decoder(v);if(moteur)appliquerNotes()});

/* ---------- le son : la sortie de l'application, plus le lecteur de listes ---------- */
let ctx=null,entree=null,plein=null,bas=null,brancheBus=null,el=null,elSrc='',flux=null;
const tT=new Uint8Array(1024),tB=new Uint8Array(1024);
function preparerSon(){if(entree)return true;const p=window.PROJSON&&PROJSON();if(!p||!p.ctx)return false;ctx=p.ctx;entree=ctx.createGain();plein=ctx.createAnalyser();bas=ctx.createAnalyser();plein.fftSize=bas.fftSize=1024;
 const f=ctx.createBiquadFilter();f.type='lowpass';f.frequency.value=140;entree.connect(plein);entree.connect(f);f.connect(bas);return true}
function suivreSon(){if(!preparerSon())return;const p=PROJSON();
 if(p.bus&&p.bus!==brancheBus){try{p.bus.connect(entree);brancheBus=p.bus}catch(e){}}
 const a=window.ENCH&&ENCH.element?ENCH.element():null,src=a?a.currentSrc||a.src:'';
 if(a!==el||src!==elSrc){if(flux){try{flux.disconnect()}catch(e){}flux=null}el=a;elSrc=src}
 /* le lecteur passe par son égaliseur, hors de la sortie mesurée : on l'écoute là (brancher deux fois ne double pas) */
 if(a&&a.eqMix&&a.eqMix.h){if(flux){try{flux.disconnect()}catch(e){}flux=null}try{a.eqMix.h.connect(entree)}catch(e){}return}
 if(a&&!flux&&!a.paused&&(a.captureStream||a.mozCaptureStream)){try{const s=(a.captureStream||a.mozCaptureStream).call(a);if(s.getAudioTracks().length){flux=ctx.createMediaStreamSource(s);flux.connect(entree)}}catch(e){console.warn('Projection : son du lecteur non suivi',e)}}}
function son(){if(!plein)return null;plein.getByteTimeDomainData(tT);bas.getByteTimeDomainData(tB);return{t:tT,bas:tB}}

/* ---------- titre du morceau ---------- */
let dernierTitre='';
function titreEnCours(){const e=window.ENCH&&ENCH.etat?ENCH.etat():null;if(!e||e.etat!=='joue')return'';const s=document.querySelector('#lpLec .lp-titre span');return s?s.textContent.trim():''}
function surveiller(){if(!moteur)return;suivreSon();const t=titreEnCours();if(t&&t!==dernierTitre&&reglages.titres){dernierTitre=t;moteur.texte(t)}majRegie()}

/* ---------- micro : ce qu'on dit s'affiche ; la voix peut aussi sortir dans les enceintes ---------- */
let ecoute=false,reco=null,voix=false,micro=null,noeud=null;
async function sono(){if(noeud){noeud.disconnect();noeud=null}if(micro){micro.getTracks().forEach(t=>t.stop());micro=null}
 if(!voix||!ecoute||!preparerSon())return;
 try{micro=await navigator.mediaDevices.getUserMedia({audio:{echoCancellation:true,noiseSuppression:true}});if(!ecoute||!voix){micro.getTracks().forEach(t=>t.stop());micro=null;return}
  noeud=ctx.createMediaStreamSource(micro);noeud.connect(ctx.destination);noeud.connect(entree)}catch(e){window.showAppNotice&&showAppNotice('Micro refusé ou introuvable.','warning')}}
function micOn(){const R=window.SpeechRecognition||window.webkitSpeechRecognition,dit=regie.querySelector('#pjEntendu');
 if(!R){dit.textContent='La dictée n’existe pas sur ce navigateur : utilise Chrome ou Edge.';return}
 ecoute=true;reco=new R();reco.lang='fr-FR';reco.continuous=true;reco.interimResults=true;
 reco.onresult=e=>{let attente='';for(let i=e.resultIndex;i<e.results.length;i++){const r=e.results[i],t=r[0].transcript.trim();if(r.isFinal){if(t&&moteur){moteur.texte(t,4);dit.textContent=t}}else attente+=t+' '}if(attente)dit.textContent='… '+attente};
 reco.onerror=e=>{if(e.error==='not-allowed'||e.error==='service-not-allowed'||e.error==='audio-capture'||e.error==='network'){micOff();dit.textContent=e.error==='network'?'La dictée a besoin d’Internet.':'Micro refusé ou introuvable.'}};
 reco.onend=()=>{if(ecoute)try{reco.start()}catch(e){}};
 try{reco.start()}catch(e){ecoute=false;return}
 regie.querySelector('#pjMicro').classList.add('on');moteur&&moteur.micro(true);sono()}
function micOff(){if(!ecoute)return;ecoute=false;try{reco.stop()}catch(e){}regie.querySelector('#pjMicro').classList.remove('on');moteur&&moteur.micro(false);sono()}

/* ---------- moteur : dans la fenêtre projetée ou en grand ici ---------- */
let moteur=null,fenetre=null,ici=null,minuteur=0;
const reglages=Object.assign({auto:true,titres:true,reaction:50,phrases:['Bienvenue !','Faites du bruit !','Joyeux anniversaire !','Bonne année !']},(()=>{try{return JSON.parse(lire('projReglages','{}'))}catch(e){return{}}})());
const garder=()=>{try{localStorage.setItem('projReglages',JSON.stringify(reglages))}catch(e){}};
function appliquerNotes(){const l=moteur.liste();moteur.notes(notesPour([...l.milk,...l.maison.map(n=>'rp:'+n)]))}
function options(){return{son,pret:()=>{appliquerNotes();remplirListe();majRegie()},surNote:(c,n)=>{garderNote(c,n);majRegie()},surChangement:()=>majRegie(),erreur:()=>window.showAppNotice&&showAppNotice('MilkDrop n’a pas pu se charger. Les autres visuels restent disponibles.','warning')}}
function brancher(m){if(moteur&&moteur!==m)moteur.detruire();moteur=m;moteur.auto(reglages.auto);moteur.reaction(reglages.reaction);dernierTitre='';clearInterval(minuteur);minuteur=setInterval(surveiller,400);surveiller();window.garderEcranAllume&&garderEcranAllume()}
function arreter(){micOff();clearInterval(minuteur);const m=moteur,f=fenetre,i=ici;moteur=fenetre=ici=null;dernierTitre='';if(m)try{m.detruire()}catch(e){}if(f&&!f.closed)f.close();if(i){if(document.fullscreenElement===i)document.exitFullscreen().catch(()=>{});i.remove()}regie.hidden=true;document.getElementById('projBtn')?.classList.remove('on')}
function fermee(m){if(m===moteur)arreter()}

async function moteurIci(){if(window.MoteurProjection)return;await new Promise((ok,ko)=>{const s=document.createElement('script');s.src=DOSSIER+'moteur.js';s.onload=ok;s.onerror=ko;document.head.appendChild(s)})}
function reveiller(){try{window.getSharedAudioContext&&getSharedAudioContext()}catch(e){}}

function brancherCurseur(zone){const c=zone.querySelector('[data-r=reaction]');c.value=reglages.reaction;c.addEventListener('input',()=>{reglages.reaction=+c.value;moteur&&moteur.reaction(reglages.reaction);garder()})}
function surAutreEcran(){arreter();reveiller();
 const f=window.open(DOSSIER+'page.html','regiepad-projection','popup=yes,width=960,height=540');
 if(!f){window.showAppNotice&&showAppNotice('La fenêtre a été bloquée : autorise les fenêtres surgissantes pour ce site.','warning');return}
 fenetre=f;regie.hidden=false;regie.classList.remove('petit');document.getElementById('projBtn')?.classList.add('on');
 /* Chrome et Edge peuvent placer la fenêtre tout seuls sur le second écran, après autorisation */
 if(window.getScreenDetails&&screen.isExtended)getScreenDetails().then(d=>{const e=d.screens.find(s=>s!==d.currentScreen);if(e&&fenetre===f){f.moveTo(e.availLeft,e.availTop);f.resizeTo(e.availWidth,e.availHeight)}}).catch(()=>{});
}
async function grandIci(){arreter();reveiller();
 const o=document.createElement('div');o.id='projIci';o.innerHTML='<div class="pj-h"></div><div class="pj-bar"><button data-a="prec" aria-label="Visuel précédent">◀</button><button data-a="suiv" aria-label="Visuel suivant">▶</button><button data-a="moins" aria-label="Moins bien noté">−</button><button data-a="plus" aria-label="Mieux noté">+</button><button data-a="fin" aria-label="Quitter">✕</button></div><label class="pj-reac">Réaction au son <input type="range" min="0" max="100" data-r="reaction" aria-label="Réaction au son"></label>';
 document.body.appendChild(o);ici=o;document.getElementById('projBtn')?.classList.add('on');
 if(o.requestFullscreen)o.requestFullscreen().catch(()=>{});
 let t;const barre=()=>{o.classList.add('vu');clearTimeout(t);t=setTimeout(()=>o.classList.remove('vu'),3500)};o.addEventListener('pointerdown',barre);o.addEventListener('pointermove',barre);barre();
 brancherCurseur(o);
 o.querySelector('.pj-bar').onclick=e=>{const a=e.target.dataset.a;if(!a)return;if(a==='fin')return arreter();if(!moteur)return;if(a==='prec')moteur.precedent();else if(a==='suiv')moteur.suivant();else moteur.noter(a==='plus'?1:-1)};
 try{await moteurIci();if(ici!==o)return;brancher(MoteurProjection(o.querySelector('.pj-h'),options()))}catch(e){arreter();window.showAppNotice&&showAppNotice('La projection n’a pas pu démarrer sur cet appareil.','warning')}
}

/* Touches − et + : noter le visuel en cours (le reste du clavier garde son usage) */
function touche(e){if(!moteur||e.ctrlKey||e.metaKey||e.altKey)return false;const c=e.target;if(c&&c.closest&&c.closest('input,textarea,select,[contenteditable]'))return false;
 if(e.key==='+'||e.key==='-'){moteur.noter(e.key==='+'?1:-1);return true}
 if(e.key==='Escape'&&ici){arreter();return true}return false}
addEventListener('keydown',e=>{if(touche(e)){e.preventDefault();e.stopImmediatePropagation()}},true);
addEventListener('pagehide',()=>{if(fenetre&&!fenetre.closed)fenetre.close()});

/* ---------- le menu (icône écran) et la régie ---------- */
const css=document.createElement('style');css.textContent=`
#projMenu,#projRegie{position:fixed;z-index:100500;background:#0c0f1d;color:#e6eefc;border:1px solid color-mix(in srgb,var(--da-1) 40%,transparent);border-radius:14px;box-shadow:0 14px 40px rgba(0,0,0,.65);font:14px system-ui,-apple-system,"Segoe UI",sans-serif;box-sizing:border-box}
#projMenu[hidden],#projRegie[hidden]{display:none}
#projMenu{right:10px;top:58px;padding:8px;display:flex;flex-direction:column;gap:6px;width:270px}
#projMenu button,#projRegie button{font:inherit;color:#e6eefc;background:color-mix(in srgb,var(--da-1) 10%,#11162a);border:1px solid color-mix(in srgb,var(--da-1) 30%,transparent);border-radius:9px;padding:8px 11px;cursor:pointer}
#projMenu button{text-align:left;padding:11px 12px;font-weight:700}#projMenu small{display:block;font-weight:400;color:#93a4c3;margin-top:2px}
#projRegie{right:12px;bottom:12px;width:330px;max-width:calc(100vw - 24px);max-height:calc(100dvh - 76px);display:flex;flex-direction:column;overflow:hidden}
#projRegie header{display:flex;align-items:center;gap:6px;padding:8px 8px 8px 12px;background:color-mix(in srgb,var(--da-2) 18%,#0c0f1d);flex:none}
#projRegie header b{flex:1;font-size:14px}#projRegie header button{padding:4px 9px}
#projRegie .pj-c{overflow-y:auto;padding:10px;display:flex;flex-direction:column;gap:9px;scrollbar-color:var(--da-2) #0c0f1d}
#projRegie.petit .pj-c{display:none}
#projRegie .pj-l{display:flex;gap:6px;align-items:center}#projRegie .pj-l>.g{flex:1;min-width:0}
#projRegie .on,#projBtn.on{border-color:var(--da-1)!important;box-shadow:0 0 8px color-mix(in srgb,var(--da-1) 60%,transparent)}
#projRegie input{font:inherit;color:#fff;background:#070a14;border:1px solid color-mix(in srgb,var(--da-1) 30%,transparent);border-radius:9px;padding:8px 10px;min-width:0;width:100%;box-sizing:border-box}
#projRegie .pj-nom{color:#93a4c3;font-size:12.5px;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
#projRegie .pj-p{display:flex;flex-wrap:wrap;gap:5px}#projRegie .pj-p button{font-size:12.5px;padding:5px 9px}
#projRegie .pj-r{display:flex;flex-direction:column;gap:4px;max-height:150px;overflow-y:auto;flex:none}#projRegie .pj-r:empty{display:none}#projRegie .pj-r button{text-align:left;font-size:12.5px;padding:6px 9px;flex:none}
#projRegie ::-webkit-scrollbar{width:8px}#projRegie ::-webkit-scrollbar-thumb{background:linear-gradient(var(--da-1),var(--da-2));border-radius:8px}
#projIci{position:fixed;inset:0;z-index:100400;background:#000}#projIci .pj-h{position:absolute;inset:0}
#projIci .pj-bar{position:absolute;left:50%;bottom:max(18px,env(safe-area-inset-bottom));transform:translateX(-50%);display:flex;gap:10px;opacity:0;pointer-events:none;transition:opacity .4s}
#projRegie .pj-reac{display:flex;align-items:center;gap:8px;font-size:12.5px;white-space:nowrap}#projRegie .pj-reac input{padding:0;border:0;background:none;accent-color:var(--da-2)}
#projIci .pj-reac{position:absolute;left:50%;bottom:calc(max(18px,env(safe-area-inset-bottom)) + 56px);transform:translateX(-50%);display:flex;align-items:center;gap:8px;white-space:nowrap;color:#fff;font:600 13px system-ui,sans-serif;background:rgba(8,10,20,.7);border:1px solid rgba(255,255,255,.25);border-radius:12px;padding:8px 12px;opacity:0;pointer-events:none;transition:opacity .4s}
#projIci .pj-reac input{width:150px;accent-color:var(--da-2)}
#projIci.vu .pj-reac{opacity:1;pointer-events:auto}
#projIci.vu .pj-bar{opacity:1;pointer-events:auto}#projIci .pj-bar button{width:46px;height:46px;border-radius:12px;border:1px solid rgba(255,255,255,.25);background:rgba(8,10,20,.7);color:#fff;font:700 18px system-ui,sans-serif;cursor:pointer}`;
document.head.appendChild(css);

const menu=document.createElement('div');menu.id='projMenu';menu.hidden=true;
menu.innerHTML='<button type="button" data-a="autre">Projeter sur un autre écran<small>Ouvre la fenêtre des visuels, la régie reste ici</small></button><button type="button" data-a="ici">Grand écran ici<small>Les visuels prennent tout cet écran</small></button>';
const regie=document.createElement('div');regie.id='projRegie';regie.hidden=true;
regie.innerHTML=`<header><b>Régie projection</b><button type="button" data-a="petit" aria-label="Réduire">▾</button><button type="button" data-a="fin">Arrêter</button></header>
<div class="pj-c"><div class="pj-nom" id="pjNom" data-i18n-non>Chargement des visuels…</div>
<div class="pj-l"><button type="button" data-a="prec" aria-label="Visuel précédent">◀</button><button type="button" class="g" data-a="suiv">Visuel suivant ▶</button><button type="button" data-a="moins" aria-label="Moins bien noté">−</button><b id="pjNote">3</b><button type="button" data-a="plus" aria-label="Mieux noté">+</button></div>
<div class="pj-l"><button type="button" class="g" data-a="auto" id="pjAuto">Changement au drop</button><button type="button" class="g" data-a="titres" id="pjTitres">Titres des morceaux</button></div>
<label class="pj-reac">Réaction au son <input type="range" min="0" max="100" data-r="reaction" aria-label="Réaction au son"></label>
<input id="pjCherche" type="search" placeholder="Choisir un visuel (nom ou auteur)" autocomplete="off">
<div class="pj-r" id="pjListe" data-i18n-non></div>
<div class="pj-l"><input id="pjTexte" class="g" maxlength="160" placeholder="Un mot, une phrase à projeter"><button type="button" data-a="envoyer">Envoyer</button></div>
<div class="pj-l"><button type="button" class="g" data-a="micro" id="pjMicro">🎤 Dicter</button><button type="button" class="g" data-a="voix" id="pjVoix">Voix dans les enceintes</button></div>
<div class="pj-nom" id="pjEntendu"></div>
<div class="pj-p" id="pjPhrases"></div>
<div class="pj-l"><button type="button" class="g" data-a="coeurs">♥ Lancer des cœurs</button><button type="button" class="g" data-a="danse">Danseuses</button></div></div>`;
document.body.append(menu,regie);
const $=id=>regie.querySelector('#'+id);
brancherCurseur(regie);
function phrases(){$('pjPhrases').innerHTML=reglages.phrases.map((p,i)=>`<button type="button" data-i18n-non data-p="${i}">${esc(p)}</button>`).join('')+'<button type="button" data-a="garderPhrase" title="Garder la phrase tapée comme bouton">+ Garder</button>'+(reglages.phrases.length?'<button type="button" data-a="oter" title="Retirer le dernier bouton">− Retirer</button>':'')}
phrases();
function majRegie(){if(regie.hidden)return;if(fenetre&&fenetre.closed)return arreter();$('pjAuto').classList.toggle('on',reglages.auto);$('pjTitres').classList.toggle('on',reglages.titres);if(!moteur)return;const n=moteur.nom();$('pjNom').textContent=n||'Chargement des visuels…';$('pjNote').textContent=moteur.note()}
function remplirListe(){const q=$('pjCherche').value.trim().toLowerCase(),l=moteur?moteur.liste():{maison:[],milk:[]};
 const m=l.maison.filter(n=>n.toLowerCase().includes(q)).map(n=>['rp:'+n,n]),k=q?l.milk.filter(n=>n.toLowerCase().includes(q)).slice(0,40).map(n=>[n,n]):[];
 $('pjListe').replaceChildren(...[...m,...k].map(([c,n])=>{const b=document.createElement('button');b.type='button';b.textContent=n;b.dataset.v=c;return b}))}
$('pjCherche').addEventListener('input',remplirListe);
const envoyer=()=>{const t=$('pjTexte').value.trim();if(t&&moteur){moteur.texte(t,4)}};
$('pjTexte').addEventListener('keydown',e=>{if(e.key==='Enter')envoyer()});
regie.addEventListener('keydown',e=>e.stopPropagation());
regie.addEventListener('click',e=>{const b=e.target.closest('button');if(!b)return;const a=b.dataset.a;
 if(b.dataset.v){moteur&&moteur.choisir(b.dataset.v);return majRegie()}
 if(b.dataset.p){moteur&&moteur.texte(reglages.phrases[+b.dataset.p],4);return}
 if(a==='fin')return arreter();if(a==='petit'){b.textContent=regie.classList.toggle('petit')?'▴':'▾';return}
 if(a==='garderPhrase'){const t=$('pjTexte').value.trim();if(t&&!reglages.phrases.includes(t)){reglages.phrases.push(t);garder();phrases()}return}
 if(a==='oter'){reglages.phrases.pop();garder();return phrases()}
 if(a==='auto'){reglages.auto=!reglages.auto;moteur&&moteur.auto(reglages.auto)}else if(a==='titres')reglages.titres=!reglages.titres;
 else if(a==='micro')return ecoute?micOff():micOn();else if(a==='voix'){voix=!voix;$('pjVoix').classList.toggle('on',voix);$('pjEntendu').textContent=voix?'Attention au larsen : micro loin des enceintes.':'';return ecoute?sono():null}
 else if(!moteur)return;else if(a==='prec')moteur.precedent();else if(a==='suiv')moteur.suivant();else if(a==='moins')moteur.noter(-1);else if(a==='plus')moteur.noter(1);else if(a==='envoyer')envoyer();else if(a==='coeurs')moteur.coeurs();else if(a==='danse')moteur.danseurs();
 garder();majRegie()});
menu.addEventListener('click',e=>{const b=e.target.closest('button');if(!b)return;menu.hidden=true;b.dataset.a==='autre'?surAutreEcran():grandIci()});
addEventListener('pointerdown',e=>{if(!menu.hidden&&!menu.contains(e.target)&&!e.target.closest('#projBtn'))menu.hidden=true},true);

window.PROJECTION={
 menu(){/* sur téléphone : un seul choix, le grand écran sur place */
  if(!moteur&&!ici&&matchMedia('(pointer:coarse)').matches&&Math.min(screen.width,screen.height)<600)return void grandIci();
  if(moteur||fenetre||ici){if(fenetre){regie.hidden=false;regie.classList.toggle('petit');return}}menu.hidden=!menu.hidden},
 options,brancher,touche,fermee,arreter,active:()=>!!(ici||(fenetre&&!fenetre.closed)),fenetre:()=>fenetre&&!fenetre.closed&&moteur?fenetre:null
};
})();
