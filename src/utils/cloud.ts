import { collection, deleteDoc, doc, getDocs, orderBy, query, setDoc } from 'firebase/firestore'
import { db } from '../firebase'
import type { ScreeningRecord } from '../types'

function toCloudRecord(record: ScreeningRecord): ScreeningRecord {
  // Omit large base64 images to stay under Firestore document size limits.
  return {
    ...record,
    letters: record.letters.map((r) => {
      const { imageDataUrl, ...rest } = r
      return { ...rest, imageDataUrl: '' }
    }),
  }
}

export async function fetchCloudHistory(uid: string): Promise<ScreeningRecord[]> {
  if (!db) return []
  const q = query(collection(db, 'users', uid, 'screenings'), orderBy('date', 'desc'))
  const snap = await getDocs(q)
  return snap.docs.map((d) => d.data() as ScreeningRecord)
}

export async function saveCloudRecord(uid: string, record: ScreeningRecord): Promise<void> {
  if (!db) return
  await setDoc(doc(db, 'users', uid, 'screenings', record.id), toCloudRecord(record))
}

export async function deleteCloudRecord(uid: string, id: string): Promise<void> {
  if (!db) return
  await deleteDoc(doc(db, 'users', uid, 'screenings', id))
}
