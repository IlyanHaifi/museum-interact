import { canal } from './canal.js'
const texte = document.querySelector('#etat')

canal.onmessage = (event) => {
  const m = event.data
  if (m.type === 'etat') texte.textContent = m.etat
  if (m.type === 'bonne-reponse') texte.textContent = `Trouvé : ${m.reponse}`
  if (m.type === 'erreur') texte.textContent = `Erreur n°${m.erreurs}`
}