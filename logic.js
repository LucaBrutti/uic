/* Regole di UIC: solo calcoli, niente schermo. */
const UIC = (() => {
  const MAZZO = 40, MIN_G = 2, MAX_G = 12;

  const turniPerGiro = n => Math.floor(MAZZO / n);
  // I giocatori sono in ordine di posto, andando verso destra.
  const mazziere = (giro, t, n) => (giro.start + t) % n;
  const chiamante = (start, n) => (start + turniPerGiro(n)) % n;
  const avanzate = (n, carte) => MAZZO - n * carte;

  function punti(chiamata, giusto) {
    if (!giusto) return 0;
    return chiamata === 0 ? 1 : chiamata * 2;
  }

  const nuovoGiro = (start, n) => ({ start, caller: chiamante(start, n), turni: [] });

  function nuovaPartita(nomi, start, id, data) {
    return { id, data, nomi, giri: [nuovoGiro(start, nomi.length)], fase: 'dai', bozza: null, svelati: 0, interrotta: false };
  }

  const giroFinito = (giro, n) => giro.turni.length >= turniPerGiro(n);

  // Si continua a destra; se chiamerebbe chi ha già chiamato, si slitta di uno.
  function prossimoStart(p) {
    const n = p.nomi.length;
    const gia = new Set(p.giri.filter(g => giroFinito(g, n)).map(g => g.caller));
    if (gia.size >= n) return null;
    const ultimo = p.giri[p.giri.length - 1];
    let s = (ultimo.start + turniPerGiro(n)) % n;
    while (gia.has(chiamante(s, n))) s = (s + 1) % n;
    return s;
  }

  function puntiGiro(giro, n) {
    const tot = Array(n).fill(0);
    for (const t of giro.turni) for (let i = 0; i < n; i++) tot[i] += punti(t.chiamate[i], t.giusti[i]);
    return tot;
  }

  function puntiTotali(p) {
    const n = p.nomi.length, tot = Array(n).fill(0);
    for (const g of p.giri) puntiGiro(g, n).forEach((v, i) => { tot[i] += v; });
    return tot;
  }

  // Dal primo all'ultimo; a pari punti, pari merito.
  function classifica(tot) {
    return tot.map((v, i) => ({ i, punti: v, posto: 1 + tot.filter(x => x > v).length }))
      .sort((a, b) => a.posto - b.posto || a.i - b.i);
  }

  // Le mani prese devono fare in tutto il numero di carte: questi esiti sono possibili?
  function contiTornano(chiamate, giusti, carte) {
    let raggiungibili = new Set([0]);
    chiamate.forEach((c, i) => {
      const dopo = new Set();
      for (const s of raggiungibili) for (let m = 0; s + m <= carte; m++) {
        if (giusti[i] ? m === c : m !== c) dopo.add(s + m);
      }
      raggiungibili = dopo;
    });
    return raggiungibili.has(carte);
  }

  return { MAZZO, MIN_G, MAX_G, turniPerGiro, mazziere, chiamante, avanzate, punti, nuovoGiro, nuovaPartita,
    giroFinito, prossimoStart, puntiGiro, puntiTotali, classifica, contiTornano };
})();
