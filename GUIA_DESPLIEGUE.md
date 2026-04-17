# Guía de Despliegue SIRI — Paso a Paso
## De cero a producción en Vercel + Firebase

---

## PASO 1 — Crear cuenta y proyecto en Firebase

1. Ve a **https://firebase.google.com** y haz clic en **"Ir a la consola"**
2. Inicia sesión con tu cuenta de Google
3. Haz clic en **"Agregar proyecto"**
4. Nombre del proyecto: `siri-ministerio` (o el que prefieras)
5. Desactiva Google Analytics (no es necesario) → clic en **"Crear proyecto"**
6. Espera unos segundos hasta que termine

---

## PASO 2 — Activar Firebase Authentication

1. En el menú izquierdo de Firebase, clic en **"Authentication"**
2. Clic en **"Comenzar"**
3. En la pestaña **"Sign-in method"**, haz clic en **"Correo electrónico/contraseña"**
4. Activa la primera opción → **Guardar**

---

## PASO 3 — Activar Firestore Database

1. En el menú izquierdo, clic en **"Firestore Database"**
2. Clic en **"Crear base de datos"**
3. Selecciona **"Comenzar en modo de producción"** → Siguiente
4. Selecciona la región: **`us-central1`** (o `southamerica-east1` para menor latencia) → Listo
5. Espera a que se cree la base de datos

### Configurar reglas de seguridad Firestore:
1. En Firestore, clic en la pestaña **"Reglas"**
2. Reemplaza todo el contenido con esto:

```
rules_version = '2';
service cloud.firestore {
  match /databases/{database}/documents {

    // Citas: cualquiera puede crear, solo autenticados pueden leer/editar
    match /citas/{id} {
      allow create: if true;
      allow read, update: if request.auth != null;
    }

    // Usuarios: solo el propio usuario o admin puede leer
    match /users/{uid} {
      allow read, write: if request.auth != null && request.auth.uid == uid;
      allow read, write: if request.auth != null &&
        get(/databases/$(database)/documents/users/$(request.auth.uid)).data.role == 'admin';
      allow create: if true;
    }

    // Disponibilidad: agente propietario o cualquiera puede leer
    match /availability/{id} {
      allow read: if true;
      allow write: if request.auth != null &&
        request.auth.uid == resource.data.agentId;
      allow create: if request.auth != null;
    }
  }
}
```

3. Clic en **"Publicar"**

---

## PASO 4 — Obtener las credenciales de Firebase

1. En Firebase Console, clic en el ícono de engranaje ⚙️ → **"Configuración del proyecto"**
2. Baja hasta **"Tus apps"** → clic en el ícono **`</>`** (Web)
3. Nombre de la app: `siri-web` → clic en **"Registrar app"**
4. Aparecerá un bloque de código. **Copia estos valores** (los necesitarás en el Paso 7):

```
apiKey: "AIza..."
authDomain: "siri-ministerio.firebaseapp.com"
projectId: "siri-ministerio"
storageBucket: "siri-ministerio.appspot.com"
messagingSenderId: "123456789"
appId: "1:123456789:web:abc123"
```

5. Clic en **"Continuar a la consola"**

---

## PASO 5 — Crear cuenta en GitHub y subir el código

### 5.1 Crear cuenta GitHub (si no tienes)
1. Ve a **https://github.com** → clic en **"Sign up"**
2. Ingresa tu correo, crea un usuario y contraseña
3. Verifica tu correo

### 5.2 Crear repositorio
1. En GitHub, clic en el botón verde **"New"** (o el `+` arriba a la derecha)
2. Nombre del repositorio: `siri-app`
3. Déjalo en **"Public"** (gratuito en Vercel)
4. Clic en **"Create repository"**

### 5.3 Instalar Git en tu computador
- **Windows:** Descarga desde https://git-scm.com/download/win
- **Mac:** Abre Terminal y ejecuta `git --version` (se instalará automáticamente)

### 5.4 Subir el código a GitHub
1. Descarga el archivo `siri-app.zip` que te entregó Claude
2. Descomprímelo en tu computador (carpeta `siri`)
3. Abre una Terminal (o CMD en Windows) y ejecuta estos comandos **uno por uno**:

```bash
cd ruta/a/tu/carpeta/siri

git init
git add .
git commit -m "SIRI v2.0 - primer deploy"
git branch -M main
git remote add origin https://github.com/TU_USUARIO/siri-app.git
git push -u origin main
```

> Reemplaza `TU_USUARIO` con tu nombre de usuario de GitHub.
> GitHub te pedirá usuario y contraseña la primera vez.

---

## PASO 6 — Desplegar en Vercel

1. Ve a **https://vercel.com** e inicia sesión con tu cuenta de GitHub
2. Clic en **"New Project"**
3. Busca tu repositorio `siri-app` → clic en **"Import"**
4. En **"Framework Preset"** selecciona **"Vite"**
5. **NO hagas clic en Deploy todavía** — primero configura las variables de entorno

---

## PASO 7 — Configurar variables de entorno en Vercel

1. En la misma pantalla de importación, baja hasta **"Environment Variables"**
2. Agrega cada variable con su valor (los copiaste en el Paso 4):

| Nombre | Valor |
|--------|-------|
| `VITE_FIREBASE_API_KEY` | tu apiKey |
| `VITE_FIREBASE_AUTH_DOMAIN` | tu authDomain |
| `VITE_FIREBASE_PROJECT_ID` | tu projectId |
| `VITE_FIREBASE_STORAGE_BUCKET` | tu storageBucket |
| `VITE_FIREBASE_MESSAGING_SENDER_ID` | tu messagingSenderId |
| `VITE_FIREBASE_APP_ID` | tu appId |

3. Una vez ingresadas todas, clic en **"Deploy"**
4. Espera 2-3 minutos. Vercel construirá y desplegará tu app.
5. Al terminar verás tu URL: algo como `https://siri-app-xxxx.vercel.app`

---

## PASO 8 — Agregar el dominio de Vercel a Firebase

1. Copia tu URL de Vercel (ej: `https://siri-app-xxxx.vercel.app`)
2. Ve a Firebase Console → **Authentication** → **Settings** → **"Dominios autorizados"**
3. Clic en **"Agregar dominio"**
4. Pega tu URL de Vercel → **Agregar**

---

## PASO 9 — Crear el usuario Administrador

Este es el único paso técnico que requiere usar Node.js.

### 9.1 Descargar la clave de servicio
1. En Firebase Console → ⚙️ → **"Configuración del proyecto"** → pestaña **"Cuentas de servicio"**
2. Clic en **"Generar nueva clave privada"** → **"Generar clave"**
3. Se descargará un archivo JSON. Renómbralo `serviceAccountKey.json`
4. Cópialo dentro de la carpeta `siri/scripts/`

### 9.2 Ejecutar el script
En la Terminal, dentro de la carpeta `siri`:

```bash
npm install
node scripts/setupAdmin.js
```

Si ves: `✅ Administrador configurado correctamente.` — ¡listo!

**Credenciales iniciales del administrador:**
- Usuario: `admin.siri`
- Contraseña: `Siri@2025#`

> ⚠️ IMPORTANTE: Una vez que ingreses al sistema, ve a **Admin → Config** y cambia la contraseña de inmediato.

> ⚠️ IMPORTANTE: Elimina el archivo `serviceAccountKey.json` de tu computador después de ejecutar el script. NUNCA lo subas a GitHub.

---

## PASO 10 — Verificar que todo funciona

1. Abre tu URL de Vercel en el navegador
2. Haz clic en **"Acceso Personal"** → selecciona **"Administrador"**
3. Ingresa: usuario `admin.siri` / contraseña `Siri@2025#`
4. Deberías ver el Panel del Administrador
5. Ve a **Config** y cambia la contraseña

---

## PASO 11 — Para futuros cambios de código

Cuando necesites actualizar el sistema, solo ejecuta:

```bash
git add .
git commit -m "descripción del cambio"
git push
```

Vercel detectará el cambio automáticamente y desplegará la nueva versión en 2-3 minutos. ¡Sin hacer nada más!

---

## Estructura de colecciones en Firestore

```
/users/{uid}
  - role: 'admin' | 'agent'
  - status: 'pending' | 'approved' | 'rejected' | 'inactive'
  - firstName1, firstName2, lastName1, lastName2
  - displayName, username, email, phone
  - firstLogin: true (hasta que configure contraseña)
  - securityQuestions: [{question, answer}]

/citas/{id}
  - ticketNum, invNum, nombre, telefono
  - reqType, fechaOficio
  - agentId, agentName, agentPhone
  - fecha, dateKey, slot, slotIndex
  - status: 'pending' | 'done' | 'cancelled'
  - createdAt, updatedAt

/availability/{id}
  - agentId
  - dateKey (formato: "2025-3-15")
  - blocked: true | false
  - slots: {0: true, 1: false, 2: true, 3: true}
  - updatedAt
```

---

## Resumen de credenciales importantes

| Elemento | Valor |
|----------|-------|
| Admin usuario | `admin.siri` |
| Admin contraseña inicial | `Siri@2025#` |
| URL del sistema | Tu URL de Vercel |
| Firebase Console | https://console.firebase.google.com |
| Vercel Dashboard | https://vercel.com/dashboard |

---

*SIRI v2.0 — Ministerio Público*
