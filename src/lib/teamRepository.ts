import {
  arrayRemove,
  arrayUnion,
  collection,
  doc,
  getDoc,
  getDocs,
  onSnapshot,
  orderBy,
  query,
  serverTimestamp,
  setDoc,
  updateDoc,
  where,
  writeBatch,
  type DocumentReference,
  type Unsubscribe,
} from 'firebase/firestore'
import type { User } from 'firebase/auth'
import { firestore } from './firebase'
import type { CommandPriority, MemberRole, MessageVisibility, ResponseStatus, TaskResponse, Team, TeamMember, TeamMessage, UserProfile } from '../types/models'

function db() {
  if (!firestore) throw new Error('Firebase belum dikonfigurasi. Lengkapi environment VITE_FIREBASE_* terlebih dahulu.')
  return firestore
}

function displayName(user: User) {
  return (user.displayName?.trim() || user.email?.split('@')[0] || 'Karyawan').slice(0, 80)
}
function photoUrl(user: User) { return user.photoURL?.trim().slice(0, 500) || undefined }
function profileFields(user: User) {
  return { userId: user.uid, displayName: displayName(user), ...(user.email ? { email: user.email.slice(0, 120) } : {}), ...(photoUrl(user) ? { photoUrl: photoUrl(user) } : {}) }
}
function asTeam(id: string, data: Record<string, unknown>): Team { return { id, ...(data as Omit<Team, 'id'>) } }
function asMember(id: string, data: Record<string, unknown>): TeamMember { return { id, ...(data as Omit<TeamMember, 'id'>) } }
function asMessage(id: string, data: Record<string, unknown>): TeamMessage { return { id, ...(data as Omit<TeamMessage, 'id'>) } }
function asResponse(id: string, data: Record<string, unknown>): TaskResponse { return { id, ...(data as Omit<TaskResponse, 'id'>) } }

export async function ensureUserProfile(user: User) {
  const firestore = db()
  const ref = doc(firestore, 'users', user.uid)
  const snap = await getDoc(ref)
  if (snap.exists()) {
    await setDoc(ref, { ...profileFields(user), updatedAt: serverTimestamp() }, { merge: true })
  } else {
    await setDoc(ref, { ...profileFields(user), createdAt: serverTimestamp(), updatedAt: serverTimestamp() })
  }
}

export function observeUserProfile(uid: string, next: (profile: UserProfile | null) => void, error: (e: Error) => void): Unsubscribe {
  return onSnapshot(doc(db(), 'users', uid), snap => next(snap.exists() ? snap.data() as UserProfile : null), error)
}
export function observeUserTeams(uid: string, next: (teams: Team[]) => void, error: (e: Error) => void): Unsubscribe {
  return onSnapshot(query(collection(db(), 'teams'), where('memberUids', 'array-contains', uid)), snap => {
    const teams = snap.docs.map(item => asTeam(item.id, item.data()))
    teams.sort((a, b) => (b.createdAt?.toMillis() ?? 0) - (a.createdAt?.toMillis() ?? 0))
    next(teams)
  }, error)
}
export function observeTeamMembers(teamId: string, next: (members: TeamMember[]) => void, error: (e: Error) => void): Unsubscribe {
  return onSnapshot(collection(db(), 'teams', teamId, 'members'), snap => {
    const members = snap.docs.map(item => asMember(item.id, item.data()))
    members.sort((a, b) => Number(b.role === 'BOSS') - Number(a.role === 'BOSS') || a.displayName.localeCompare(b.displayName))
    next(members)
  }, error)
}
// Model visibilitas percakapan:
// - Pesan/perintah pemilik (visibility 'all', termasuk COMMAND lama) terlihat semua anggota.
// - Balasan anggota (visibility 'owner', termasuk data lama tanpa field visibility)
//   hanya terlihat pemilik dan penulisnya. Anggota lain tidak pernah menerimanya,
//   baik lewat query ini maupun firestore.rules.
// Pemilik membaca seluruh koleksi; anggota biasa menjalankan query terpisah yang
// masing-masing sesuai aturan rules, lalu hasilnya digabung dan diurutkan di klien.
export function observeMessages(teamId: string, viewerUid: string, isOwner: boolean, next: (messages: TeamMessage[]) => void, error: (e: Error) => void): Unsubscribe {
  const messagesRef = collection(db(), 'teams', teamId, 'messages')
  if (isOwner) {
    return onSnapshot(query(messagesRef, orderBy('createdAt', 'asc')), snap => next(snap.docs.map(item => asMessage(item.id, item.data()))), error)
  }
  const buckets = new Map<string, TeamMessage[]>()
  const emit = () => {
    const merged = new Map<string, TeamMessage>()
    for (const list of buckets.values()) for (const message of list) merged.set(message.id, message)
    next([...merged.values()].sort((a, b) => (a.createdAt?.toMillis() ?? 0) - (b.createdAt?.toMillis() ?? 0)))
  }
  const stops = [
    // Pesan/perintah pemilik untuk semua anggota.
    onSnapshot(query(messagesRef, where('visibility', '==', 'all')), snap => { buckets.set('all', snap.docs.map(item => asMessage(item.id, item.data()))); emit() }, error),
    // Perintah lama sebelum field visibility ada (COMMAND selalu broadcast pemilik).
    onSnapshot(query(messagesRef, where('type', '==', 'COMMAND')), snap => { buckets.set('commands', snap.docs.map(item => asMessage(item.id, item.data()))); emit() }, error),
    // Balasan anggota ini sendiri saja.
    onSnapshot(query(messagesRef, where('senderId', '==', viewerUid)), snap => { buckets.set('own', snap.docs.map(item => asMessage(item.id, item.data()))); emit() }, error),
  ]
  return () => stops.forEach(stop => stop())
}
export function observeTaskResponses(teamId: string, viewerUid: string, isOwner: boolean, next: (responses: TaskResponse[]) => void, error: (e: Error) => void): Unsubscribe {
  const responsesRef = collection(db(), 'teams', teamId, 'taskResponses')
  // Status siap/selesai: pemilik melihat semua, anggota hanya statusnya sendiri.
  const responsesQuery = isOwner ? responsesRef : query(responsesRef, where('userId', '==', viewerUid))
  return onSnapshot(responsesQuery, snap => next(snap.docs.map(item => asResponse(item.id, item.data()))), error)
}

// Tulis pesan dengan field visibility. Bila firestore.rules versi baru belum
// dipublikasikan, rules lama menolak field baru; dalam hal itu ulangi tanpa
// field visibility agar pengiriman tidak rusak (data tanpa visibility tetap
// diperlakukan privat pemilik+penulis oleh rules baru).
async function setMessageWithVisibility(ref: DocumentReference, payload: Record<string, unknown>, visibility: MessageVisibility) {
  try {
    await setDoc(ref, { ...payload, visibility })
  } catch {
    await setDoc(ref, payload)
  }
}

function makeJoinCode() {
  const chars = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789'
  const random = crypto.getRandomValues(new Uint8Array(12))
  return `TK${Array.from(random, byte => chars[byte & 31]).join('')}`
}

export async function createTeam(user: User, teamName: string, targetEmployees: number) {
  const name = teamName.trim().slice(0, 60)
  if (name.length < 2) throw new Error('Nama tim minimal 2 karakter.')
  const dbx = db()
  const batch = writeBatch(dbx)
  const teamRef = doc(collection(dbx, 'teams'))
  const joinCode = makeJoinCode()
  const now = serverTimestamp()
  const ownerName = displayName(user)
  batch.set(teamRef, { name, joinCode, ownerId: user.uid, ownerName, targetEmployees: Math.max(1, Math.min(100, Math.floor(targetEmployees || 10))), memberUids: [user.uid], createdAt: now, updatedAt: now })
  batch.set(doc(dbx, 'teams', teamRef.id, 'members', user.uid), { userId: user.uid, displayName: ownerName, ...(photoUrl(user) ? { photoUrl: photoUrl(user) } : {}), role: 'BOSS', createdAt: now, updatedAt: now })
  batch.set(doc(dbx, 'teamInvites', joinCode), { teamId: teamRef.id, teamName: name, ownerId: user.uid, createdAt: now })
  batch.update(doc(dbx, 'users', user.uid), { activeTeamId: teamRef.id, updatedAt: now })
  await batch.commit()
  return teamRef.id
}

export async function joinTeamByCode(user: User, rawCode: string) {
  const code = rawCode.trim().toUpperCase()
  if (!/^[A-Z0-9]{4,16}$/.test(code)) throw new Error('Kode tim harus 4–16 huruf/angka.')
  if (code === 'UTAMA') throw new Error('Kode undangan lama UTAMA tidak digunakan lagi. Minta kode unik terbaru dari pemilik ruang.')
  const dbx = db()
  const inviteSnap = await getDoc(doc(dbx, 'teamInvites', code))
  if (!inviteSnap.exists()) throw new Error(`Kode tim “${code}” tidak ditemukan.`)
  const invite = inviteSnap.data()
  const teamId = String(invite.teamId || '')
  if (!teamId) throw new Error('Data undangan tim tidak valid.')
  const teamRef = doc(dbx, 'teams', teamId)
  // Dokumen tim hanya boleh dibaca pemilik/anggota (firestore.rules), jadi jangan
  // getDoc tim sebelum bergabung — itu yang menyebabkan "Missing or insufficient
  // permissions" untuk anggota baru. Cek keanggotaan lewat dokumen anggota sendiri:
  // dokumen itu hanya terbaca bila akun ini memang sudah jadi anggota tim.
  try {
    const memberSnap = await getDoc(doc(dbx, 'teams', teamId, 'members', user.uid))
    if (memberSnap.exists()) {
      await updateDoc(doc(dbx, 'users', user.uid), { activeTeamId: teamId, updatedAt: serverTimestamp() })
      return teamId
    }
  } catch {
    // Belum anggota (permission-denied) — lanjutkan proses bergabung di bawah.
  }
  const batch = writeBatch(dbx)
  const now = serverTimestamp()
  batch.update(teamRef, { memberUids: arrayUnion(user.uid), updatedAt: now })
  batch.set(doc(dbx, 'teams', teamId, 'members', user.uid), { userId: user.uid, displayName: displayName(user), ...(photoUrl(user) ? { photoUrl: photoUrl(user) } : {}), role: 'EMPLOYEE', createdAt: now, updatedAt: now })
  batch.update(doc(dbx, 'users', user.uid), { activeTeamId: teamId, updatedAt: now })
  try {
    await batch.commit()
  } catch {
    throw new Error('Gagal bergabung. Kode undangan mungkin sudah tidak berlaku atau tim sudah mencapai batas 50 anggota.')
  }
  return teamId
}

export async function setActiveTeam(user: User, teamId: string) {
  await updateDoc(doc(db(), 'users', user.uid), { activeTeamId: teamId, updatedAt: serverTimestamp() })
}

export async function updateTeam(teamId: string, name: string, targetEmployees: number) {
  const cleanName = name.trim().slice(0, 60)
  if (cleanName.length < 2) throw new Error('Nama tim minimal 2 karakter.')
  await updateDoc(doc(db(), 'teams', teamId), { name: cleanName, targetEmployees: Math.max(1, Math.min(100, Math.floor(targetEmployees || 1))), updatedAt: serverTimestamp() })
}

export async function setMemberRole(teamId: string, memberId: string, role: MemberRole) {
  await updateDoc(doc(db(), 'teams', teamId, 'members', memberId), { role, updatedAt: serverTimestamp() })
}

export async function sendChatMessage(user: User, role: MemberRole, teamId: string, text: string, reply?: TeamMessage, isOwner = false) {
  const clean = text.trim().slice(0, 1500)
  if (!clean) throw new Error('Pesan tidak boleh kosong.')
  const ref = doc(collection(db(), 'teams', teamId, 'messages'))
  // Pesan pemilik terkirim ke semua anggota; balasan anggota hanya ke pemilik.
  await setMessageWithVisibility(ref, { senderId: user.uid, senderName: displayName(user), ...(photoUrl(user) ? { senderPhotoUrl: photoUrl(user) } : {}), senderRole: role, type: 'CHAT', text: clean, ...(reply ? { replyToId: reply.id, replyToSenderName: reply.senderName.slice(0, 80), replyToText: reply.text.slice(0, 300) } : {}), createdAt: serverTimestamp(), updatedAt: serverTimestamp() }, isOwner ? 'all' : 'owner')
}

export async function sendCommand(user: User, teamId: string, text: string, priority: CommandPriority) {
  const clean = text.trim().slice(0, 1500)
  if (!clean) throw new Error('Perintah tugas tidak boleh kosong.')
  await setMessageWithVisibility(doc(collection(db(), 'teams', teamId, 'messages')), { senderId: user.uid, senderName: displayName(user), ...(photoUrl(user) ? { senderPhotoUrl: photoUrl(user) } : {}), senderRole: 'BOSS', type: 'COMMAND', text: clean, priority, createdAt: serverTimestamp(), updatedAt: serverTimestamp() }, 'all')
}

async function writeStatusUpdate(user: User, teamId: string, command: TeamMessage, role: MemberRole, status: ResponseStatus, text: string, isOwner = false) {
  const dbx = db()
  const responseRef = doc(dbx, 'teams', teamId, 'taskResponses', `${command.id}_${user.uid}`)
  const existing = await getDoc(responseRef)
  const now = serverTimestamp()
  const payload = { commandId: command.id, userId: user.uid, displayName: displayName(user), ...(photoUrl(user) ? { photoUrl: photoUrl(user) } : {}), status, ...(status === 'READY' ? { readyAt: now } : { completedAt: now, reportNote: text.trim().slice(0, 1000) }), ...(!existing.exists() ? { createdAt: now } : {}), updatedAt: now }
  const statusMessage = { senderId: user.uid, senderName: displayName(user), ...(photoUrl(user) ? { senderPhotoUrl: photoUrl(user) } : {}), senderRole: role, type: 'STATUS_UPDATE', text: status === 'READY' ? 'Siap mengerjakan tugas!' : text.trim().slice(0, 1000), commandId: command.id, responseAction: status, replyToId: command.id, replyToSenderName: command.senderName.slice(0, 80), replyToText: command.text.slice(0, 300), createdAt: now, updatedAt: now }
  const commitBatch = async (withVisibility: boolean) => {
    const batch = writeBatch(dbx)
    batch.set(responseRef, payload, { merge: true })
    batch.set(doc(collection(dbx, 'teams', teamId, 'messages')), withVisibility ? { ...statusMessage, visibility: isOwner ? 'all' : 'owner' } : statusMessage)
    await batch.commit()
  }
  try {
    await commitBatch(true)
  } catch {
    // Rules lama belum mengenal field visibility; ulangi tanpa field itu.
    await commitBatch(false)
  }
}

export async function respondReady(user: User, teamId: string, command: TeamMessage, role: MemberRole, isOwner = false) {
  const responseId = `${command.id}_${user.uid}`
  const existing = await getDoc(doc(db(), 'teams', teamId, 'taskResponses', responseId))
  if (existing.exists() && existing.data().status === 'DONE') return
  if (existing.exists()) return
  await writeStatusUpdate(user, teamId, command, role, 'READY', '', isOwner)
}

export async function reportDone(user: User, teamId: string, command: TeamMessage, role: MemberRole, note: string, isOwner = false) {
  const clean = note.trim().slice(0, 1000)
  if (!clean) throw new Error('Isi laporan selesai terlebih dahulu.')
  await writeStatusUpdate(user, teamId, command, role, 'DONE', clean, isOwner)
}

// --- Hapus riwayat perintah & chat ---
// Pemilik boleh menghapus pesan/perintah apa pun beserta taskResponses dan
// pesan status terkaitnya. Anggota biasa hanya boleh menghapus balasannya
// sendiri (ditegakkan juga oleh firestore.rules: delete pesan hanya penulis
// atau pemilik tim; delete taskResponses hanya pemilik atau pemilik respons).
async function commitDeletes(refs: DocumentReference[]) {
  // Batas satu writeBatch Firestore adalah 500 operasi.
  for (let i = 0; i < refs.length; i += 450) {
    const batch = writeBatch(db())
    refs.slice(i, i + 450).forEach(ref => batch.delete(ref))
    await batch.commit()
  }
}

export async function deleteMessage(teamId: string, message: TeamMessage) {
  const dbx = db()
  const refs: DocumentReference[] = [doc(dbx, 'teams', teamId, 'messages', message.id)]
  if (message.type === 'COMMAND') {
    // Bersihkan respons siap/selesai dan pesan status perintah ini agar
    // tidak jadi sampah yatim di Tugas/Ringkasan.
    const responses = await getDocs(query(collection(dbx, 'teams', teamId, 'taskResponses'), where('commandId', '==', message.id)))
    responses.docs.forEach(item => refs.push(item.ref))
    const statusMessages = await getDocs(query(collection(dbx, 'teams', teamId, 'messages'), where('commandId', '==', message.id)))
    statusMessages.docs.forEach(item => { if (item.id !== message.id) refs.push(item.ref) })
  }
  await commitDeletes(refs)
}

export async function deleteMessageHistory(teamId: string) {
  const dbx = db()
  const [messages, responses] = await Promise.all([
    getDocs(collection(dbx, 'teams', teamId, 'messages')),
    getDocs(collection(dbx, 'teams', teamId, 'taskResponses')),
  ])
  await commitDeletes([...messages.docs.map(item => item.ref), ...responses.docs.map(item => item.ref)])
  return messages.size
}

export async function removeMember(teamId: string, memberUid: string) {
  const dbx = db()
  const teamRef = doc(dbx, 'teams', teamId)
  const batch = writeBatch(dbx)
  batch.update(teamRef, { memberUids: arrayRemove(memberUid), updatedAt: serverTimestamp() })
  batch.delete(doc(dbx, 'teams', teamId, 'members', memberUid))
  await batch.commit()
}
