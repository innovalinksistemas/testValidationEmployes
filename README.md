# Validación de Empleados (demo)

Demo con Vite + Vue 3 + Tailwind para validar colaboradores mediante código QR.
Por ahora la "base de datos" es [json-server](https://github.com/typicode/json-server) sobre `mock/db.json`.

## Pantallas

| Ruta | Uso |
|---|---|
| `/` | **Escáner** para comercios: lee el QR con la cámara (o código manual) y muestra ACTIVO / INACTIVO / NO VÁLIDO |
| `/admin/empleados` | **Listado**: búsqueda, filtro por estado, dar de baja / reactivar |
| `/admin/empleados/nuevo`, `/admin/empleados/:id` | **Registro / edición** + credencial QR (imprimir, descargar PNG, regenerar) |

## Ejecutar

```bash
npm install
npm run dev
```

- Web: `https://localhost:5173` (certificado autofirmado: aceptar la advertencia del navegador).
- API mock: `http://localhost:3001/employees` (la web la consume vía proxy en `/api`).

### Probar el escáner desde el celular
1. PC y celular en la misma red Wi‑Fi.
2. Abrir en el celular la URL "Network" que muestra Vite, p. ej. `https://192.168.1.50:5173`.
3. Aceptar el certificado y el permiso de cámara (la cámara requiere HTTPS).
4. Si Windows pregunta por el firewall para Node, permitir redes privadas.

> El lector de QR (`vue-qrcode-reader`) descarga su módulo WASM desde un CDN la primera vez que se usa en navegadores sin `BarcodeDetector` nativo (p. ej. Firefox/Safari de escritorio), por lo que necesita internet.

### Datos de prueba
`mock/db.json` trae 4 empleados (María Rodríguez, `003-1112223-4`, está inactiva). En el escáner puede escribir
una cédula, p. ej. `001-1234567-8` (activo) o `003-1112223-4` (inactivo), para probar sin cámara.

## ID del empleado = cédula
El `id` de cada empleado es su **cédula**, guardada solo con dígitos (`00112345678`) y mostrada con formato
`001-1234567-8`. Se ingresa al registrar y no se puede modificar después.

## Diseño de la credencial (`/admin/tarjeta`)
- Un solo diseño para toda la empresa, guardado en `cardDesign` dentro de `db.json`.
- Opciones: plantillas, orientación vertical/horizontal, nombre de empresa, subtítulo, logo, franja de color,
  fondo (color sólido, degradado o imagen con capa de color), colores de texto y acento, tipografía, forma de la foto,
  campos visibles (puesto, departamento, cédula, pie de página) y texto del pie.
- Vista previa en vivo con cualquier empleado; los cambios se aplican al presionar "Guardar diseño".
- Se imprime a tamaño real de tarjeta CR80 (54 × 85.6 mm). Al imprimir active "Gráficos de fondo" si el navegador no muestra los colores.

## Fotografía
- En el registro/edición se puede subir una foto (se recorta cuadrada y se reduce a 320 px antes de guardarse).
- Si el empleado no tiene foto se usa la imagen de referencia `public/foto-referencia.svg`.
- Se activa/desactiva en el escáner con `showPhotoOnScan` en `src/config.js`.
- En el demo la foto se guarda como base64 dentro de `db.json`; en producción debe ir a un almacenamiento
  de archivos (S3, Blob Storage, etc.) y guardarse solo la URL.

## Cómo funciona el QR
El QR contiene **solo un token aleatorio (UUID)**, no la cédula ni otros datos personales. El escáner consulta el estado en vivo,
así que si un empleado se da de baja, su QR impreso pasa a mostrarse como INACTIVO de inmediato.
- **Activo:** solo se muestra "EMPLEADO ACTIVO", la fotografía y el puesto (cargo).
- **Inactivo:** solo se muestra "EMPLEADO INACTIVO", sin ningún dato del empleado.
"Regenerar QR" crea un token nuevo e invalida el anterior (p. ej. credencial extraviada).

## Estructura

```
mock/db.json                     datos (json-server)
src/services/http.js             cliente fetch, BASE_URL = VITE_API_URL || '/api'
src/services/employeeService.js  toda la lógica de datos (CRUD, estado, validación de QR)
src/composables/useAsync.js      loading/error para las vistas
src/utils/qr.js                  generación/descarga de QR
src/components/                  AppNav, ScanResult, EmployeeQrCard, StatusBadge
src/views/                       ScannerView, admin/EmployeeListView, admin/EmployeeFormView
```

## Migración a producción
- Reemplazar json-server por el backend real y definir `VITE_API_URL`. Las vistas solo usan `employeeService.js`.
- Mover al backend: generación de `codigo` y `qrToken`, fechas de baja, validación de documento único.
- Exponer un endpoint de validación dedicado (p. ej. `GET /validate/:token`) que devuelva solo datos públicos,
  como hace hoy `validateCredential()`.
- Agregar autenticación al módulo admin y, si se requiere, a los comercios que validan (y registrar cada validación).
- Usar HTTPS con certificado real.
