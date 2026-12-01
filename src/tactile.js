import { canal } from './canal.js'
const cadre = document.querySelector('#cadre')
const tableau = document.querySelector('#tableau')

// ---------- 1. ÉTAT ET INACTIVITÉ ----------

const DELAI = 60000 // 60 s sans contact : retour au repos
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
  clearTimeout(minuteur)
  minuteur = setTimeout(retourAuRepos, DELAI)
}

function retourAuRepos() {
  doigts.clear()
  arreterInertie()
  cadrerTableau()
  changerEtat('attractif')
}

// ---------- 2. POSITION ET ZOOM DU TABLEAU ----------

const ZOOM_MAX = 6
let x = 0, y = 0, echelle = 1

// Taille du tableau quand il est affiché en entier (zoom 1)
let largeur = 0, hauteur = 0

// Remet le tableau en entier, centré
function cadrerTableau() {
  const ajustement = Math.min(
    cadre.clientWidth / tableau.naturalWidth,
    cadre.clientHeight / tableau.naturalHeight,
  )
  largeur = tableau.naturalWidth * ajustement
  hauteur = tableau.naturalHeight * ajustement
  tableau.style.width = `${largeur}px`
  tableau.style.height = `${hauteur}px`
  x = 0; y = 0; echelle = 1
  afficher()
}

// Empêche de perdre le tableau hors de l'écran
function limiter(position, tailleCadre, tailleTableau) {
  if (tailleTableau <= tailleCadre) return (tailleCadre - tailleTableau) / 2 // centré
  return Math.min(0, Math.max(tailleCadre - tailleTableau, position))
}

function afficher() {
  x = limiter(x, cadre.clientWidth, largeur * echelle)
  y = limiter(y, cadre.clientHeight, hauteur * echelle)
  tableau.style.transform = `translate(${x}px, ${y}px) scale(${echelle})`
}

// Zoome en gardant le point (px, py) au même endroit, sous les doigts
function zoomer(facteur, px, py) {
  const nouvelle = Math.min(ZOOM_MAX, Math.max(1, echelle * facteur))
  const reel = nouvelle / echelle
  x = px - (px - x) * reel
  y = py - (py - y) * reel
  echelle = nouvelle
}

// ---------- 3. GESTES ----------

const doigts = new Map() // pointerId -> position

// Centre des doigts et distance entre eux (2 doigts maximum)
function mesurer() {
  const [a, b = a] = [...doigts.values()]
  return {
    cx: (a.x + b.x) / 2,
    cy: (a.y + b.y) / 2,
    distance: Math.hypot(b.x - a.x, b.y - a.y) || 1,
  }
}

cadre.addEventListener('pointerdown', e => {
  cadre.setPointerCapture(e.pointerId)
  doigts.set(e.pointerId, { x: e.clientX, y: e.clientY })
  arreterInertie()
})

cadre.addEventListener('pointermove', e => {
  if (!doigts.has(e.pointerId)) return
  signalerAction()

  const avant = mesurer()
  doigts.set(e.pointerId, { x: e.clientX, y: e.clientY })
  const apres = mesurer()

  // un ou deux doigts : déplacer
  const dx = apres.cx - avant.cx
  const dy = apres.cy - avant.cy
  x += dx
  y += dy
  if (doigts.size === 1) mesurerVitesse(dx, dy, e.timeStamp)

  // deux doigts : zoomer
  if (doigts.size >= 2) {
    zoomer(apres.distance / avant.distance, apres.cx, apres.cy)
    vx = 0; vy = 0
  }

  afficher()
})

function finDuGeste(e) {
  if (!doigts.delete(e.pointerId)) return
  if (doigts.size === 0 && e.timeStamp - dernierMouvement < 60) lancerInertie()
}
cadre.addEventListener('pointerup', finDuGeste)
cadre.addEventListener('pointercancel', finDuGeste)

// Molette : seulement pour tester le zoom sans écran tactile
cadre.addEventListener('wheel', e => {
  e.preventDefault()
  signalerAction()
  arreterInertie()
  zoomer(e.deltaY < 0 ? 1.15 : 1 / 1.15, e.clientX, e.clientY)
  afficher()
}, { passive: false })

// ---------- 4. INERTIE : le tableau glisse un peu après le geste ----------

let vx = 0, vy = 0          // vitesse en pixels par milliseconde
let dernierMouvement = 0
let image = 0               // identifiant de l'animation en cours

function mesurerVitesse(dx, dy, temps) {
  const duree = Math.max(1, temps - dernierMouvement)
  vx = 0.7 * vx + 0.3 * (dx / duree)
  vy = 0.7 * vy + 0.3 * (dy / duree)
  dernierMouvement = temps
}

function lancerInertie() {
  let precedent = performance.now()
  function glisser(maintenant) {
    const duree = Math.max(0, maintenant - precedent)
    precedent = maintenant
    x += vx * duree
    y += vy * duree
    const frein = Math.exp(-duree / 150)
    vx *= frein
    vy *= frein
    afficher()
    if (Math.hypot(vx, vy) > 0.02) image = requestAnimationFrame(glisser)
  }
  image = requestAnimationFrame(glisser)
}

function arreterInertie() {
  cancelAnimationFrame(image)
  vx = 0; vy = 0
}

// ---------- DÉMARRAGE ----------

window.addEventListener('pointerdown', signalerAction)
window.addEventListener('contextmenu', e => e.preventDefault())
window.addEventListener('resize', cadrerTableau)
tableau.addEventListener('load', cadrerTableau)
if (tableau.complete) cadrerTableau()
changerEtat('attractif')
