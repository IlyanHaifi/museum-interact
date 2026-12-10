import { canal } from './canal.js'
import { enigmes } from './enigmes.js'
const cadre = document.querySelector('#cadre')
const tableau = document.querySelector('#tableau')
const halo = document.querySelector('#halo')
const bouton = document.querySelector('#suivant')
const carnet = document.querySelector('#carnet')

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
    appui = null
    erreurs = 0
    // retour à la première énigme
    clearTimeout(suite)
    clearTimeout(revision)
    viderCarnet()
    numero = 0
    enigme = enigmes[0]
    tableau.src = `/tableaux/${enigme.tableau}`
    canal.postMessage({ type: 'enigme', numero })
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

    if (doigts.size === 1 && etat !== 'attractif') {
        appui = { x: e.clientX, y: e.clientY, temps: e.timeStamp }
    } else {
        appui = null
    }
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
    if (e.type === 'pointerup' && appui) {
        const distance = Math.hypot(e.clientX - appui.x, e.clientY - appui.y)
        const duree = e.timeStamp - appui.temps
        if (distance < 12 && duree < 400) {
            repondre(e.clientX, e.clientY)
            return
        }
    }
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

// ---------- 5. RÉPONSE ----------

let numero = 0
let enigme = enigmes[numero]
let appui = null
let erreurs = 0
let suite // minuteur de l'enchaînement

// Position à l'écran -> position dans l'image, en %
function positionDansTableau(px, py) {
    return {
        x: (px - x) / (largeur * echelle) * 100,
        y: (py - y) / (hauteur * echelle) * 100,
    }
}

function estDansZone(p, zone) {
    const dx = p.x - zone.x
    const dy = (p.y - zone.y) * (hauteur / largeur) // sinon le cercle serait aplati
    return Math.hypot(dx, dy) <= zone.rayon
}

function repondre(px, py) {
    // on ne répond que pendant une énigme (pas pendant l'explication ni la transition)
    if (etat !== 'interaction') return
    const p = positionDansTableau(px, py)
    if (p.x < 0 || p.x > 100 || p.y < 0 || p.y > 100) return // hors du tableau

    if (estDansZone(p, enigme.zone)) {
        changerEtat('explication') // le CSS fait apparaître le bouton
        bouton.textContent = numero === enigmes.length - 1 ? 'Terminer' : 'Énigme suivante'
        illuminer(enigme.zone)
        repmlirCase(numero)
        canal.postMessage({ type: 'bonne-reponse', numero })
    } else {
        erreurs++
        secouer()
        canal.postMessage({ type: 'erreur', erreurs })
    }
}

// Le visiteur choisit quand passer à la suite
bouton.addEventListener('click', enigmeSuivante)

function enigmeSuivante() {
    clearTimeout(suite)
    clearTimeout(revision)
    const ancienTableau = enigme.tableau
    numero++

    if (numero >= enigmes.length) { // 10e énigme : la fin viendra à l'étape 6
        retourAuRepos()
        return
    }

    enigme = enigmes[numero]
    erreurs = 0
    canal.postMessage({ type: 'enigme', numero })

    if (enigme.tableau !== ancienTableau) {
        changerEtat('transition')
        tableau.src = `/tableaux/${enigme.tableau}` // 'load' recadre tout seul
        suite = setTimeout(() => changerEtat('interaction'), 3000)
    } else {
        changerEtat('interaction')
    }
}

function secouer() {
    cadre.animate(
        { transform: ['translateX(0)', 'translateX(-10px)', 'translateX(10px)', 'translateX(-6px)', 'translateX(0)'] },
        { duration: 300 },
    )
}

// Place le halo sur la zone, avec la même position et le même zoom que le tableau
function illuminer(zone) {
    const rayon = zone.rayon / 100 * largeur * echelle
    halo.style.width = `${rayon * 2}px`
    halo.style.height = `${rayon * 2}px`
    halo.style.left = `${x + zone.x / 100 * largeur * echelle - rayon}px`
    halo.style.top = `${y + zone.y / 100 * hauteur * echelle - rayon}px`
    halo.animate({ opacity: [0, 1, 0] }, { duration: 1500 })
}



// ---------- 6. CARNET ----------

// une case vide par énigme
const cases = enigmes.map((e, i) => {
    const bouton = document.createElement('button')
    bouton.type = 'button'
    bouton.className = 'case'
    bouton.disabled = true // vide = on ne peut pas appuyer
    bouton.addEventListener('click', () => revoir(i))
    carnet.append(bouton)
    return bouton
})

// remplit la case avec un gros plan du détail trouvé
function remplirCase(i) {
    const { tableau: fichier, zone, reponse } = enigmes[i]
    const img = document.createElement('img')
    img.src = `/tableaux/${fichier}`
    img.alt = reponse
    img.style.width = `${100 / (zone.rayon * 4) * 100}%`         // zoom sur le détail
    img.style.transform = `translate(-${zone.x}%, -${zone.y}%)`   // centre le détail
    cases[i].replaceChildren(img)
    cases[i].disabled = false
}

function viderCarnet() {
    cases.forEach(c => {
        c.replaceChildren()
        c.disabled = true
    })
}

// réaffiche une explication au mur, puis revient à l'énigme en cours
let revision
function revoir(i) {
    canal.postMessage({ type: 'bonne-reponse', numero: i })
    clearTimeout(revision)
    revision = setTimeout(remettreMur, 10000)
}

function remettreMur() {
    if (etat === 'explication') canal.postMessage({ type: 'bonne-reponse', numero })
    else canal.postMessage({ type: 'enigme', numero })
}

// ---------- DÉMARRAGE ----------

window.addEventListener('pointerdown', signalerAction)
window.addEventListener('contextmenu', e => e.preventDefault())
window.addEventListener('resize', cadrerTableau)
tableau.addEventListener('load', cadrerTableau)
if (tableau.complete) cadrerTableau()
changerEtat('attractif')
