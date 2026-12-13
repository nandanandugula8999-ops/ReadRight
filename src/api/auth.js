/**
 * ReadRight authentication layer
 * =============================================================================
 * ⚠️  DEMO-ONLY MOCK AUTHENTICATION  ⚠️
 *
 * The mock provider below stores users in localStorage and hashes passwords with
 * SHA-256 + a random per-user salt so that no plain-text password is ever kept.
 * That is still NOT production security: a browser-side hash is not a substitute
 * for a server-side password hash, and localStorage is readable by any script on
 * this origin.
 *
 * BEFORE REAL CLINICAL USE this mock MUST be replaced by a real backend that:
 *   - hashes passwords with bcrypt or argon2 on the server,
 *   - serves the app over HTTPS only,
 *   - issues short-lived tokens in secure, httpOnly, SameSite cookies,
 *   - rate-limits login attempts server-side and verifies email ownership,
 *   - keeps an immutable server-side audit trail.
 *
 * Providers (selected with VITE_USE_MOCK_AUTH):
 *   - `true`  -> localStorage mock (default for this demo)
 *   - `false` -> Firebase Auth when VITE_FIREBASE_* is configured
 *   - `false` and no Firebase -> REST API at VITE_API_BASE_URL
 *       POST /auth/signup, POST /auth/login, POST /auth/logout, GET /auth/me,
 *       POST /auth/password-reset
 * =============================================================================
 */

import {
  browserLocalPersistence,
  browserSessionPersistence,
  createUserWithEmailAndPassword,
  onAuthStateChanged,
  sendPasswordResetEmail,
  setPersistence,
  signInWithEmailAndPassword,
  signOut,
  updateProfile,
} from 'firebase/auth'
import { doc, getDoc, serverTimestamp, setDoc } from 'firebase/firestore'
import { auth as firebaseAuth, db, firebaseConfigured } from '../firebase'

const env = import.meta.env

export const useMockAuth = String(env.VITE_USE_MOCK_AUTH ?? 'true').toLowerCase() === 'true'
export const authMode = useMockAuth
  ? 'mock'
  : firebaseConfigured
    ? 'firebase'
    : env.VITE_API_BASE_URL
      ? 'api'
      : 'unconfigured'

const API_BASE = String(env.VITE_API_BASE_URL || '').replace(/\/+$/, '')

const USERS_KEY = 'drs_auth_users_v1'
const SESSION_KEY = 'drs_auth_session_v1'
const ATTEMPTS_KEY = 'drs_auth_attempts_v1'
const SALT_BYTES = 16
const MAX_ATTEMPTS = 5
const LOCK_MS = 30_000

/** Error with a stable machine-readable code so the UI can show friendly copy. */
export class AuthError extends Error {
  constructor(message, code, meta = {}) {
    super(message)
    this.name = 'AuthError'
    this.code = code
    Object.assign(this, meta)
  }
}

/* -------------------------------------------------------------------------- */
/* storage helpers                                                            */
/* -------------------------------------------------------------------------- */

function readJson(storage, key, fallback) {
  try {
    const raw = storage.getItem(key)
    return raw ? JSON.parse(raw) : fallback
  } catch {
    return fallback
  }
}

function writeJson(storage, key, value) {
  try {
    storage.setItem(key, JSON.stringify(value))
  } catch {
    /* storage can be unavailable / full — callers handle the missing session */
  }
}

function readUsers() {
  const raw = readJson(localStorage, USERS_KEY, [])
  return Array.isArray(raw) ? raw : []
}

function writeUsers(users) {
  writeJson(localStorage, USERS_KEY, users)
}

function normEmail(email) {
  return String(email || '').trim().toLowerCase()
}

function isValidEmail(email) {
  return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)
}

/* -------------------------------------------------------------------------- */
/* hashing: Web Crypto SHA-256 with a per-user salt, plus a file:// fallback  */
/* -------------------------------------------------------------------------- */

function randomHex(byteLength = SALT_BYTES) {
  const bytes = new Uint8Array(byteLength)
  if (globalThis.crypto?.getRandomValues) {
    globalThis.crypto.getRandomValues(bytes)
  } else {
    for (let i = 0; i < bytes.length; i += 1) bytes[i] = Math.floor(Math.random() * 256)
  }
  return Array.from(bytes, (b) => b.toString(16).padStart(2, '0')).join('')
}

/** Fallback SHA-256 for contexts where crypto.subtle is unavailable (e.g. file://). */
function sha256Fallback(bytes) {
  const K = new Uint32Array([
    0x428a2f98, 0x71374491, 0xb5c0fbcf, 0xe9b5dba5, 0x3956c25b, 0x59f111f1, 0x923f82a4, 0xab1c5ed5,
    0xd807aa98, 0x12835b01, 0x243185be, 0x550c7dc3, 0x72be5d74, 0x80deb1fe, 0x9bdc06a7, 0xc19bf174,
    0xe49b69c1, 0xefbe4786, 0x0fc19dc6, 0x240ca1cc, 0x2de92c6f, 0x4a7484aa, 0x5cb0a9dc, 0x76f988da,
    0x983e5152, 0xa831c66d, 0xb00327c8, 0xbf597fc7, 0xc6e00bf3, 0xd5a79147, 0x06ca6351, 0x14292967,
    0x27b70a85, 0x2e1b2138, 0x4d2c6dfc, 0x53380d13, 0x650a7354, 0x766a0abb, 0x81c2c92e, 0x92722c85,
    0xa2bfe8a1, 0xa81a664b, 0xc24b8b70, 0xc76c51a3, 0xd192e819, 0xd6990624, 0xf40e3585, 0x106aa070,
    0x19a4c116, 0x1e376c08, 0x2748774c, 0x34b0bcb5, 0x391c0cb3, 0x4ed8aa4a, 0x5b9cca4f, 0x682e6ff3,
    0x748f82ee, 0x78a5636f, 0x84c87814, 0x8cc70208, 0x90befffa, 0xa4506ceb, 0xbef9a3f7, 0xc67178f2,
  ])
  const H = new Uint32Array([
    0x6a09e667, 0xbb67ae85, 0x3c6ef372, 0xa54ff53a, 0x510e527f, 0x9b05688c, 0x1f83d9ab, 0x5be0cd19,
  ])

  const length = bytes.length
  const totalLength = ((length + 9 + 63) >> 6) << 6
  const message = new Uint8Array(totalLength)
  message.set(bytes)
  message[length] = 0x80

  const view = new DataView(message.buffer)
  const bitLength = length * 8
  view.setUint32(totalLength - 8, Math.floor(bitLength / 0x100000000))
  view.setUint32(totalLength - 4, bitLength >>> 0)

  const w = new Uint32Array(64)
  const rotr = (x, n) => (x >>> n) | (x << (32 - n))

  for (let offset = 0; offset < totalLength; offset += 64) {
    for (let t = 0; t < 16; t += 1) w[t] = view.getUint32(offset + t * 4)
    for (let t = 16; t < 64; t += 1) {
      const s0 = rotr(w[t - 15], 7) ^ rotr(w[t - 15], 18) ^ (w[t - 15] >>> 3)
      const s1 = rotr(w[t - 2], 17) ^ rotr(w[t - 2], 19) ^ (w[t - 2] >>> 10)
      w[t] = (w[t - 16] + s0 + w[t - 7] + s1) >>> 0
    }

    let a = H[0]
    let b = H[1]
    let c = H[2]
    let d = H[3]
    let e = H[4]
    let f = H[5]
    let g = H[6]
    let h = H[7]

    for (let t = 0; t < 64; t += 1) {
      const S1 = rotr(e, 6) ^ rotr(e, 11) ^ rotr(e, 25)
      const ch = (e & f) ^ (~e & g)
      const temp1 = (h + S1 + ch + K[t] + w[t]) >>> 0
      const S0 = rotr(a, 2) ^ rotr(a, 13) ^ rotr(a, 22)
      const maj = (a & b) ^ (a & c) ^ (b & c)
      const temp2 = (S0 + maj) >>> 0
      h = g
      g = f
      f = e
      e = (d + temp1) >>> 0
      d = c
      c = b
      b = a
      a = (temp1 + temp2) >>> 0
    }

    H[0] = (H[0] + a) >>> 0
    H[1] = (H[1] + b) >>> 0
    H[2] = (H[2] + c) >>> 0
    H[3] = (H[3] + d) >>> 0
    H[4] = (H[4] + e) >>> 0
    H[5] = (H[5] + f) >>> 0
    H[6] = (H[6] + g) >>> 0
    H[7] = (H[7] + h) >>> 0
  }

  return Array.from(H, (x) => x.toString(16).padStart(8, '0')).join('')
}

async function sha256Hex(text) {
  const bytes = new TextEncoder().encode(text)
  if (globalThis.crypto?.subtle) {
    const digest = await globalThis.crypto.subtle.digest('SHA-256', bytes)
    return Array.from(new Uint8Array(digest), (b) => b.toString(16).padStart(2, '0')).join('')
  }
  return sha256Fallback(bytes)
}

function hashPassword(password, salt) {
  return sha256Hex(`${salt}:${password}`)
}

/* -------------------------------------------------------------------------- */
/* demo account                                                               */
/* -------------------------------------------------------------------------- */

export const DEMO_ACCOUNT = {
  email: 'demo@clinic.com',
  password: 'Demo@1234',
  fullName: 'Dr. Maya Rao',
  clinic: 'ReadRight Demo Clinic',
  profession: 'Psychologist',
}

let demoReady = null

function ensureDemoUser() {
  if (demoReady) return demoReady
  demoReady = (async () => {
    const users = readUsers()
    if (users.some((u) => u.email === DEMO_ACCOUNT.email)) return
    const salt = randomHex()
    const passwordHash = await hashPassword(DEMO_ACCOUNT.password, salt)
    users.push({
      uid: 'demo-clinician',
      fullName: DEMO_ACCOUNT.fullName,
      email: DEMO_ACCOUNT.email,
      clinic: DEMO_ACCOUNT.clinic,
      profession: DEMO_ACCOUNT.profession,
      salt,
      passwordHash,
      createdAt: new Date().toISOString(),
      demo: true,
    })
    writeUsers(users)
  })().catch((error) => {
    demoReady = null
    throw error
  })
  return demoReady
}

/* -------------------------------------------------------------------------- */
/* session helpers                                                            */
/* -------------------------------------------------------------------------- */

function toPublicUser(user) {
  return {
    uid: user.uid,
    email: user.email,
    displayName: user.fullName || user.displayName || '',
    clinic: user.clinic || '',
    profession: user.profession || '',
    provider: 'mock',
    createdAt: user.createdAt,
  }
}

function saveSession(user, remember) {
  const session = {
    uid: user.uid,
    remembered: Boolean(remember),
    createdAt: new Date().toISOString(),
  }
  clearSession()
  writeJson(remember ? localStorage : sessionStorage, SESSION_KEY, session)
}

function readSession() {
  return readJson(localStorage, SESSION_KEY, null) || readJson(sessionStorage, SESSION_KEY, null)
}

function clearSession() {
  try {
    localStorage.removeItem(SESSION_KEY)
    sessionStorage.removeItem(SESSION_KEY)
  } catch {
    /* ignore */
  }
}

/* -------------------------------------------------------------------------- */
/* login attempt lockout (per email, persisted)                               */
/* -------------------------------------------------------------------------- */

function readAttempts() {
  const raw = readJson(localStorage, ATTEMPTS_KEY, {})
  return raw && typeof raw === 'object' ? raw : {}
}

function recordFailure(email) {
  const key = normEmail(email)
  const attempts = readAttempts()
  const current = attempts[key] || { count: 0, lockedUntil: 0 }
  const count = current.count + 1
  if (count >= MAX_ATTEMPTS) {
    attempts[key] = { count: 0, lockedUntil: Date.now() + LOCK_MS }
    writeJson(localStorage, ATTEMPTS_KEY, attempts)
    return { locked: true, retryAfterMs: LOCK_MS }
  }
  attempts[key] = { count, lockedUntil: 0 }
  writeJson(localStorage, ATTEMPTS_KEY, attempts)
  return { locked: false, remaining: MAX_ATTEMPTS - count }
}

function clearFailures(email) {
  const attempts = readAttempts()
  delete attempts[normEmail(email)]
  writeJson(localStorage, ATTEMPTS_KEY, attempts)
}

export function getLockRemaining(email) {
  if (authMode !== 'mock') return 0
  const key = normEmail(email)
  const attempts = readAttempts()
  const entry = attempts[key]
  if (!entry?.lockedUntil) return 0
  const remaining = entry.lockedUntil - Date.now()
  if (remaining <= 0) {
    delete attempts[key]
    writeJson(localStorage, ATTEMPTS_KEY, attempts)
    return 0
  }
  return remaining
}

/**
 * Longest active lock across all emails. Lets the sign-in form show a
 * countdown immediately after a reload, before an email is typed again.
 */
export function getActiveLockRemaining() {
  if (authMode !== 'mock') return 0
  const attempts = readAttempts()
  let longest = 0
  let changed = false
  const now = Date.now()
  for (const [key, entry] of Object.entries(attempts)) {
    if (!entry?.lockedUntil) continue
    const remaining = entry.lockedUntil - now
    if (remaining > 0) longest = Math.max(longest, remaining)
    else {
      delete attempts[key]
      changed = true
    }
  }
  if (changed) writeJson(localStorage, ATTEMPTS_KEY, attempts)
  return longest
}

/* -------------------------------------------------------------------------- */
/* validation                                                                 */
/* -------------------------------------------------------------------------- */

function assertSignupInput(data) {
  if (!data?.fullName?.trim()) {
    throw new AuthError('Please enter your full name.', 'INVALID_INPUT', { field: 'fullName' })
  }
  if (!isValidEmail(normEmail(data.email))) {
    throw new AuthError('Please enter a valid email address.', 'INVALID_INPUT', { field: 'email' })
  }
  if (!data?.clinic?.trim()) {
    throw new AuthError('Please enter your clinic or organisation name.', 'INVALID_INPUT', { field: 'clinic' })
  }
  if (!data?.profession?.trim()) {
    throw new AuthError('Please choose your profession.', 'INVALID_INPUT', { field: 'profession' })
  }
  const password = String(data.password || '')
  if (password.length < 8 || !/[A-Za-z]/.test(password) || !/\d/.test(password)) {
    throw new AuthError('Password must be at least 8 characters and include letters and numbers.', 'WEAK_PASSWORD', {
      field: 'password',
    })
  }
}

/* -------------------------------------------------------------------------- */
/* Firebase helpers                                                           */
/* -------------------------------------------------------------------------- */

async function mapFirebaseUser(fbUser) {
  const base = {
    uid: fbUser.uid,
    email: fbUser.email || '',
    displayName: fbUser.displayName || '',
    clinic: '',
    profession: '',
    provider: 'firebase',
    createdAt: fbUser.metadata?.creationTime || '',
  }
  if (!db) return base
  try {
    const snap = await getDoc(doc(db, 'users', fbUser.uid))
    if (snap.exists()) {
      const profile = snap.data()
      return {
        ...base,
        displayName: profile.name || profile.fullName || base.displayName,
        clinic: profile.clinic || '',
        profession: profile.profession || '',
      }
    }
  } catch {
    /* offline / rules not published: auth still works, profile details just fall back */
  }
  return base
}

/* -------------------------------------------------------------------------- */
/* REST provider stubs                                                        */
/* -------------------------------------------------------------------------- */

async function apiRequest(path, options = {}) {
  if (!API_BASE) {
    throw new AuthError('Authentication service is not configured.', 'NOT_CONFIGURED')
  }
  let response
  try {
    response = await fetch(`${API_BASE}${path}`, {
      credentials: 'include',
      headers: { 'Content-Type': 'application/json' },
      ...options,
    })
  } catch {
    throw new AuthError('We could not reach the authentication service. Please try again.', 'NETWORK')
  }
  const body = await response.json().catch(() => ({}))
  if (!response.ok) {
    const retryAfter = Number(response.headers.get('Retry-After') || 0) * 1000
    if (response.status === 401) throw new AuthError('Email or password is incorrect.', 'INVALID_CREDENTIALS')
    if (response.status === 409) throw new AuthError('An account already exists with this email.', 'EMAIL_IN_USE')
    if (response.status === 429) {
      throw new AuthError('Too many attempts. Please wait and try again.', 'LOCKED', {
        retryAfterMs: retryAfter || LOCK_MS,
      })
    }
    throw new AuthError(body?.message || 'Something went wrong. Please try again.', 'UNKNOWN')
  }
  return body
}

/* -------------------------------------------------------------------------- */
/* public API                                                                 */
/* -------------------------------------------------------------------------- */

export async function signup(data) {
  assertSignupInput(data)

  if (authMode === 'mock') {
    await ensureDemoUser()
    const users = readUsers()
    const email = normEmail(data.email)
    if (users.some((u) => u.email === email)) {
      throw new AuthError('An account already exists with this email. Try signing in.', 'EMAIL_IN_USE', {
        field: 'email',
      })
    }

    const salt = randomHex()
    const user = {
      uid: `usr_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 9)}`,
      fullName: data.fullName.trim(),
      email,
      clinic: data.clinic.trim(),
      profession: data.profession.trim(),
      salt,
      passwordHash: await hashPassword(data.password, salt),
      createdAt: new Date().toISOString(),
    }
    users.push(user)
    writeUsers(users)
    const publicUser = toPublicUser(user)
    saveSession(publicUser, true)
    return publicUser
  }

  if (authMode === 'firebase') {
    if (!firebaseAuth) throw new AuthError('Firebase is not configured.', 'NOT_CONFIGURED')
    let credential
    try {
      credential = await createUserWithEmailAndPassword(firebaseAuth, normEmail(data.email), data.password)
    } catch (error) {
      throw toFirebaseAuthError(error)
    }
    const displayName = data.fullName.trim()
    try {
      if (displayName) await updateProfile(credential.user, { displayName })
    } catch {
      /* non-fatal */
    }
    const profile = {
      name: displayName,
      fullName: displayName,
      email: normEmail(data.email),
      clinic: data.clinic.trim(),
      profession: data.profession.trim(),
      updatedAt: serverTimestamp(),
      createdAt: serverTimestamp(),
    }
    try {
      if (db) await setDoc(doc(db, 'users', credential.user.uid), profile, { merge: true })
    } catch {
      /* Firestore rules may not be published yet — do not block sign-in */
    }
    return {
      uid: credential.user.uid,
      email: credential.user.email || normEmail(data.email),
      displayName,
      clinic: data.clinic.trim(),
      profession: data.profession.trim(),
      provider: 'firebase',
      createdAt: credential.user.metadata?.creationTime || new Date().toISOString(),
    }
  }

  if (authMode === 'api') {
    const body = await apiRequest('/auth/signup', {
      method: 'POST',
      body: JSON.stringify({
        fullName: data.fullName.trim(),
        email: normEmail(data.email),
        clinic: data.clinic.trim(),
        profession: data.profession.trim(),
        password: data.password,
      }),
    })
    return normalizeApiUser(body.user || body)
  }

  throw new AuthError('Authentication is not configured. Add Firebase keys or set VITE_API_BASE_URL.', 'NOT_CONFIGURED')
}

export async function login(email, password, remember = true) {
  const normalized = normEmail(email)

  if (authMode === 'mock') {
    await ensureDemoUser()

    const lockedFor = getLockRemaining(normalized)
    if (lockedFor > 0) {
      throw new AuthError('Too many failed attempts. Please wait before trying again.', 'LOCKED', {
        retryAfterMs: lockedFor,
      })
    }

    const users = readUsers()
    const user = users.find((u) => u.email === normalized)
    // Always run a hash so unknown emails are not trivially faster than known ones.
    const salt = user?.salt || 'readright-timing-salt'
    const candidate = await hashPassword(String(password || ''), salt)

    if (!user || candidate !== user.passwordHash) {
      const failure = recordFailure(normalized)
      if (failure.locked) {
        throw new AuthError('Too many failed attempts. Please wait 30 seconds before trying again.', 'LOCKED', {
          retryAfterMs: failure.retryAfterMs,
        })
      }
      throw new AuthError('Email or password is incorrect.', 'INVALID_CREDENTIALS', {
        attemptsLeft: failure.remaining,
      })
    }

    clearFailures(normalized)
    const publicUser = toPublicUser(user)
    saveSession(publicUser, remember)
    return publicUser
  }

  if (authMode === 'firebase') {
    if (!firebaseAuth) throw new AuthError('Firebase is not configured.', 'NOT_CONFIGURED')
    try {
      await setPersistence(firebaseAuth, remember ? browserLocalPersistence : browserSessionPersistence)
      const credential = await signInWithEmailAndPassword(firebaseAuth, normalized, password)
      return await mapFirebaseUser(credential.user)
    } catch (error) {
      throw toFirebaseAuthError(error)
    }
  }

  if (authMode === 'api') {
    const body = await apiRequest('/auth/login', {
      method: 'POST',
      body: JSON.stringify({ email: normalized, password, remember: Boolean(remember) }),
    })
    return normalizeApiUser(body.user || body)
  }

  throw new AuthError('Authentication is not configured. Add Firebase keys or set VITE_API_BASE_URL.', 'NOT_CONFIGURED')
}

export async function logout() {
  if (authMode === 'mock') {
    clearSession()
    return
  }
  if (authMode === 'firebase') {
    if (firebaseAuth) await signOut(firebaseAuth)
    return
  }
  if (authMode === 'api') {
    try {
      await apiRequest('/auth/logout', { method: 'POST' })
    } catch {
      /* logging out locally should still succeed */
    }
  }
}

export async function getCurrentUser() {
  if (authMode === 'mock') {
    await ensureDemoUser()
    const session = readSession()
    if (!session?.uid) return null
    const user = readUsers().find((u) => u.uid === session.uid)
    if (!user) {
      clearSession()
      return null
    }
    return toPublicUser(user)
  }

  if (authMode === 'firebase') {
    if (!firebaseAuth) return null
    const fbUser = firebaseAuth.currentUser
    return fbUser ? mapFirebaseUser(fbUser) : null
  }

  if (authMode === 'api') {
    try {
      const body = await apiRequest('/auth/me', { method: 'GET' })
      const user = body?.user || body
      return user?.email ? normalizeApiUser(user) : null
    } catch {
      return null
    }
  }

  return null
}

export async function requestPasswordReset(email) {
  const normalized = normEmail(email)
  if (!isValidEmail(normalized)) {
    throw new AuthError('Please enter a valid email address.', 'INVALID_INPUT', { field: 'email' })
  }

  if (authMode === 'mock') {
    // Do not reveal whether the address exists — always resolve.
    await new Promise((resolve) => window.setTimeout(resolve, 350))
    return
  }

  if (authMode === 'firebase') {
    if (!firebaseAuth) throw new AuthError('Firebase is not configured.', 'NOT_CONFIGURED')
    try {
      await sendPasswordResetEmail(firebaseAuth, normalized)
    } catch (error) {
      // Avoid email enumeration: a missing account still shows "link sent".
      if (error?.code === 'auth/user-not-found') return
      throw toFirebaseAuthError(error)
    }
    return
  }

  if (authMode === 'api') {
    await apiRequest('/auth/password-reset', {
      method: 'POST',
      body: JSON.stringify({ email: normalized }),
    })
    return
  }

  throw new AuthError('Authentication is not configured.', 'NOT_CONFIGURED')
}

/**
 * Subscribe to auth-state changes.
 * Returns an unsubscribe function.
 */
export function onAuthChange(callback) {
  if (authMode === 'mock') {
    let cancelled = false
    const emit = () => {
      void getCurrentUser().then((user) => {
        if (!cancelled) callback(user)
      })
    }
    emit()
    const onStorage = (event) => {
      if (!event.key || event.key.startsWith('drs_auth_')) emit()
    }
    window.addEventListener('storage', onStorage)
    return () => {
      cancelled = true
      window.removeEventListener('storage', onStorage)
    }
  }

  if (authMode === 'firebase') {
    if (!firebaseAuth) {
      callback(null)
      return () => {}
    }
    return onAuthStateChanged(firebaseAuth, (fbUser) => {
      if (!fbUser) {
        callback(null)
        return
      }
      void mapFirebaseUser(fbUser).then(callback)
    })
  }

  // REST provider: check the cookie-backed session once on load.
  let cancelled = false
  void getCurrentUser().then((user) => {
    if (!cancelled) callback(user)
  })
  return () => {
    cancelled = true
  }
}

/* -------------------------------------------------------------------------- */
/* internal mapping                                                           */
/* -------------------------------------------------------------------------- */

function normalizeApiUser(user) {
  return {
    uid: String(user.uid || user.id || user.email || ''),
    email: normEmail(user.email),
    displayName: user.displayName || user.fullName || user.name || '',
    clinic: user.clinic || '',
    profession: user.profession || '',
    provider: 'api',
    createdAt: user.createdAt || '',
  }
}

function toFirebaseAuthError(error) {
  const code = error?.code || ''
  if (code.includes('invalid-credential') || code.includes('wrong-password') || code.includes('user-not-found')) {
    return new AuthError('Email or password is incorrect.', 'INVALID_CREDENTIALS')
  }
  if (code.includes('email-already-in-use')) {
    return new AuthError('An account already exists with this email. Try signing in.', 'EMAIL_IN_USE', {
      field: 'email',
    })
  }
  if (code.includes('weak-password')) {
    return new AuthError('Password must be at least 8 characters and include letters and numbers.', 'WEAK_PASSWORD', {
      field: 'password',
    })
  }
  if (code.includes('invalid-email')) {
    return new AuthError('Please enter a valid email address.', 'INVALID_INPUT', { field: 'email' })
  }
  if (code.includes('too-many-requests')) {
    return new AuthError('Too many attempts. Please wait a moment and try again.', 'LOCKED', {
      retryAfterMs: LOCK_MS,
    })
  }
  if (code.includes('network-request-failed')) {
    return new AuthError('We could not reach the sign-in service. Check your connection and try again.', 'NETWORK')
  }
  return new AuthError(error?.message || 'Something went wrong. Please try again.', 'UNKNOWN')
}
