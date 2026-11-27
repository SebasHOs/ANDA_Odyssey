# Firebase: configuración, datos y despliegue

El juego usa tres servicios de Firebase:

| Servicio | Para qué |
| --- | --- |
| **Hosting** | Publicar el sitio (`dist/`) |
| **Authentication** (anónima) | Dar a cada navegador un identificador estable (`uid`) sin pedir cuenta |
| **Cloud Firestore** | Guardar el registro de jugadores y los resultados de los desafíos |

## 1. Crear el proyecto

1. Entra en <https://console.firebase.google.com> y crea un proyecto.
2. En el menú lateral abre **Authentication → Comenzar → Método de acceso → Anónimo → Habilitar.**
3. En el menú lateral abre **Firestore Database → Crear base de datos.** Elige una ubicación y el modo de producción (las reglas las publica este proyecto).
4. **Configuración del proyecto (engranaje) → General → Tus apps → Web (`</>`).** Registra la app y copia el objeto `firebaseConfig`.

## 2. Configurar el proyecto local

Copia `.env.example` como `.env.local` y rellénalo con los valores del paso anterior:

```
VITE_FIREBASE_API_KEY=...
VITE_FIREBASE_AUTH_DOMAIN=tu-proyecto.firebaseapp.com
VITE_FIREBASE_PROJECT_ID=tu-proyecto
VITE_FIREBASE_STORAGE_BUCKET=...
VITE_FIREBASE_MESSAGING_SENDER_ID=...
VITE_FIREBASE_APP_ID=...
```

Edita `.firebaserc` y sustituye `TU-PROJECT-ID` por el id de tu proyecto.

`.env.local` no se sube al repositorio (está en `.gitignore`). Estas claves no son secretas: viajan al navegador de cualquier jugador. Lo que protege los datos son las reglas de Firestore.

Los valores se leen al compilar: si cambias `.env.local`, vuelve a ejecutar `npm run build` (o reinicia `npm run dev`).

## 3. Publicar

```bash
npm install -g firebase-tools     # una sola vez
firebase login
npm run deploy                    # compila y publica hosting + reglas + índices
```

Al terminar, la CLI muestra la URL pública (`https://tu-proyecto.web.app`).

Para publicar por partes: `npm run deploy:hosting` (solo el sitio) o `npm run deploy:rules` (solo reglas e índices).

## Modelo de datos

### `players/{uid}`

Un documento por jugador. Lo crea el juego al registrar el nombre y lo actualiza al elegir personaje, al ver la intro y en cada visita.

| Campo | Tipo | Descripción |
| --- | --- | --- |
| `name` | string (1–18) | Nombre del operador |
| `characterId` | string | Personaje elegido (`iris`, `nova`, `atlas`, `dante`, `lyra`, `magnus`); vacío hasta que elige |
| `introSeen` | boolean | Ya vio la cinemática |
| `createdAt` | timestamp | Primer registro |
| `updatedAt` | timestamp | Último cambio o visita |

### `scores/{challengeId}_{uid}`

Mejor resultado de un jugador en un desafío. La colección está preparada para los minijuegos; el juego todavía no escribe en ella (el Desafío 01 está "en preparación"). Se usa desde `src/services/firebase/challengeRepository.js`.

| Campo | Tipo | Descripción |
| --- | --- | --- |
| `challengeId` | string | Por ejemplo `challenge-01` |
| `uid` | string | Dueño del resultado |
| `playerName`, `characterId` | string | Copia para pintar la tabla sin leer `players` |
| `score` | number | Puntuación (mayor es mejor) |
| `durationMs` | number | Duración de la partida |
| `updatedAt` | timestamp | Cuándo se consiguió |

La tabla de posiciones consulta por `challengeId` y ordena por `score` descendente; el índice compuesto está en `firestore.indexes.json`.

## Reglas de seguridad (`firestore.rules`)

- Hay que tener sesión (anónima) para cualquier operación.
- `players/{uid}`: solo su dueño lo lee y lo escribe. Nadie puede listar a los demás jugadores desde el juego; el listado se consulta en la consola de Firebase.
- `scores`: cualquier jugador puede leerlos; cada uno solo escribe el suyo y solo si mejora su puntuación.
- Se validan tipos, longitudes y que no haya campos de más. No se puede borrar desde el juego.

Las puntuaciones las envía el navegador, así que un jugador con conocimientos técnicos podría falsear la suya. Para un evento interno suele bastar; si hay premios en juego, valida el resultado en el servidor (Cloud Functions).

## Probar en local con emuladores

```bash
npm run emulators                         # Auth :9099 · Firestore :8080 · interfaz en :4000
# en otra terminal, con VITE_USE_FIREBASE_EMULATORS=true en .env.local (y el resto de valores rellenos):
npm run dev
```

El emulador de Firestore necesita Java instalado (la CLI avisa si tu versión es demasiado antigua). Con los emuladores puedes probar las reglas y ver los documentos sin tocar el proyecto real. Conviene hacerlo antes del primer despliegue.

## Ver quién se ha registrado

Consola de Firebase → **Firestore Database → Datos → `players`**. Desde ahí también puedes borrar registros al terminar el evento.

## Problemas frecuentes

| Síntoma | Causa habitual |
| --- | --- |
| La consola del navegador muestra `auth/configuration-not-found` u `operation-not-allowed` | Falta habilitar el proveedor **Anónimo** en Authentication |
| `Missing or insufficient permissions` | No se han publicado las reglas (`npm run deploy:rules`) |
| No aparece nada en `players` | `.env.local` vacío o sin recompilar tras cambiarlo |
| `The query requires an index` | Falta publicar los índices (`npm run deploy:rules`) |

Si la nube falla, el juego sigue funcionando: guarda en el navegador y reintenta en el siguiente cambio o al recuperar la conexión.
