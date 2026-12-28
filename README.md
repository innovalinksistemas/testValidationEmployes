# Validación de Empleados

App con Vite + Vue 3 + Tailwind para validar colaboradores mediante código QR.
Los datos están en [Supabase](https://supabase.com) (tabla `empleados`).

## Pantallas

| Ruta | Uso |
|---|---|
| `/` | **Escáner** para comercios: lee el QR con la cámara (o código manual) y muestra ACTIVO / INACTIVO / NO VÁLIDO |
| `/login` | Inicio de sesión para las pantallas `/admin` |
| `/admin/empleados` | **Listado**: búsqueda, filtro por estado, dar de baja / reactivar |
| `/admin/empleados/nuevo`, `/admin/empleados/:id` | **Registro / edición** + credencial QR (imprimir, descargar PNG, regenerar) |

## Configurar Supabase

1. **Tablas:** en el SQL Editor de Supabase, ejecutar `supabase/schema.sql`. Opcional, para pruebas: `supabase/seed.sql`
   (4 empleados ficticios).
2. **Administrador:** crear el usuario en Authentication > Users y darle acceso desde el SQL Editor:
   ```sql
   insert into public.administradores
   select id from auth.users where email = 'correo@empresa.com';
   ```
3. **Claves:** crear el archivo `.env` con `VITE_SUPABASE_URL` y `VITE_SUPABASE_PUBLISHABLE_KEY` (clave **pública**: publishable / anon).
   Nunca usar la clave secret / `service_role`: las variables `VITE_` quedan visibles en el navegador.
4. **Despliegue:** definir las mismas dos variables en el hosting y volver a compilar (se leen al hacer el build).

### Tabla `empleados`
Al importar un CSV, los encabezados deben ser los nombres de columna:

| Dato | Columna |
|---|---|
| No.Emple. | `numero_empleado` (único) |
| Nombre del Empleado | `nombre` (obligatorio) |
| Cedula | `cedula` (obligatoria y única; se guarda sin guiones) |
| Código contrato | `codigo_contrato` |
| Activo | `activo` (`true` / `false`) |
| Nac (nacionalidad) | `nac` |
| Departamento | `departamento` |
| Categoría | `categoria` |
| Puesto | `puesto` (obligatorio) |

`foto` y `qr_token` son de la app: no incluirlas en el CSV; el token del QR se genera solo.

### Permisos
- **Escáner (público):** solo puede llamar a la función `validar_credencial`. No tiene acceso a las tablas.
- **Administradores:** leen y modifican empleados y el diseño de la tarjeta. Una cuenta que no esté en
  `administradores` no ve ningún dato.

## Ejecutar

```bash
npm install
npm run dev
```

- Web: `https://localhost:5173` (certificado autofirmado: aceptar la advertencia del navegador).

### Probar el escáner desde el celular
1. PC y celular en la misma red Wi‑Fi.
2. Abrir en el celular la URL "Network" que muestra Vite, p. ej. `https://192.168.1.50:5173`.
3. Aceptar el certificado y el permiso de cámara (la cámara requiere HTTPS).
4. Si Windows pregunta por el firewall para Node, permitir redes privadas.

> El lector de QR (`vue-qrcode-reader`) descarga su módulo WASM desde un CDN la primera vez que se usa en navegadores sin `BarcodeDetector` nativo (p. ej. Firefox/Safari de escritorio), por lo que necesita internet.

### Datos de prueba
`supabase/seed.sql` trae 4 empleados (María Rodríguez, `003-1112223-4`, está inactiva). En el escáner puede escribir
una cédula, p. ej. `001-1234567-8` (activo) o `003-1112223-4` (inactivo), para probar sin cámara.

## ID del empleado = cédula
El `id` de cada empleado es su **cédula**, guardada solo con dígitos (`00112345678`) y mostrada con formato
`001-1234567-8`. Se ingresa al registrar y no se puede modificar después.

## Diseño de la credencial (`/admin/tarjeta`)
- Un solo diseño para toda la empresa, guardado en la tabla `configuracion`.
- Opciones: plantillas, orientación vertical/horizontal, encabezado (opcional), nombre de empresa, subtítulo, logo, franja de color,
  fondo (color sólido, degradado o imagen con capa de color), colores de texto y acento, tipografía, foto (opcional) y su forma, altura del QR,
  campos visibles (puesto, departamento, cédula, pie de página) y texto del pie.
- Reverso opcional, igual para todos: imagen de un QR fijo (tamaño y posición), fondo y texto. Se imprime en una
  segunda página, alineada con el frente para doble cara.
- Vista previa en vivo con cualquier empleado; los cambios se aplican al presionar "Guardar diseño".
- Se imprime a tamaño real de tarjeta CR80 (54 × 85.6 mm). Al imprimir active "Gráficos de fondo" si el navegador no muestra los colores.

## Fotografía
- En el registro/edición se puede subir una foto (se recorta cuadrada y se reduce a 320 px antes de guardarse).
- Si el empleado no tiene foto se usa la imagen de referencia `public/foto-referencia.svg`.
- Se activa/desactiva en el escáner con `showPhotoOnScan` en `src/config.js`.
- La foto se guarda como base64 en la columna `foto`. Con muchos empleados conviene moverla a Supabase Storage y
  guardar solo la URL.

## Cómo funciona el QR
El QR contiene **solo un token aleatorio (UUID)**, no la cédula ni otros datos personales. El escáner consulta el estado en vivo,
así que si un empleado se da de baja, su QR impreso pasa a mostrarse como INACTIVO de inmediato.
- **Activo:** solo se muestra "EMPLEADO ACTIVO", la fotografía y el puesto.
- **Inactivo:** solo se muestra "EMPLEADO INACTIVO", sin ningún dato del empleado.
"Regenerar QR" crea un token nuevo e invalida el anterior (p. ej. credencial extraviada).

## Estructura

```
supabase/schema.sql              tablas, funciones y permisos
src/services/supabase.js         cliente de Supabase y mensajes de error
src/services/authService.js      sesión de administradores
src/services/employeeService.js  toda la lógica de datos (CRUD, estado, validación de QR)
src/composables/useAsync.js      loading/error para las vistas
src/utils/qr.js                  generación/descarga de QR
src/components/                  AppNav, ScanResult, EmployeeQrCard, CardBack, StatusBadge
src/views/                       ScannerView, LoginView, admin/EmployeeListView, admin/EmployeeFormView
```

## Pendientes para producción
- La validación manual por cédula es pública: quien conozca una cédula puede ver el puesto y la foto si está activo.
  Para evitarlo, quitar la rama de cédula de `validar_credencial`.
- Si se requiere, registrar cada validación y autenticar a los comercios.
