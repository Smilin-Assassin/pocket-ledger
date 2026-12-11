import { initializeApp } from 'firebase/app'
import { getAuth } from 'firebase/auth'
import * as F from 'firebase/firestore'
import { firebaseConfig } from './data/config.js'

export const app = initializeApp(firebaseConfig)
export const auth = getAuth(app)
let _db: F.Firestore
try {
  _db = F.initializeFirestore(app, { localCache: F.persistentLocalCache({ tabManager: F.persistentMultipleTabManager() }) })
} catch {
  _db = F.getFirestore(app)
}
export const db = _db
export { F }
