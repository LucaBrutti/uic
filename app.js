/* Schermate e salvataggio. Le regole sono in logic.js, le battute in battute.js. */
(() => {
  const $app = document.getElementById('app');
  const $fin = document.getElementById('finestra');
  const $avv = document.getElementById('avviso');
  const SEMI = ['denari', 'coppe', 'spade', 'bastoni'];
  const CHIAVE = 'uic-v1';

  // ---------- Salvataggio ----------
  const vuoto = () => ({ attiva: null, storico: [], recenti: [], posti: { nomi: [], start: 0 } });
  let db = vuoto();
  try { db = { ...vuoto(), ...JSON.parse(localStorage.getItem(CHIAVE) || '{}') }; } catch { /* si riparte da zero */ }
  let salvataggioRotto = false;
  function salva() {
    try { localStorage.setItem(CHIAVE, JSON.stringify(db)); salvataggioRotto = false; }
    catch { if (!salvataggioRotto) avvisa('Attenzione: questo telefono non mi lascia salvare la partita.'); salvataggioRotto = true; }
  }

  // ---------- Attrezzi ----------
  const esc = s => String(s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const tante = (n, una, piu) => `${n} ${n === 1 ? una : piu}`;
  const elenco = a => a.length < 2 ? a.join('') : a.slice(0, -1).join(', ') + ' e ' + a[a.length - 1];
  const seme = s => `<svg aria-hidden="true"><use href="#${s}"/></svg>`;
  const quando = ms => new Date(ms).toLocaleDateString('it-IT', { day: 'numeric', month: 'long', year: 'numeric' });
  // Stessa situazione, stessa battuta: non cambia a ogni tocco.
  function scegli(lista, semeTesto, dati = {}) {
    let h = 7;
    for (const c of String(semeTesto)) h = (h * 31 + c.charCodeAt(0)) >>> 0;
    return lista[h % lista.length].replace(/\{(\w+)\}/g, (_, k) => dati[k]);
  }
  let timer;
  function avvisa(t) { $avv.textContent = t; $avv.classList.add('su'); clearTimeout(timer); timer = setTimeout(() => $avv.classList.remove('su'), 3200); }

  function chiedi(titolo, testo, bottoni) {
    $fin.innerHTML = `<h2 id="finestra-titolo">${esc(titolo)}</h2>${testo ? `<p>${esc(testo)}</p>` : ''}<div class="azioni">${
      bottoni.map((b, i) => `<button class="${b.stile || 'secondo'}" data-i="${i}">${esc(b.testo)}</button>`).join('')}</div>`;
    $fin.onclick = e => {
      if (e.target === $fin) return $fin.close();
      const b = e.target.closest('button');
      if (b) { $fin.close(); bottoni[b.dataset.i].fai?.(); }
    };
    $fin.showModal();
  }

  // ---------- Navigazione ----------
  let vista = { v: 'home' };
  function vai(v, sostituisci) {
    vista = v; ritocco = null;
    history[sostituisci ? 'replaceState' : 'pushState'](v, '');
    disegna(true);
  }
  addEventListener('popstate', e => { if ($fin.open) $fin.close(); vista = e.state || { v: 'home' }; ritocco = null; disegna(true); });

  const trova = id => db.attiva?.id === id ? db.attiva : db.storico.find(p => p.id === id);

  // ---------- Pezzi comuni ----------
  const indietro = titolo => `<header class="testata"><h1 tabindex="-1">${titolo}</h1><button class="piccolo" data-a="indietro">Indietro</button></header>`;
  const fondo = (...b) => `<div class="fondo">${b.join('')}</div>`;
  const grande = (a, testo, off) => `<button class="grande" data-a="${a}" ${off ? 'disabled' : ''}>${testo}</button>`;

  function righeClassifica(p, tot) {
    return UIC.classifica(tot).map(r => `<div class="riga"><span class="posto">${r.posto}</span><span class="nome">${esc(p.nomi[r.i])}</span><span class="num">${r.punti}</span></div>`).join('');
  }
  function estremi(p, tot) {
    const c = UIC.classifica(tot), max = c[0].punti, min = c[c.length - 1].punti;
    const nomi = v => c.filter(r => r.punti === v).map(r => p.nomi[r.i]);
    const primi = nomi(max), ultimi = nomi(min);
    return { pari: max === min, uno: primi.length === 1, primi: elenco(primi),
      ultimi: ultimi[0] + (ultimi.length > 1 ? ' (in buona compagnia)' : '') };
  }
  const commento = (p, tot, una, piu, s) => {
    const e = estremi(p, tot);
    return esc(e.pari ? BATTUTE.tuttiPari : scegli(e.uno ? una : piu, s, e));
  };

  // ---------- Home ----------
  let installa = null;
  addEventListener('beforeinstallprompt', e => { e.preventDefault(); installa = e; if (vista.v === 'home') disegna(); });
  addEventListener('appinstalled', () => { installa = null; if (vista.v === 'home') disegna(); });
  const giaInstallata = matchMedia('(display-mode: standalone)').matches || navigator.standalone;
  const iphone = /iPhone|iPad|iPod/.test(navigator.userAgent);

  function home() {
    const a = db.attiva;
    return `<div class="corpo">
      <div class="insegna"><div class="semi">${SEMI.map(s => `<span>${seme(s)}</span>`).join('')}</div><h1 tabindex="-1">UIC</h1>
      <p class="battuta">Tu pensa alle carte e al bicchiere. I conti li faccio io.</p></div>
      ${!giaInstallata && iphone ? '<p>Per averla come app: in Safari tocca Condividi, poi «Aggiungi alla schermata Home».</p>' : ''}
      </div>${fondo(
        a ? grande('riprendi', 'Riprendi la partita') : grande('prepara', 'Nuova partita'),
        a ? '<button class="secondo" data-a="prepara">Nuova partita</button>' : '',
        installa ? '<button class="secondo" data-a="installa">Installa sul telefono</button>' : '',
        `<div class="coppia"><button class="secondo" data-a="storico">Partite giocate</button><button class="secondo" data-a="regole">Regole</button></div>`)}`;
  }

  // ---------- Preparazione ----------
  function prepara() {
    const { nomi, start } = db.posti, n = nomi.length;
    const altri = db.recenti.filter(r => !nomi.some(x => x.toLowerCase() === r.toLowerCase())).slice(0, 12);
    return `${indietro('Chi gioca?')}<div class="corpo">
      <p>Aggiungi i nomi nell’ordine in cui siete seduti, andando verso destra.</p>
      ${n < UIC.MAX_G ? `<form class="aggiungi" data-a="aggiungi"><input id="nuovo-nome" maxlength="16" placeholder="Nome" aria-label="Nome di chi gioca" autocomplete="off" autocapitalize="words" enterkeyhint="done"><button>Aggiungi</button></form>`
        : '<p>Siete in 12: più di così il mazzo non regge.</p>'}
      ${altri.length && n < UIC.MAX_G ? `<div class="recenti">${altri.map(r => `<button data-a="recente" data-n="${esc(r)}">+ ${esc(r)}</button>`).join('')}</div>` : ''}
      ${n ? `<div class="foglio posti">${nomi.map((x, i) => `<div class="riga">
        <button class="nome mescola" data-a="inizia-da" data-n="${i}" aria-pressed="${i === start}">${esc(x)}<small>${i === start ? 'Inizia a mescolare' : 'Fai iniziare da qui'}</small></button>
        <button class="icona" data-a="su" data-n="${i}" aria-label="Sposta su ${esc(x)}" ${i ? '' : 'disabled'}>↑</button>
        <button class="icona" data-a="giu" data-n="${i}" aria-label="Sposta giù ${esc(x)}" ${i < n - 1 ? '' : 'disabled'}>↓</button>
        <button class="icona" data-a="togli" data-n="${i}" aria-label="Togli ${esc(x)}">×</button></div>`).join('')}</div>
      <button class="secondo" data-a="nomi-posti">Correggi i nomi</button>` : ''}
      ${n >= 2 ? `<p>In ${n} sono ${tante(n, 'giro', 'giri')} da ${UIC.turniPerGiro(n)} turni: ${n * UIC.turniPerGiro(n)} turni in tutto. Mettete in fresco di conseguenza.</p>` : ''}
      </div>${fondo(n >= 2 ? '<button class="secondo" data-a="sorteggia">Sorteggia chi inizia a mescolare</button>' : '',
        grande('comincia', n < 2 ? (n ? 'Serve almeno un’altra persona' : 'Servono almeno 2 persone') : 'Cominciamo', n < 2))}`;
  }
  const pulisci = nome => nome.trim().replace(/\s+/g, ' ');
  function aggiungi(nome) {
    nome = pulisci(nome);
    const p = db.posti;
    if (!nome || p.nomi.length >= UIC.MAX_G) return;
    if (p.nomi.some(x => x.toLowerCase() === nome.toLowerCase())) return avvisa(`${nome} c’è già. Aggiungi un’iniziale o un soprannome.`);
    p.nomi.push(nome);
  }

  // ---------- Partita ----------
  function situazione(p) {
    const n = p.nomi.length, giro = p.giri[p.giri.length - 1], t = giro.turni.length, T = UIC.turniPerGiro(n);
    const maz = UIC.mazziere(giro, t, n);
    return { n, giro, t, T, carte: t + 1, maz, ultimo: t === T - 1, avanza: UIC.avanzate(n, t + 1),
      ordine: Array.from({ length: n }, (_, k) => (maz + 1 + k) % n), chiave: `${p.id}/${p.giri.length}/${t}` };
  }
  const testataPartita = (p, s) => `<header class="testata"><p>Giro ${p.giri.length} di ${s.n}${p.fase === 'giro' ? '' : `, turno ${Math.min(s.t + 1, s.T)} di ${s.T}`}</p><button class="piccolo" data-a="menu">Menu</button></header>`;

  function battutaTurno(p, s) {
    const B = BATTUTE;
    if (!s.t) return scegli(p.giri.length === 1 ? B.inizioPartita : B.inizioGiro, s.chiave);
    const u = s.giro.turni[s.t - 1], pt = u.chiamate.map((c, i) => UIC.punti(c, u.giusti[i]));
    const bravi = u.giusti.filter(Boolean).length, max = Math.max(...pt), chi = pt.indexOf(max);
    const dati = { nome: p.nomi[chi], punti: max };
    if (bravi === s.n) return scegli(B.tuttiGiusti, s.chiave);
    if (!bravi) return scegli(B.nessunoGiusto, s.chiave);
    if (bravi === 1 && s.n > 2) return scegli(B.unoGiusto, s.chiave, dati);
    if (s.ultimo) return scegli(B.ultimoTurno, s.chiave);
    if (max >= 6 && pt.filter(x => x === max).length === 1) return scegli(B.colpoGrosso, s.chiave, dati);
    return scegli(B.normale, s.chiave);
  }

  function dai(p, s) {
    const sm = SEMI[(s.t + p.giri.length - 1) % 4];
    const briscola = s.ultimo
      ? `<strong>${esc(p.nomi[s.giro.caller])} chiama la briscola</strong> giocando la prima carta.${s.avanza ? ` ${s.avanza === 1 ? 'La carta che avanza resta coperta' : `Le ${s.avanza} carte che avanzano restano coperte`}.` : ''}`
      : 'Poi gira una carta: è la briscola.';
    return `${testataPartita(p, s)}<div class="corpo">
      <p class="battuta">${esc(battutaTurno(p, s))}</p>
      <h1 class="carta" tabindex="-1" aria-label="${tante(s.carte, 'carta', 'carte')} a testa"><div>${seme(sm)}<b>${s.carte}</b><span>${s.carte === 1 ? 'carta' : 'carte'} a testa</span><em>${BATTUTE.motti[sm]}</em></div></h1>
      <div class="chi"><p>Mescola <strong>${esc(p.nomi[s.maz])}</strong></p><p class="briscola">${briscola}</p></div>
      ${s.t ? `<section class="foglio"><h2>Punti di questo giro</h2>${righeClassifica(p, UIC.puntiGiro(s.giro, s.n))}</section>` : ''}
      </div>${fondo(grande('a-chiamate', 'Carte date, si chiama'))}`;
  }

  function chiamate(p, s) {
    const b = p.bozza, fatte = b.chiamate.filter(c => c !== null), somma = fatte.reduce((x, y) => x + y, 0), tutte = fatte.length === s.n;
    const righe = s.ordine.map(i => i === b.chi ? `<div class="riga attivo" style="display:block">
        <p class="domanda" id="domanda">${esc(p.nomi[i])}, quante mani?</p>
        <div class="tasti" role="group" aria-labelledby="domanda">${Array.from({ length: s.carte + 1 }, (_, c) => `<button data-a="chiama" data-n="${c}" aria-pressed="${b.chiamate[i] === c}">${c}</button>`).join('')}</div></div>`
      : `<button class="riga" data-a="scegli" data-n="${i}"><span class="nome">${esc(p.nomi[i])}</span>${b.chiamate[i] === null ? '<span class="manca">da chiamare</span>' : `<span class="num">${b.chiamate[i]}</span>`}</button>`).join('');
    const tipo = somma > s.carte ? 'troppeMani' : somma < s.carte ? 'pocheMani' : 'maniGiuste';
    return `${testataPartita(p, s)}<div class="corpo"><h1 tabindex="-1">Si chiama: ${tante(s.carte, 'carta', 'carte')} a testa</h1>
      <div class="foglio lista">${righe}</div>
      <p class="battuta">${tutte ? `${somma === 1 ? 'Chiamata 1 mano' : `Chiamate ${somma} mani`} su ${s.carte}. ${esc(scegli(BATTUTE[tipo], s.chiave))}` : `Finora ${somma} su ${s.carte}.`}</p>
      </div>${fondo('<button class="secondo" data-a="a-dai">Rivedi quante carte dare</button>', grande('a-esiti', tutte ? 'Si gioca' : `Mancano ${tante(s.n - fatte.length, 'chiamata', 'chiamate')}`.replace('Mancano 1 ', 'Manca 1 '), !tutte))}`;
  }

  const coppiaEsito = (i, g, a) => `<div class="coppia"><button class="si" data-a="${a}" data-n="${i}" data-g="1" aria-pressed="${g === true}">Giusto</button><button class="no" data-a="${a}" data-n="${i}" data-g="0" aria-pressed="${g === false}">Sbagliato</button></div>`;
  const ALLARME = '<p class="allarme" role="alert"><strong>I conti non tornano.</strong> Con queste chiamate e queste carte non può essere andata così. Ricontrollate, possibilmente da sobri.</p>';

  function esiti(p, s) {
    const b = p.bozza, mancano = b.giusti.filter(g => g === null).length;
    const strano = !mancano && !UIC.contiTornano(b.chiamate, b.giusti, s.carte);
    return `${testataPartita(p, s)}<div class="corpo"><h1 tabindex="-1">Si gioca. Poi segna chi ha indovinato</h1>
      <div class="foglio lista">${s.ordine.map(i => `<div class="riga esito"><span class="nome">${esc(p.nomi[i])}</span><span>chiama <span class="num">${b.chiamate[i]}</span></span>${coppiaEsito(i, b.giusti[i], 'esito')}</div>`).join('')}</div>
      </div>${fondo(strano ? ALLARME : '', '<button class="secondo" data-a="a-chiamate">Correggi le chiamate</button>', grande('registra', mancano ? (mancano === 1 ? 'Manca 1 esito' : `Mancano ${mancano} esiti`) : strano ? 'Registra lo stesso' : 'Registra il turno', mancano))}`;
  }

  function fineGiro(p, s) {
    const tot = UIC.puntiGiro(s.giro, s.n), st = UIC.prossimoStart(p);
    return `${testataPartita(p, s)}<div class="corpo"><h1 tabindex="-1">Fine del giro ${p.giri.length}</h1>
      <p class="battuta">${commento(p, tot, BATTUTE.fineGiro, BATTUTE.fineGiroPlurale, s.chiave)}</p>
      <section class="foglio"><h2>Punti del giro</h2>${righeClassifica(p, tot)}</section>
      ${st === null ? '<p class="battuta">Avete chiamato tutti la briscola: la partita è finita. Riempite i bicchieri prima di andare avanti.</p>'
        : `<p>Nel prossimo giro inizia a mescolare <strong>${esc(p.nomi[st])}</strong> e chiamerà la briscola <strong>${esc(p.nomi[UIC.chiamante(st, s.n)])}</strong>. Il totalone resta segreto fino alla fine.</p>`}
      ${p.giri.length > 1 ? `<section class="foglio"><h2>Giro per giro</h2>${tabella(p, false)}</section>` : ''}
      </div>${fondo(st === null ? grande('a-totalone', 'Scopri il totalone') : grande('nuovo-giro', 'Nuovo giro'))}`;
  }

  // ---------- Totalone ----------
  function gruppi(p) {
    const c = UIC.classifica(UIC.puntiTotali(p));
    return [...new Set(c.map(r => r.posto))].sort((a, b) => b - a).map(posto => c.filter(r => r.posto === posto));
  }
  function totalone(p) {
    const g = gruppi(p), k = Math.min(p.svelati, g.length), restano = g.slice(k).flat();
    const prossimo = g[k], ultimoVelo = k === g.length - 1;
    const testo = k === 0 ? 'Si parte dal fondo. Silenzio in prato.' : ultimoVelo ? 'Rullo di tamburi sul tavolo da picnic.' : `Ancora in corsa: ${elenco(restano.map(r => p.nomi[r.i]).sort((a, b) => a.localeCompare(b, 'it')))}.`;
    return `<header class="testata"><p>Gran finale</p><button class="piccolo" data-a="menu">Menu</button></header>
      <div class="corpo"><h1 tabindex="-1">Il totalone</h1><p class="battuta" aria-live="polite">${esc(testo)}</p>
      <div class="foglio lista">${g.map((gr, j) => j < k ? gr.map(r => `<div class="riga velo ${j === k - 1 ? 'nuovo' : ''}"><span class="posto">${r.posto}</span><span class="nome">${esc(p.nomi[r.i])}</span><span class="num">${r.punti}</span></div>`).join('')
        : gr.map(r => `<div class="riga velo"><span class="posto">${r.posto}</span><span class="nome manca">Segreto</span><span class="num">?</span></div>`).join('')).reverse().join('')}</div>
      </div>${fondo(grande('svela', ultimoVelo ? 'E vince…' : `Svela il posto numero ${prossimo[0].posto}`))}`;
  }

  function tabella(p, conTotale) {
    const n = p.nomi.length, giri = p.giri.map(g => UIC.puntiGiro(g, n)), tot = UIC.puntiTotali(p);
    const ordine = conTotale ? UIC.classifica(tot).map(r => r.i) : p.nomi.map((_, i) => i);
    return `<div class="tabella" tabindex="0" role="region" aria-label="Punti giro per giro"><table><thead><tr><th scope="col">Nome</th>${giri.map((_, j) => `<th scope="col">G${j + 1}</th>`).join('')}${conTotale ? '<th scope="col">Totale</th>' : ''}</tr></thead>
      <tbody>${ordine.map(i => `<tr><th scope="row">${esc(p.nomi[i])}</th>${giri.map(g => `<td style="font-weight:400">${g[i]}</td>`).join('')}${conTotale ? `<td>${tot[i]}</td>` : ''}</tr>`).join('')}</tbody></table></div>`;
  }

  function dettaglio(p) {
    const tot = UIC.puntiTotali(p), c = UIC.classifica(tot);
    return `${indietro('Com’è finita')}<div class="corpo">
      <p class="battuta">${commento(p, tot, BATTUTE.finale, BATTUTE.finalePlurale, p.id)}</p>
      <div class="foglio lista gara">${c.map(r => `<div class="riga velo ${r.posto === 1 ? 'vince' : ''}"><span class="posto">${r.posto}</span><span class="nome">${esc(p.nomi[r.i])}</span><span class="num">${r.punti}</span></div>`).join('')}</div>
      <section class="foglio"><h2>Giro per giro</h2>${tabella(p, true)}</section>
      <p>${quando(p.data)}. ${p.interrotta ? 'Partita finita in anticipo.' : 'Partita completa.'}</p>
      <div class="coppia"><button class="secondo" data-a="correggi">Correggi un turno</button><button class="secondo" data-a="nomi-partita">Cambia i nomi</button></div>
      <button class="secondo" data-a="elimina">Elimina la partita</button>
      </div>${fondo('<button class="secondo" data-a="condividi">Condividi la classifica</button>', grande('rivincita', 'Rivincita'))}`;
  }

  function storico() {
    return `${indietro('Partite giocate')}<div class="corpo">${db.storico.length ? `<div class="foglio lista">${db.storico.map(p => {
      const e = estremi(p, UIC.puntiTotali(p));
      return `<button class="riga" data-a="apri" data-n="${p.id}"><span class="nome">${e.pari ? 'Tutti pari' : `${e.uno ? 'Vince' : 'Vincono'} ${esc(e.primi)}`}<small>${quando(p.data)}, in ${p.nomi.length}</small></span><span aria-hidden="true">›</span></button>`;
    }).join('')}</div>` : '<p class="battuta">Ancora nessuna partita finita. Il prato aspetta.</p>'}</div>`;
  }

  // ---------- Correzioni ----------
  let ritocco = null;
  function correggi(p) {
    const n = p.nomi.length;
    const giri = p.giri.map((g, gi) => g.turni.length ? `<section class="foglio"><h2>Giro ${gi + 1}</h2>${g.turni.map((t, ti) => `<button class="riga" data-a="apri-turno" data-g="${gi}" data-n="${ti}"><span class="nome">${tante(ti + 1, 'carta', 'carte')}<small>Mescolava ${esc(p.nomi[UIC.mazziere(g, ti, n)])}. ${(b => b.length ? `Giusto: ${esc(elenco(b))}` : 'Nessuno giusto')(p.nomi.filter((_, i) => t.giusti[i]))}</small></span><span aria-hidden="true">›</span></button>`).reverse().join('')}</section>` : '').reverse().join('');
    return `${indietro('Correggi un turno')}<div class="corpo">${giri || '<p class="battuta">Non c’è ancora niente da correggere. Datevi tempo.</p>'}</div>`;
  }
  function correggiTurno(p) {
    const { g, t } = vista, turno = p.giri[g].turni[t];
    ritocco ??= { chiamate: [...turno.chiamate], giusti: [...turno.giusti] };
    const strano = !UIC.contiTornano(ritocco.chiamate, ritocco.giusti, t + 1);
    return `${indietro(`Giro ${g + 1}, ${tante(t + 1, 'carta', 'carte')}`)}<div class="corpo"><div class="foglio lista">${p.nomi.map((x, i) => `<div class="riga esito"><span class="nome">${esc(x)}</span>
      <label class="fila">chiama <select data-a="ritocca-chiamata" data-n="${i}">${Array.from({ length: t + 2 }, (_, c) => `<option ${c === ritocco.chiamate[i] ? 'selected' : ''}>${c}</option>`).join('')}</select></label>
      ${coppiaEsito(i, ritocco.giusti[i], 'ritocca-esito')}</div>`).join('')}</div></div>${fondo(strano ? ALLARME : '', grande('salva-ritocco', strano ? 'Salva lo stesso' : 'Salva la correzione'))}`;
  }

  // ---------- Nomi ----------
  // Vale per i posti in preparazione (senza id), per la partita aperta e per quelle finite.
  function cambiaNomi(p) {
    return `${indietro('Cambia i nomi')}<div class="corpo">
      ${vista.id ? '<p>Se qualcuno viene sostituito, scrivi il nome nuovo al posto di quello vecchio: chi entra eredita posto e punti. Anche le figuracce.</p>' : ''}
      <form class="foglio lista" id="modulo-nomi" data-a="salva-nomi">${(p || db.posti).nomi.map((x, i) => `<div class="riga"><span class="posto">${i + 1}</span><input class="campo" maxlength="16" value="${esc(x)}" aria-label="Nome al posto ${i + 1}" autocomplete="off" autocapitalize="words" spellcheck="false" enterkeyhint="done"></div>`).join('')}</form>
      </div>${fondo('<button class="grande" form="modulo-nomi">Salva i nomi</button>')}`;
  }
  function salvaNomi(modulo) {
    const campi = [...modulo.querySelectorAll('input')], nuovi = campi.map(c => pulisci(c.value));
    const ferma = (i, testo) => { campi[i].focus(); campi[i].select(); avvisa(testo); };
    const vuotoI = nuovi.indexOf('');
    if (vuotoI >= 0) return ferma(vuotoI, 'Qui manca il nome.');
    const doppio = nuovi.findIndex((x, i) => nuovi.findIndex(y => y.toLowerCase() === x.toLowerCase()) < i);
    if (doppio >= 0) return ferma(doppio, `${nuovi[doppio]} c’è due volte. Aggiungi un’iniziale o un soprannome.`);
    const p = vista.id ? trova(vista.id) : null, vecchi = [...(p || db.posti).nomi];
    if (p) {
      // I posti pronti per la prossima partita seguono quella aperta.
      if (p === db.attiva && JSON.stringify(db.posti.nomi) === JSON.stringify(vecchi)) db.posti.nomi = [...nuovi];
      p.nomi = nuovi;
      // Un nome sbagliato non va più suggerito, a meno che compaia in un'altra partita.
      const usati = new Set([db.attiva, ...db.storico].filter(Boolean).flatMap(x => x.nomi));
      db.recenti = [...new Set([...nuovi, ...db.recenti])].filter(x => usati.has(x) || !vecchi.includes(x)).slice(0, 30);
    } else db.posti.nomi = nuovi;
    salva(); document.activeElement?.blur(); history.back();
    if (nuovi.some((x, i) => x !== vecchi[i])) avvisa('Nomi aggiornati.');
  }

  const regole = () => `${indietro('Regole')}<div class="corpo"><div class="foglio regole">
    <h2>Le carte</h2><ul><li>Si gioca da 2 a 10 persone con le 40 carte da briscola.</li><li>Al primo turno si dà una carta a testa, al secondo due, e così via finché bastano.</li><li>A ogni turno mescola chi sta a destra di chi ha mescolato prima.</li></ul>
    <h2>La briscola</h2><ul><li>Dopo aver dato le carte se ne gira una: quella è la briscola.</li><li>All’ultimo turno del giro non si gira niente. La briscola la chiama chi sta a destra di chi mescola, giocando la prima carta. Le carte che avanzano restano coperte.</li></ul>
    <h2>I punti</h2><ul><li>Prima di giocare ognuno dice quante mani prenderà.</li><li>Chi indovina prende il doppio delle mani chiamate.</li><li>Chi chiama 0 e fa 0 prende 1 punto.</li><li>Chi sbaglia prende 0, e si tiene i commenti.</li></ul>
    <h2>La fine</h2><ul><li>Si gioca finché tutti hanno chiamato la briscola una volta.</li><li>Se nel nuovo giro toccherebbe a chi ha già chiamato, si slitta di uno a destra.</li><li>Il totalone si scopre solo alla fine.</li></ul></div></div>`;

  // ---------- Disegno ----------
  const inPartita = { dai, chiamate, esiti, giro: fineGiro, totalone };
  function schermata() {
    const p = vista.v === 'partita' ? db.attiva : trova(vista.id);
    switch (vista.v) {
      case 'prepara': return prepara();
      case 'partita': return p ? inPartita[p.fase](p, situazione(p)) : home();
      case 'storico': return storico();
      case 'regole': return regole();
      case 'dettaglio': return p ? dettaglio(p) : storico();
      case 'correggi': return p ? correggi(p) : home();
      case 'nomi': return p || !vista.id ? cambiaNomi(p) : home();
      case 'turno': return p?.giri[vista.g]?.turni[vista.t] ? correggiTurno(p) : home();
      default: return home();
    }
  }
  function disegna(nuova) {
    const f = document.activeElement, d = f && $app.contains(f) ? { ...f.dataset } : null;
    const y = scrollY;
    $app.innerHTML = schermata();
    if (nuova) { scrollTo(0, 0); $app.querySelector('h1')?.focus({ preventScroll: true }); }
    else {
      $app.querySelectorAll('.carta').forEach(c => { c.style.animation = 'none'; });
      scrollTo(0, y);
      if (d?.a) [...$app.querySelectorAll(`[data-a="${d.a}"]`)].find(e => e.dataset.n === d.n && e.dataset.g === d.g)?.focus({ preventScroll: true });
    }
    schermoAcceso();
  }

  // Durante la partita lo schermo resta acceso, dove il telefono lo permette.
  let blocco = null;
  async function schermoAcceso() {
    const serve = vista.v === 'partita' && db.attiva && document.visibilityState === 'visible';
    try {
      if (serve && !blocco && navigator.wakeLock) { blocco = 'attesa'; blocco = await navigator.wakeLock.request('screen'); blocco.addEventListener('release', () => { blocco = null; }); }
      else if (!serve && blocco && blocco !== 'attesa') { await blocco.release(); }
    } catch { blocco = null; }
  }
  document.addEventListener('visibilitychange', schermoAcceso);

  // ---------- Azioni ----------
  function fase(f) { db.attiva.fase = f; salva(); disegna(true); }
  function archivia() {
    const p = db.attiva;
    p.bozza = null; p.fase = 'finita';
    db.storico.unshift(p); db.attiva = null; salva();
    vai({ v: 'dettaglio', id: p.id }, true);
  }
  function preparaCon(nomi, start) { db.posti = { nomi: [...nomi], start }; salva(); vai({ v: 'prepara' }); }
  function avvia() {
    const { nomi, start } = db.posti;
    db.attiva = UIC.nuovaPartita([...nomi], start, Date.now().toString(36), Date.now());
    db.recenti = [...new Set([...nomi, ...db.recenti])].slice(0, 30);
    salva(); navigator.storage?.persist?.().catch(() => {});
    vai({ v: 'partita' }, true);
  }
  function termina() {
    const p = db.attiva, giocati = p.giri.reduce((x, g) => x + g.turni.length, 0);
    if (!giocati) return chiedi('Chiudere la partita?', 'Non avete ancora finito nemmeno un turno, quindi non resta niente da salvare.', [
      { testo: 'Chiudi la partita', stile: 'grande pericolo', fai: () => { db.attiva = null; salva(); vai({ v: 'home' }, true); } }, { testo: 'Continua a giocare' }]);
    chiedi('Finire qui la partita?', 'Contano tutti i turni già registrati. Il turno in corso no. Poi si passa al totalone.', [
      { testo: 'Finisci e vai al totalone', stile: 'grande pericolo', fai: () => {
        p.interrotta = UIC.prossimoStart(p) !== null; p.bozza = null; p.giri = p.giri.filter(g => g.turni.length); fase('totalone');
      } }, { testo: 'Continua a giocare' }]);
  }
  async function condividi(p) {
    const testo = `UIC, ${quando(p.data)}\n` + UIC.classifica(UIC.puntiTotali(p)).map(r => `${r.posto}. ${p.nomi[r.i]}: ${r.punti}`).join('\n');
    try {
      if (navigator.share) await navigator.share({ text: testo });
      else { await navigator.clipboard.writeText(testo); avvisa('Classifica copiata: incollala nel gruppo.'); }
    } catch (e) { if (e.name !== 'AbortError') avvisa('Non riesco a condividere da qui. Vai di screenshot.'); }
  }

  const azioni = {
    indietro: () => history.back(),
    riprendi: () => vai({ v: 'partita' }),
    storico: () => vai({ v: 'storico' }),
    regole: () => vai({ v: 'regole' }),
    prepara: () => vai({ v: 'prepara' }),
    installa: async () => { const e = installa; installa = null; await e.prompt(); disegna(); },
    recente: d => { aggiungi(d.n); salva(); disegna(); },
    'inizia-da': d => { db.posti.start = +d.n; salva(); disegna(); },
    su: d => sposta(+d.n, -1), giu: d => sposta(+d.n, 1),
    togli: d => { const p = db.posti, i = +d.n; p.nomi.splice(i, 1); if (i < p.start || p.start >= p.nomi.length) p.start = Math.max(0, p.start - 1); salva(); disegna(); },
    sorteggia: () => { const p = db.posti; p.start = Math.floor(Math.random() * p.nomi.length); salva(); disegna(); avvisa(`Tocca a ${p.nomi[p.start]}. Il sorteggio non si discute.`); },
    comincia: () => db.attiva
      ? chiedi('C’è già una partita in corso', 'Se ne cominci una nuova, quella aperta va persa.', [{ testo: 'Comincia la nuova', stile: 'grande pericolo', fai: avvia }, { testo: 'Riprendi quella aperta', fai: () => vai({ v: 'partita' }, true) }])
      : avvia(),
    'a-dai': () => fase('dai'),
    'a-chiamate': () => {
      const p = db.attiva, s = situazione(p);
      p.bozza ??= { chiamate: Array(s.n).fill(null), giusti: Array(s.n).fill(null), chi: s.ordine[0] };
      fase('chiamate');
    },
    scegli: d => { db.attiva.bozza.chi = +d.n; salva(); disegna(); },
    chiama: d => {
      const p = db.attiva, b = p.bozza, s = situazione(p), da = s.ordine.indexOf(b.chi);
      b.chiamate[b.chi] = +d.n;
      b.chi = [...s.ordine.slice(da), ...s.ordine.slice(0, da)].find(i => b.chiamate[i] === null) ?? null;
      salva(); disegna();
    },
    'a-esiti': () => { db.attiva.bozza.chi = null; fase('esiti'); },
    esito: d => { db.attiva.bozza.giusti[d.n] = d.g === '1'; salva(); disegna(); },
    registra: () => {
      const p = db.attiva, g = p.giri[p.giri.length - 1];
      g.turni.push({ chiamate: p.bozza.chiamate, giusti: p.bozza.giusti });
      p.bozza = null;
      fase(UIC.giroFinito(g, p.nomi.length) ? 'giro' : 'dai');
    },
    'nuovo-giro': () => { const p = db.attiva; p.giri.push(UIC.nuovoGiro(UIC.prossimoStart(p), p.nomi.length)); fase('dai'); },
    'a-totalone': () => fase('totalone'),
    svela: () => { const p = db.attiva; p.svelati++; if (p.svelati >= gruppi(p).length) archivia(); else { salva(); disegna(); } },
    menu: () => {
      const p = db.attiva, fine = p.fase === 'totalone';
      chiedi('Menu', '', [
        { testo: 'Torna al gioco', stile: 'grande' },
        { testo: 'Correggi un turno', fai: () => vai({ v: 'correggi', id: p.id }) },
        { testo: 'Cambia i nomi', fai: () => vai({ v: 'nomi', id: p.id }) },
        { testo: 'Regole', fai: () => vai({ v: 'regole' }) },
        { testo: 'Vai alla pagina iniziale', fai: () => vai({ v: 'home' }) },
        ...(fine ? [] : [{ testo: 'Termina la partita', fai: termina }])]);
    },
    apri: d => vai({ v: 'dettaglio', id: d.n }),
    correggi: () => vai({ v: 'correggi', id: vista.id }),
    'nomi-posti': () => vai({ v: 'nomi' }),
    'nomi-partita': () => vai({ v: 'nomi', id: vista.id }),
    'apri-turno': d => vai({ v: 'turno', id: vista.id, g: +d.g, t: +d.n }),
    'ritocca-esito': d => { ritocco.giusti[d.n] = d.g === '1'; disegna(); },
    'salva-ritocco': () => {
      const p = trova(vista.id);
      p.giri[vista.g].turni[vista.t] = ritocco;
      if (p.fase === 'totalone') p.svelati = 0;
      salva(); history.back(); avvisa('Corretto. Facciamo finta di niente.');
    },
    condividi: () => condividi(trova(vista.id)),
    rivincita: () => { const p = trova(vista.id); preparaCon(p.nomi, (p.giri[0].start + 1) % p.nomi.length); },
    elimina: () => chiedi('Eliminare questa partita?', 'Sparisce per sempre, anche per chi ha vinto.', [
      { testo: 'Elimina', stile: 'grande pericolo', fai: () => { db.storico = db.storico.filter(p => p.id !== vista.id); salva(); vai({ v: 'storico' }, true); } }, { testo: 'Tieni la partita' }]),
  };
  function sposta(i, v) {
    const p = db.posti, j = i + v;
    if (j < 0 || j >= p.nomi.length) return;
    [p.nomi[i], p.nomi[j]] = [p.nomi[j], p.nomi[i]];
    if (p.start === i) p.start = j; else if (p.start === j) p.start = i;
    salva(); disegna();
  }

  $app.addEventListener('click', e => {
    const b = e.target.closest('button[data-a]');
    if (b && !b.disabled) azioni[b.dataset.a](b.dataset);
  });
  $app.addEventListener('change', e => {
    if (e.target.dataset.a === 'ritocca-chiamata') { ritocco.chiamate[e.target.dataset.n] = +e.target.value; disegna(); }
  });
  $app.addEventListener('submit', e => {
    e.preventDefault();
    if (e.target.dataset.a === 'salva-nomi') return salvaNomi(e.target);
    aggiungi(e.target.querySelector('input').value); salva(); disegna();
    document.getElementById('nuovo-nome')?.focus();
  });

  // Se c'è una partita aperta si torna dritti al tavolo.
  history.replaceState({ v: 'home' }, '');
  if (db.attiva) vai({ v: 'partita' }); else disegna(true);

  if ('serviceWorker' in navigator) navigator.serviceWorker.register('sw.js').catch(() => {});
})();
