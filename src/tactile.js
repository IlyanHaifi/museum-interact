const canal = new BroadcastChannel('deux-fenetres')
const objet = document.querySelector('#zone')
const fingers = new Map();
let x = 0, y = 0, echelle = 1, rotation = 0;

const DELAI = 5000 
let etat = 'attractif'
let minuteur

function changerEtat(nouvelEtat) {
  etat = nouvelEtat
  document.body.dataset.etat = etat          // pour le CSS
  canal.postMessage({ type: 'etat', etat })  // prévient la projection
}

// À appeler à chaque action du visiteur
function signalerAction() {
  if (etat === 'attractif') changerEtat('interaction')
  clearTimeout(minuteur)                          // annule l'ancien minuteur
  minuteur = setTimeout(retourAuRepos, DELAI)     // en relance un
}

function retourAuRepos() {
  fingers.clear()
  x = 0; y = 0; echelle = 1; rotation = 0
  objet.style.transform = ''
  changerEtat('attractif')
}

// N'importe quel toucher sur l'écran
window.addEventListener('pointerdown', signalerAction)

document.querySelector('#bouton').addEventListener('click', () => {
  signalerAction()
  changerEtat('decouverte')
  canal.postMessage({ type: 'touche' })
})

changerEtat('attractif') // état de départ

function mesurer() {
  const [a, b = a] = [...fingers.values()]
  const dx = b.x - a.x
  const dy = b.y - a.y
  return {
    cx: (a.x + b.x) / 2,
    cy: (a.y + b.y) / 2,
    distance: Math.hypot(dx, dy) || 1,
    angle: Math.atan2(dy, dx),
  }
}

function handlePinch([a, b]) {
  const { distance, angle } = mesurer()
  objet.style.transform = `translate(-50%, -50%) scale(${distance / 200}) rotate(${angle}rad)`
}


objet.addEventListener('pointerdown', e => {
  objet.setPointerCapture(e.pointerId);
  fingers.set(e.pointerId, { x: e.clientX, y: e.clientY });
});
objet.addEventListener('pointermove', e => {
  if (!fingers.has(e.pointerId)) return;
  signalerAction();

  const avant = mesurer();   // avant le mouvement
  fingers.set(e.pointerId, { x: e.clientX, y: e.clientY });
  const apres = mesurer();   // après le mouvement

  // déplacement (1 ou 2 doigts)
  x += apres.cx - avant.cx;
  y += apres.cy - avant.cy;

  // pincement + rotation (2 doigts)
  if (fingers.size === 2) {
    echelle *= apres.distance / avant.distance;
    rotation += apres.angle - avant.angle;
  }

  objet.style.transform =
    `translate(${x}px, ${y}px) rotate(${rotation}rad) scale(${echelle})`;
});
['pointerup', 'pointercancel'].forEach(t =>
  objet.addEventListener(t, e => fingers.delete(e.pointerId)));
