/* Tutte le battute stanno qui: si cambiano e si aggiungono senza toccare il resto. */
const BATTUTE = {
  // I motti degli assi delle carte trevisane
  motti: {
    denari: 'Non val saper a chi ha fortuna contra',
    coppe: 'Per un punto Martin perse la cappa',
    spade: 'Non ti fidar di me se il cuor ti manca',
    bastoni: 'Se ti perdi tuo danno',
  },
  inizioPartita: [
    'Bicchieri pieni? Allora si può cominciare.',
    "'Ndemo, fioi, che il prosecco si scalda.",
    'Amici come prima. Forse.',
  ],
  inizioGiro: [
    'Giro nuovo, stesse facce. Si riparte da una carta.',
    'Si ricomincia. Chi è rimasto a secco, riempia adesso.',
    'Nuovo giro: tutti convinti che questo sarà quello buono.',
  ],
  ultimoTurno: [
    'Ultimo turno del giro: adesso si vede chi bluffava.',
    'Ultimo turno. Posate il bicchiere, per una volta.',
  ],
  tuttiGiusti: [
    'Tutti giusti! Qui ci vuole un brindisi.',
    'Hanno indovinato tutti. Sospetto, ma bello.',
  ],
  nessunoGiusto: [
    'Nessuno ha indovinato. Complimenti vivissimi.',
    'Zero su tutta la linea. Colpa del prosecco, chiaro.',
    'Tutti sbagliati. Almeno il prato è bello.',
  ],
  unoGiusto: [
    'Solo {nome} ha indovinato. Gli altri facevano presenza.',
    '{nome} e poi il deserto.',
  ],
  colpoGrosso: [
    '{nome} porta a casa {punti} punti. Controllate le maniche.',
    '{punti} punti per {nome}. Ostregheta!',
  ],
  normale: [
    'Tra un brindisi e l’altro, anche un bicchiere d’acqua. Lo dice la nonna.',
    'Chi ha appoggiato il bicchiere sul mazzo?',
    'Occhio al vento, che le carte in prato hanno le gambe.',
    'Se una carta è macchiata di prosecco, ormai la conoscono tutti.',
    'Ocio, che qualcuno sbircia.',
    'Mescolate bene, che prima si è visto tutto.',
    'Le lamentele si accettano solo per iscritto.',
    'Dare la colpa alle carte è permesso, ma non fa punti.',
  ],
  troppeMani: ['Qualcuno si farà male.', 'Ci sarà da litigare.', 'Troppa fiducia, o troppo prosecco.'],
  pocheMani: ['Qualcuno prenderà mani che non vuole.', 'Tutti timidi, eh?', 'Avanza roba: ocio.'],
  maniGiuste: ['Potreste indovinare tutti. Non succederà.', 'Conti perfetti. Dura poco.'],
  fineGiro: [
    'Il giro di carte va a {primi}. Quello da bere lo offre {ultimi}.',
    '{primi} gongola, {ultimi} versa da bere.',
  ],
  fineGiroPlurale: [
    'In testa ci sono {primi}. Da bere offre {ultimi}.',
  ],
  finale: [
    '{primi} vince tutto. {ultimi} lava i bicchieri.',
    'Onore a {primi}. A {ultimi} tocca raccogliere le bottiglie.',
  ],
  finalePlurale: ['Vincono {primi}. {ultimi} lava i bicchieri.'],
  tuttiPari: 'Tutti pari. Tanta fatica per niente: si stappa.',
};
