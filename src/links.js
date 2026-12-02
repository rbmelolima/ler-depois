import {
  addDoc,
  collection,
  deleteDoc,
  doc,
  onSnapshot,
  serverTimestamp,
  updateDoc,
} from 'firebase/firestore'
import { db } from './firebase'

const linksCollection = (uid) => collection(db, 'users', uid, 'links')

export function subscribeToLinks(uid, onLinks, onError) {
  return onSnapshot(linksCollection(uid), (snapshot) => {
    const links = snapshot.docs.map((item) => ({ id: item.id, ...item.data() }))
    links.sort((a, b) => timestampValue(b.createdAt) - timestampValue(a.createdAt))
    onLinks(links)
  }, onError)
}

export function timestampValue(value) {
  if (value?.toMillis) return value.toMillis()
  if (value instanceof Date) return value.getTime()
  return 0
}

export async function saveLink(uid, data) {
  return addDoc(linksCollection(uid), {
    ...data,
    favorite: false,
    status: 'unread',
    createdAt: serverTimestamp(),
    updatedAt: serverTimestamp(),
  })
}

export async function updateLink(uid, id, patch) {
  return updateDoc(doc(db, 'users', uid, 'links', id), {
    ...patch,
    updatedAt: serverTimestamp(),
  })
}

export async function removeLink(uid, id) {
  return deleteDoc(doc(db, 'users', uid, 'links', id))
}

