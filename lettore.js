'use strict';

const $ = id => document.getElementById(id);
const nomi = ['Marzo?', 'Aprile', 'Maggio', 'Giugno', 'Luglio?', 'Agosto?', 'Settembre?', 'Ottobre?', 'Novembre?', 'Dicembre?'];
const numeri = ['I','II','III','IV','V','VI','VII','VIII','IX','X'];
const intervalli = ['1–7','8–17','18–20','21–27','28–30','31–35','36–39','40–41','42–55','56–62'];
const lettere = {a:'𐌀',c:'𐌂',e:'𐌄',v:'𐌅',z:'𐌆',h:'𐌇',θ:'𐌈',i:'𐌉',k:'𐌊',l:'𐌋',m:'𐌌',n:'𐌍',p:'𐌐',ś:'𐌑',r:'𐌓',s:'𐌔',t:'𐌕',u:'𐌖',φ:'𐌘',χ:'𐌙',f:'𐌚'};
const equivalenti = {θ:'th',χ:'ch',φ:'ph',ś:'s','[':'',']':'','(':'',')':''};
const mese = $('mese'), cerca = $('cerca'), list = $('list');
let annotata = true, segni = false;
nomi.forEach((nome,i)=>mese.add(new Option(nome+' · '+intervalli[i],i)));

function elemento(tag,classe,testo) {
  const nodo = document.createElement(tag);
  if (classe) nodo.className = classe;
  if (testo) nodo.textContent = testo;
  return nodo;
}

// Gli indici del testo visibile rimangono validi anche se si cerca "ch" per "χ".
function normalizza(testo) {
  let forma = '';
  const posizioni = [];
  for (let i=0;i<testo.length;i++) {
    const lettera = testo[i].toLowerCase();
    const resa = equivalenti[lettera] ?? lettera;
    forma += resa;
    for (let j=0;j<resa.length;j++) posizioni.push(i);
  }
  return {forma,posizioni};
}

function scrivi(nodo,testo,query,converti=false) {
  const trasforma = s => converti ? Array.from(s,c=>lettere[c] || c).join('') : s;
  if (!query) {
    nodo.append(trasforma(testo));
    return;
  }
  const {forma,posizioni} = normalizza(testo);
  let prima = 0, indice = forma.indexOf(query);
  while (indice >= 0) {
    const da = posizioni[indice], a = posizioni[indice+query.length-1]+1;
    if (da >= prima) {
      nodo.append(trasforma(testo.slice(prima,da)),elemento('mark','',trasforma(testo.slice(da,a))));
      prima = a;
    }
    indice = forma.indexOf(query,indice+query.length);
  }
  nodo.append(trasforma(testo.slice(prima)));
}

function italiano(classe,testo,query) {
  const p = elemento('p',classe);
  // Gli unici segni tipografici presenti nel documento sono i corsivi.
  testo.split(/<\/?i>/).forEach((parte,i)=>{
    const dest = i%2 ? elemento('i') : p;
    scrivi(dest,parte,query);
    if (dest!==p) p.append(dest);
  });
  return p;
}

function contieneRiga(righe,numero) {
  const [inizio,fine=inizio] = righe.split('–').map(Number);
  return numero>=inizio && numero<=fine;
}

function mostra() {
  const raw = cerca.value.trim();
  const numero = /^\d+$/.test(raw) ? Number(raw) : null;
  const query = numero === null ? normalizza(raw).forma : '';
  const frag = document.createDocumentFragment();
  let totale = 0;
  nomi.forEach((nome,i)=>{
    if (mese.value!=='' && Number(mese.value)!==i) return;
    const passi = annotata ? traduzione[i] : sezioni[i].map(([righe,etrusco])=>({righe,etrusco}));
    const articolo = elemento('article');
    const testa = elemento('div','sezione','Sezione '+numeri[i]+' · '+intervalli[i]);
    const rimando = elemento('a','rimando','Documento, p. '+traduzione[i][0].pagina+' ↗');
    rimando.href='Tabula-Capuana.html#p'+traduzione[i][0].pagina;
    rimando.target='_blank';
    rimando.rel='noopener';
    testa.append(rimando);
    articolo.append(testa,elemento('h2','',nome));
    for (const passo of passi) {
      const {righe,etrusco,nota} = passo;
      if (numero!==null && !contieneRiga(righe,numero)) continue;
      const testo = [etrusco,passo.italiano,nota].join(' ').replace(/<\/?i>/g,'');
      if (query && !normalizza(testo).forma.includes(query)) continue;
      const riga = elemento('div','passo');
      const n = elemento('span','riga',righe);
      n.setAttribute('aria-label',(righe.includes('–')?'Righe ':'Riga ')+righe);
      const corpo = elemento('div');
      const etr = elemento('p','etrusco');
      etr.lang='ett';
      scrivi(etr,etrusco,query,segni);
      corpo.append(etr);
      if (annotata) corpo.append(italiano('resa',passo.italiano,query), italiano('nota',nota,query));
      riga.append(n,corpo);
      articolo.append(riga);
      totale++;
    }
    if (articolo.querySelector('.passo')) frag.append(articolo);
  });
  list.replaceChildren(frag);
  list.classList.toggle('caratteri',segni);
  $('avviso').hidden=!segni;
  const tipo = annotata ? (totale===1?'passo annotato':'passi annotati') : (totale===1?'brano trascritto':'brani trascritti');
  $('risultati').textContent= totale ? totale+' '+tipo+(numero!==null?' · Riga '+numero:'') :
    'Nessun risultato. Prova con un’altra parola, un numero da 1 a 62 o seleziona «Mostra tutto».';
}

function vista(conNote) {
  annotata = conNote;
  $('italiano').setAttribute('aria-pressed',String(annotata));
  $('originale').setAttribute('aria-pressed',String(!annotata));
  mostra();
}
$('italiano').onclick=()=>vista(true);
$('originale').onclick=()=>vista(false);
mese.onchange=cerca.oninput=mostra;
$('all').onclick=()=>{mese.value=cerca.value='';mostra()};
$('segni').onclick=()=>{
  segni=!segni;
  $('segni').setAttribute('aria-pressed',String(segni));
  $('segni').textContent=segni?'Mostra caratteri latini':'Mostra segni etruschi';
  mostra();
};
$('print').onclick=()=>window.print();
$('mobilefoto').onclick=()=>{
  const aperta=$('mobilefoto').getAttribute('aria-expanded')==='true';
  $('mobilefoto').setAttribute('aria-expanded',String(!aperta));
  $('mobilefoto').querySelector('strong').textContent=aperta?'+':'−';
};
const zoom=$('zoom'),foto=$('foto'),frame=$('frame');
zoom.oninput=()=>{
  const x=(frame.scrollLeft+frame.clientWidth/2)/frame.scrollWidth;
  const y=(frame.scrollTop+frame.clientHeight/2)/frame.scrollHeight;
  foto.style.width=foto.style.height=Number(zoom.value)*100+'%';
  frame.scrollLeft=x*frame.scrollWidth-frame.clientWidth/2;
  frame.scrollTop=y*frame.scrollHeight-frame.clientHeight/2;
};
$('contr').onclick=()=>{
  $('contr').setAttribute('aria-pressed',String(foto.classList.toggle('contrasto')));
};
$('reset').onclick=()=>{
  zoom.value=1;
  zoom.oninput();
  if (foto.classList.contains('contrasto')) $('contr').click();
};
mostra();
