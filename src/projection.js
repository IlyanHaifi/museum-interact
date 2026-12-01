const canal = new BroadcastChannel('deux-fenetres')
let total = 0

canal.onmessage = (event) => {
  if (event.data.type !== 'touche') return
  total++
  document.querySelector('#message').textContent = `${total} ahbwabwa`
}