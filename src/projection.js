import { canal } from './canal.js'

canal.onmessage = (event) => {
  if (event.data.type === 'etat') {
    document.querySelector('#etat').textContent = event.data.etat
  }
}
