const canal = new BroadcastChannel('deux-fenetres')
const objet = document.querySelector('#zone')
const fingers = new Map();
let x = 0, y = 0, echelle = 1, rotation = 0;

document.querySelector('#bouton').addEventListener('click', () => {
  canal.postMessage({ type: 'touche' })
})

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
