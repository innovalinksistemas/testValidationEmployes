import QRCode from 'qrcode'

export function generateQrDataUrl(text, width = 320) {
  return QRCode.toDataURL(text, { width, margin: 2, errorCorrectionLevel: 'M' })
}

export function downloadDataUrl(dataUrl, filename) {
  const a = document.createElement('a')
  a.href = dataUrl
  a.download = filename
  document.body.appendChild(a)
  a.click()
  a.remove()
}
