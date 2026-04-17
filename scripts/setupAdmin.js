// ============================================================
// SCRIPT DE CONFIGURACIÓN INICIAL — Ejecutar UNA SOLA VEZ
// Crea el usuario administrador en Firebase Auth + Firestore
// ============================================================
// Uso: node scripts/setupAdmin.js
// Requiere: npm install firebase-admin dotenv
// ============================================================

import { initializeApp, cert } from 'firebase-admin/app'
import { getAuth } from 'firebase-admin/auth'
import { getFirestore } from 'firebase-admin/firestore'
import { readFileSync } from 'fs'

// Carga tu serviceAccountKey.json descargado de Firebase Console
const serviceAccount = JSON.parse(readFileSync('./scripts/serviceAccountKey.json', 'utf8'))

initializeApp({ credential: cert(serviceAccount) })

const adminAuth = getAuth()
const adminDb = getFirestore()

async function setup() {
  try {
    console.log('Creando usuario administrador...')
    const userRecord = await adminAuth.createUser({
      email: 'admin.siri@siri.admin',
      password: 'Siri@2025#',
      displayName: 'Administrador SIRI',
    })
    console.log('Usuario creado:', userRecord.uid)

    await adminDb.collection('users').doc(userRecord.uid).set({
      uid: userRecord.uid,
      role: 'admin',
      status: 'approved',
      displayName: 'Administrador SIRI',
      username: 'admin.siri',
      createdAt: new Date(),
    })
    console.log('✅ Administrador configurado correctamente.')
    console.log('Usuario: admin.siri')
    console.log('Contraseña: Siri@2025#')
    console.log('Cámbiala al primer ingreso en Configuración.')
    process.exit(0)
  } catch (err) {
    console.error('Error:', err.message)
    process.exit(1)
  }
}

setup()
