const canal = new BroadcastChannel('deux-fenetres')
const message = document.querySelector('#message')
let total = 0

canal.onmessage = (event) => {
  if (event.data.type === 'touche') {
    total++
    message.textContent = `${total} ahbwabwa`
  }

  if (event.data.type === 'etat') {
    document.querySelector('#etat').textContent = event.data.etat
    if (event.data.etat === 'attractif') {
      total = 0
      message.textContent = 'En attente du bouton'
    }
  }
}