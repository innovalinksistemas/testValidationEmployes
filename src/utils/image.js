function loadImage(file) {
  return new Promise((resolve, reject) => {
    if (!file?.type?.startsWith('image/')) return reject(new Error('El archivo debe ser una imagen'))
    const url = URL.createObjectURL(file)
    const img = new Image()
    img.onload = () => {
      URL.revokeObjectURL(url)
      resolve(img)
    }
    img.onerror = () => {
      URL.revokeObjectURL(url)
      reject(new Error('No se pudo leer la imagen'))
    }
    img.src = url
  })
}

/**
 * Recorta al centro en cuadrado, reduce la imagen y la devuelve como dataURL JPEG.
 * En el demo la foto se guarda en db.json; en producción se subiría a un almacenamiento de archivos.
 */
export async function imageFileToDataUrl(file, size = 320, quality = 0.82) {
  const img = await loadImage(file)
  const side = Math.min(img.width, img.height)
  const canvas = document.createElement('canvas')
  canvas.width = canvas.height = Math.min(size, side)
  canvas
    .getContext('2d')
    .drawImage(img, (img.width - side) / 2, (img.height - side) / 2, side, side, 0, 0, canvas.width, canvas.height)
  return canvas.toDataURL('image/jpeg', quality)
}

/**
 * Reduce la imagen manteniendo su proporción (sin recortar).
 * Use 'image/png' para conservar transparencias (logos).
 */
export async function imageFileToDataUrlFit(file, maxSize = 800, mime = 'image/jpeg', quality = 0.85) {
  const img = await loadImage(file)
  const scale = Math.min(1, maxSize / Math.max(img.width, img.height))
  const canvas = document.createElement('canvas')
  canvas.width = Math.round(img.width * scale)
  canvas.height = Math.round(img.height * scale)
  canvas.getContext('2d').drawImage(img, 0, 0, canvas.width, canvas.height)
  return canvas.toDataURL(mime, quality)
}
