import { publicGiftUrl, snowpostHome } from '../gifts.js'

// A received file and an embedded scene both contain a validated snapshot.
// Share the snapshot rather than the frame URL or the gift's destination.
export function setupRecipient(gift) {
  const $ = (id) => document.getElementById(id)
  const sheet = $('share-sheet'),
    field = $('received-link'),
    notice = $('share-notice'),
    send = $('send-received')
  $('recipient-tools').hidden = false
  for (const anchor of document.querySelectorAll('.wrap-new, .create-link'))
    anchor.href = snowpostHome + '#create'
  $('share-privacy').textContent = gift.code
    ? 'Anyone with this link can read the message and use the redeem code. Only share it privately.'
    : 'Anyone with this link can open the same gift and read the personal message.'
  const payload = { title: 'A gift from Snowpost', url: publicGiftUrl(gift) }
  send.hidden = typeof navigator.share !== 'function' || (navigator.canShare && !navigator.canShare(payload))
  $('share-gift').onclick = () => {
    notice.textContent = ''
    field.value = payload.url
    sheet.showModal()
  }
  $('share-close').onclick = () => sheet.close()
  sheet.onclick = (e) => {
    if (e.target !== sheet) return
    const box = sheet.getBoundingClientRect()
    if (e.clientX < box.left || e.clientX > box.right || e.clientY < box.top || e.clientY > box.bottom)
      sheet.close()
  }
  field.onfocus = () => field.select()
  $('copy-received').onclick = async () => {
    try {
      await navigator.clipboard.writeText(payload.url)
      notice.textContent = 'Gift link copied.'
    } catch {
      field.focus()
      field.select()
      notice.textContent = 'Link selected. Use Copy to share it.'
    }
  }
  send.onclick = async () => {
    notice.textContent = ''
    try {
      await navigator.share(payload)
      notice.textContent = 'Gift link shared.'
    } catch (error) {
      if (error.name !== 'AbortError') notice.textContent = 'Use Copy link to share this gift.'
    }
  }
}
