# Terratio Monitoring

PWA para registrar monitoreos de plagas en lotes, con GPS, guardado local y sincronización al recuperar la conexión. Los cinco lotes iniciales corresponden a Charata, Chaco.

**Horas reales dedicadas** · _Pendiente de completar por Lautaro._

## Instalación

Necesitás Docker con Compose, Node.js 22 LTS o posterior y Bun. Desde la raíz del repositorio:

```bash
docker compose up -d --build
curl -fsS http://localhost:3001/health
cd frontend
bun install --frozen-lockfile
bun run build
bun run start --hostname 0.0.0.0
```

Abrí `http://localhost:3000` en la Mac. Para cambios de código usá `bun run dev`. Probá la instalación y la reapertura offline con `build` y `start`.

Compose levanta Express y PostgreSQL. Al abrir, el backend aplica las migraciones de Umzug y carga los cinco lotes iniciales si faltan. El volumen `postgres_data` persiste la base y `backend/uploads` guarda las fotos. Podés pausar los servicios con `docker compose stop` y retomarlos con `docker compose up -d`. Para conservar la base, mantené el volumen existente.

## Acceso desde el celular

Conectá la Mac y el celular a la misma red. Abrí `http://IP_DE_LA_MAC:3000` para comprobar acceso y probar la simulación. El navegador usa rutas relativas `/api/…`. Next.js reenvía las solicitudes a Express desde la Mac, por defecto a `http://127.0.0.1:3001`. Si Express está en otro destino, copiá `frontend/.env.example` a `frontend/.env.local`, configurá `API_ORIGIN` y volvé a compilar. Los lotes, los envíos, el historial y las fotos pasan por el mismo origen.

Para el GPS real y la instalación offline en un celular, usá HTTPS con un certificado que ese dispositivo confíe. En una red local, podés instalar Caddy en la Mac y apuntarlo al frontend. Reemplazá la IP por la de tu Mac. [HTTPS local con Caddy](https://caddyserver.com/docs/automatic-https#local-https) · [Comando de proxy de Caddy](https://caddyserver.com/docs/command-line#caddy-reverse-proxy)

```bash
caddy reverse-proxy --from https://192.168.1.20:8443 --to http://127.0.0.1:3000 --internal-certs
```

Instalá en el dispositivo el certificado raíz de esa instancia de Caddy. En macOS suele estar en `~/Library/Application Support/Caddy/pki/authorities/local/root.crt`. El comando `caddy environ` indica el directorio de datos. En iOS, después de instalar el perfil, habilitá la confianza en Ajustes → General → Información → Configuración de confianza de certificados. Abrí `https://192.168.1.20:8443` en el celular y usá siempre la misma URL para conservar el acceso a los datos de ese origen. [Directorio de datos de Caddy](https://caddyserver.com/docs/conventions#data-directory) · [Confianza de certificados en iOS](https://support.apple.com/en-us/102390)

## Arquitectura y modo offline

- Next.js App Router, TypeScript y Tailwind para la interfaz. Leaflet dibuja los polígonos y las posiciones, y Turf.js resuelve la geometría. El mapa vectorial usa los lotes de la API y funciona sin teselas, fuentes ni scripts remotos.
- IndexedDB, con `idb`, guarda la última respuesta válida de `GET /fields` y los monitoreos con sus fotos. Los lotes se reemplazan en una transacción al abrir con conexión o al recuperarla. Si falla la descarga, se usa la última versión guardada.
- Express valida el multipart con Multer y los datos con Zod. Sequelize guarda los monitoreos en PostgreSQL. El historial consulta `GET /fields/:id/monitoring-records` y muestra las fotos servidas por Express.
- El build genera el service worker con el HTML, el manifest, los iconos y los recursos versionados de Next.js, incluidos los chunks de Leaflet. El worker instala la versión completa antes de activarla. Una actualización espera a que se cierren las pestañas que usan la versión anterior. La caché se limita a la interfaz y sus recursos. Los POST y las lecturas de la API pasan directo a la red.

Abrí primero con conexión y esperá **Lista para usar sin conexión**. Instalá la app desde el navegador. Abrila una vez con conexión desde el icono instalado y esperá el mismo mensaje. Después activá modo avión, cerrala y reabrila. Podés ver el mapa y las cargas del dispositivo, simular posiciones y guardar un monitoreo con foto. El historial del servidor vuelve a estar disponible al recuperar la conexión.

## Sincronización

Cada carga obtiene un UUID al guardarse y se escribe en IndexedDB antes de intentar el envío. El `FormData` se arma en cada intento a partir de esa copia, con el mismo UUID, fecha, datos y bytes de la foto. La cola se procesa al abrir, al volver a primer plano, al recuperar la conexión, después de guardar con conexión y con **Sincronizar ahora**. Una promesa coordina los disparadores dentro de la página. Web Locks coordina pestañas cuando el navegador lo admite.

- **Pendiente** · Espera el primer envío o un reintento tras una interrupción de red o un tiempo de espera agotado.
- **Error** · Hubo un rechazo HTTP o la respuesta no confirmó el UUID. El registro y la foto quedan guardados y pueden reintentarse.
- **Sincronizado** · El servidor respondió HTTP 201 al crear o HTTP 200 al reconocer el mismo envío, y devolvió el UUID original.

Si el servidor guarda la carga y la conexión se corta antes de recibir su respuesta, la app vuelve a enviar el mismo UUID. PostgreSQL identifica la fila por ese UUID y el backend acepta el reintento si coinciden los datos y la foto. Si difieren, devuelve HTTP 409. Cada registro conserva su fecha de captura, por la que se ordena el historial de más nuevo a más antiguo.

## GPS y simulación

La precisión se expresa en metros y se dibuja como un radio alrededor del punto. El lote se sugiere automáticamente si el punto cae en un único polígono y la distancia a su borde supera la precisión informada. Si el radio toca un borde o alcanza otros lotes, la app indica los candidatos y deja la elección al usuario. El formulario permite elegir el lote manualmente en cualquier momento.

En **Simulación y traslado** están los cinco puntos del enunciado y el formulario para cargar latitud, longitud y precisión. **Volver al GPS real** desactiva la simulación. **Trasladar lotes a mi ubicación** requiere permiso de ubicación y mueve los polígonos en memoria. Toma como origen el centro del primer lote y traslada cada vértice conservando su distancia y rumbo respecto de ese centro. Sirve para caminar por una zona de prueba cercana. **Restaurar lotes originales** vuelve a los polígonos recibidos del servidor.

## iOS

- En Safari, usá Compartir → Agregar a pantalla de inicio y activá **Abrir como app web** si aparece. Hacé la primera apertura de la app instalada con red, ya que el almacenamiento que usa puede ser distinto al de la pestaña de Safari. [Instalación en iPhone](https://support.apple.com/en-us/guide/iphone/iphea86e5236/ios)
- La sincronización ocurre con la app abierta o al volver a primer plano. Safari puede suspender la app en segundo plano. La implementación funciona sin depender de Background Sync. [Disponibilidad de Background Sync](https://developer.mozilla.org/en-US/docs/Web/API/Background_Synchronization_API)
- iOS puede liberar almacenamiento del navegador. Si eso ocurre antes de sincronizar, las cargas locales pueden perderse. La validación de foto admite JPEG, PNG y WebP de menos de 5 MiB. Si la cámara entrega HEIC, elegí una foto compatible o configurá la cámara en **Más compatible**. [Almacenamiento de WebKit](https://webkit.org/blog/14403/updates-to-storage-policy/)

## Verificación

Desde `frontend`:

```bash
bun run typecheck
bun run lint
bun test
bun run build
```

Desde `backend`, con una API de prueba levantada:

```bash
bunx --no-install tsc --noEmit
TEST_API_URL=http://localhost:3001 bun run test
```

Los tests del frontend cubren los cinco puntos GPS, el traslado, la pérdida de respuesta, el reintento con la misma foto, la confirmación del UUID y los disparos concurrentes. El test multipart del backend crea un registro y una foto, verifica un 201 seguido de un 200 y comprueba que quede una sola fila con los bytes originales. Usá una base de pruebas si querés mantener el historial limpio.

## Mejoras futuras

Ampliaría las pruebas de instalación y reapertura en dispositivos iOS y Android, agregaría reintentos con espera progresiva para cortes intermitentes y ofrecería una exportación de las cargas locales pendientes para recuperarlas si cambia el dispositivo. El despliegue público queda pendiente.
