import { canal } from './canal.js'
import { enigmes } from './enigmes.js'

const $ = (selecteur) => document.querySelector(selecteur)

function montrerQuestion(numero) {
  $('#question').textContent = enigmes[numero].question
  $('#vue-question').hidden = false
  $('#vue-explication').hidden = true
}

function montrerExplication(numero) {
  const enigme = enigmes[numero]
  $('#reponse').textContent = enigme.reponse
  $('#explication').textContent = enigme.explication
  recadrer($('#detail'), enigme)
  $('#vue-question').hidden = true
  $('#vue-explication').hidden = false
}

// Affiche seulement le détail trouvé, autour de la zone de la réponse
function recadrer(image, enigme) {
  const { x, y, rayon } = enigme.zone
  const marge = rayon * 2
  image.src = `/tableaux/${enigme.tableau}`
  image.style.setProperty('object-view-box',
    `inset(${y - marge}% ${100 - x - marge}% ${100 - y - marge}% ${x - marge}%)`)
}

canal.onmessage = (event) => {
  const m = event.data
  if (m.type === 'etat') {
    $('#etat').textContent = m.etat
    if (m.etat === 'attractif') montrerQuestion(0) // retour au repos
  }
  if (m.type === 'bonne-reponse') montrerExplication(m.numero)
  if (m.type === 'enigme') montrerQuestion(m.numero)
}

montrerQuestion(0) // au chargement