// Configuración del demo
export const config = {
  /** Mostrar la fotografía del empleado en el escáner cuando está ACTIVO. */
  showPhotoOnScan: true,
  /** Imagen usada cuando el empleado aún no tiene foto cargada. */
  referencePhoto: '/foto-referencia.svg',
  /** Tamaño máximo (px) al que se reduce la foto antes de guardarla. */
  photoMaxSize: 320,
}

export const photoOf = (emp) => emp?.foto || config.referencePhoto
