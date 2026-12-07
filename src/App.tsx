import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { AlertCircle, Bell, BellRing, CircleCheck, LogOut, Search, X } from 'lucide-react'
import type { User } from 'firebase/auth'
import { Avatar } from './components/Avatar'
import { WorkspaceNav, type WorkspacePage } from './components/WorkspaceNav'
import { AuthScreen } from './features/auth/AuthScreen'
import { firebaseAuthErrorMessage, observeAuth, signInWithGoogle, signOutGoogle } from './features/auth/firebaseAuth'
import { ensureUserProfile, joinTeamByCode, observeMessages, observeTaskResponses, observeTeamMembers, observeUserProfile, observeUserTeams, removeMember, reportDone, respondReady, sendChatMessage, sendCommand, setActiveTeam, setMemberRole, updateTeam, createTeam, deleteMessage, deleteMessageHistory } from './lib/teamRepository'
import { firebaseConfigReady } from './lib/firebase'
import { notificationPermission, playNotificationSound, requestNotificationPermission, setAppBadgeCount, showBrowserNotification, unlockNotificationSound, vibrateDevice, type NotificationPermissionState } from './lib/notifications'
import type { TaskResponse, Team, TeamMember, TeamMessage, UserProfile } from './types/models'
import { TeamSetupScreen } from './features/team/TeamSetupScreen'
import { OverviewView } from './features/team/OverviewView'
import { MembersView } from './features/team/MembersView'
import { TasksView } from './features/tasks/TasksView'
import { ChatView } from './features/chat/ChatView'
import './styles.css'

export default function App() {
  const [user, setUser] = useState<User | null>(null)
  const [authChecked, setAuthChecked] = useState(false)
  const [profile, setProfile] = useState<UserProfile | null>(null)
  const [teams, setTeams] = useState<Team[]>([])
  const [members, setMembers] = useState<TeamMember[]>([])
  const [messages, setMessages] = useState<TeamMessage[]>([])
  const [responses, setResponses] = useState<TaskResponse[]>([])
  const [page, setPage] = useState<WorkspacePage>(() => new URLSearchParams(window.location.search).get('page') === 'chat' ? 'chat' : 'overview')
  const [messagesLoadedTeamId, setMessagesLoadedTeamId] = useState('')
  const [unreadIds, setUnreadIds] = useState<string[]>([])
  const [notifPermission, setNotifPermission] = useState<NotificationPermissionState>(() => notificationPermission())
  const [notifBannerDismissed, setNotifBannerDismissed] = useState(false)
  const knownMessageIdsRef = useRef<Set<string>>(new Set())
  const notifInitKeyRef = useRef('')
  const readIdsRef = useRef<Set<string>>(new Set())
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')
  const [toast, setToast] = useState('')
  const [dataLoading, setDataLoading] = useState(false)

  useEffect(() => {
    if (!firebaseConfigReady) { setAuthChecked(true); return }
    return observeAuth(next => {
      setUser(next); setAuthChecked(true); setError(''); setProfile(null); setTeams([])
      if (next) void ensureUserProfile(next).catch(e => setError(firebaseAuthErrorMessage(e)))
    }, e => { setError(firebaseAuthErrorMessage(e)); setAuthChecked(true) })
  }, [])

  useEffect(() => {
    if (!user) return
    const stopProfile = observeUserProfile(user.uid, setProfile, e => setError(firebaseAuthErrorMessage(e)))
    const stopTeams = observeUserTeams(user.uid, setTeams, e => setError(firebaseAuthErrorMessage(e)))
    return () => { stopProfile(); stopTeams() }
  }, [user])

  const activeTeam = useMemo(() => teams.find(team => team.id === profile?.activeTeamId) || teams[0] || null, [teams, profile?.activeTeamId])
  useEffect(() => {
    if (!user || !activeTeam) { setMembers([]); setMessages([]); setResponses([]); setMessagesLoadedTeamId(''); return }
    setDataLoading(true)
    let pending = 3
    const loaded = () => { pending -= 1; if (pending <= 0) setDataLoading(false) }
    const fail = (e: Error) => { setError(firebaseAuthErrorMessage(e)); loaded() }
    const a = observeTeamMembers(activeTeam.id, value => { setMembers(value); loaded() }, fail)
    const isOwner = activeTeam.ownerId === user.uid
    const b = observeMessages(activeTeam.id, user.uid, isOwner, value => { setMessages(value); setMessagesLoadedTeamId(activeTeam.id); loaded() }, fail)
    const c = observeTaskResponses(activeTeam.id, user.uid, isOwner, value => { setResponses(value); loaded() }, fail)
    return () => { a(); b(); c() }
  }, [user, activeTeam?.id, activeTeam?.ownerId])

  useEffect(() => { if (toast) { const timer = window.setTimeout(() => setToast(''), 3000); return () => window.clearTimeout(timer) } }, [toast])

  const isOwner = !!user && !!activeTeam && activeTeam.ownerId === user.uid
  const readStorageKey = user && activeTeam ? `ruangtim:read:${user.uid}:${activeTeam.id}` : ''
  const persistReadIds = useCallback(() => {
    if (!readStorageKey) return
    try { window.localStorage.setItem(readStorageKey, JSON.stringify([...readIdsRef.current].slice(-800))) } catch { /* penyimpanan penuh/diblokir */ }
  }, [readStorageKey])
  const markRead = useCallback((ids: string[]) => {
    if (!ids.length) return
    ids.forEach(id => readIdsRef.current.add(id))
    persistReadIds()
    setUnreadIds(prev => prev.filter(id => !ids.includes(id)))
  }, [persistReadIds])

  // Deteksi pesan baru: bunyi, getar, notifikasi sistem, badge, toast.
  useEffect(() => {
    if (!user || !activeTeam || messagesLoadedTeamId !== activeTeam.id) return
    const initKey = `${user.uid}:${activeTeam.id}`
    if (notifInitKeyRef.current !== initKey) {
      // Tunggu gabungan query pesan stabil dulu agar pesan lama tidak
      // terdeteksi sebagai pesan baru saat aplikasi baru dibuka.
      const settle = window.setTimeout(() => {
      notifInitKeyRef.current = initKey
      knownMessageIdsRef.current = new Set(messages.map(m => m.id))
      let stored: string[] | null = null
      try { const raw = window.localStorage.getItem(readStorageKey); stored = raw ? JSON.parse(raw) as string[] : null } catch { stored = null }
      if (stored) {
        readIdsRef.current = new Set(stored)
        setUnreadIds(messages.filter(m => m.senderId !== user.uid && !readIdsRef.current.has(m.id)).map(m => m.id))
      } else {
        // Pertama kali di perangkat ini: pesan lama dianggap sudah dibaca.
        readIdsRef.current = new Set(messages.map(m => m.id))
        persistReadIds()
        setUnreadIds([])
      }
      }, 1200)
      return () => window.clearTimeout(settle)
    }
    const fresh = messages.filter(m => !knownMessageIdsRef.current.has(m.id))
    fresh.forEach(m => knownMessageIdsRef.current.add(m.id))
    const incoming = fresh.filter(m => m.senderId !== user.uid)
    if (!incoming.length) return
    setUnreadIds(prev => [...new Set([...prev, ...incoming.map(m => m.id)])])
    const latest = incoming[incoming.length - 1]
    const kind = latest.type === 'COMMAND' ? 'Perintah baru' : latest.type === 'STATUS_UPDATE' ? 'Respons baru' : isOwner ? 'Balasan baru' : 'Pesan baru'
    playNotificationSound()
    vibrateDevice()
    setToast(`${kind} dari ${latest.senderName}: ${latest.text.slice(0, 90)}`)
    if (document.hidden || !document.hasFocus() || page !== 'chat') {
      void showBrowserNotification({
        title: `${kind} — ${activeTeam.name}`,
        body: `${latest.senderName}: ${latest.text.slice(0, 140)}`,
        tag: `ruangtim-${activeTeam.id}`,
        url: `${window.location.origin}${import.meta.env.BASE_URL}?page=chat`,
        onClick: () => setPage('chat'),
      })
    }
  }, [messages, messagesLoadedTeamId, user, activeTeam, isOwner, page, readStorageKey, persistReadIds])

  // Membuka Percakapan menandai pesan terbaca (jeda singkat agar
  // penanda BARU sempat terlihat).
  useEffect(() => {
    if (page !== 'chat' || !unreadIds.length) return
    const timer = window.setTimeout(() => markRead(unreadIds), 3500)
    return () => window.clearTimeout(timer)
  }, [page, unreadIds, markRead])

  const unreadCount = unreadIds.length
  useEffect(() => {
    document.title = unreadCount > 0 ? `(${unreadCount}) ${isOwner ? 'Balasan baru' : 'Perintah baru'} — Ruang Tim` : 'Ruang Tim — Kerja bareng, lebih ringan'
    setAppBadgeCount(unreadCount)
  }, [unreadCount, isOwner])

  // Bunyi hanya boleh jalan setelah interaksi pertama; klik notifikasi
  // dari service worker membuka Percakapan.
  useEffect(() => {
    const unlock = () => unlockNotificationSound()
    window.addEventListener('pointerdown', unlock)
    window.addEventListener('keydown', unlock)
    const onSwMessage = (event: MessageEvent) => {
      if ((event.data as { type?: string } | null)?.type === 'ruangtim-open-chat') setPage('chat')
    }
    navigator.serviceWorker?.addEventListener('message', onSwMessage)
    return () => {
      window.removeEventListener('pointerdown', unlock)
      window.removeEventListener('keydown', unlock)
      navigator.serviceWorker?.removeEventListener('message', onSwMessage)
    }
  }, [])

  useEffect(() => {
    if (!user) return
    try { setNotifBannerDismissed(window.localStorage.getItem(`ruangtim:notif-banner:${user.uid}`) === 'dismissed') } catch { setNotifBannerDismissed(false) }
    setNotifPermission(notificationPermission())
  }, [user])

  const enableNotifications = async () => {
    unlockNotificationSound()
    const result = await requestNotificationPermission()
    setNotifPermission(result)
    if (result === 'granted') setToast('Notifikasi aktif. Perintah dan balasan baru akan berbunyi dan bergetar.')
    else if (result === 'denied') setToast('Notifikasi diblokir browser. Izinkan dari pengaturan situs di browser, lalu ketuk lonceng lagi.')
    else if (result === 'unsupported') setToast('Browser ini tidak mendukung notifikasi sistem; badge dan bunyi di aplikasi tetap aktif.')
  }
  const dismissNotifBanner = () => {
    setNotifBannerDismissed(true)
    if (user) { try { window.localStorage.setItem(`ruangtim:notif-banner:${user.uid}`, 'dismissed') } catch { /* abaikan */ } }
  }
  const handleBell = () => {
    if (notifPermission === 'default') { void enableNotifications(); return }
    if (notifPermission === 'denied') { setToast('Notifikasi diblokir browser. Izinkan dari pengaturan situs di browser agar perintah baru muncul sebagai notifikasi.'); return }
    setPage('chat')
  }
  useEffect(() => { if (user && activeTeam && profile && profile.activeTeamId !== activeTeam.id) void setActiveTeam(user, activeTeam.id).catch(e => setError(firebaseAuthErrorMessage(e))) }, [user, activeTeam, profile])

  const run = async (operation: () => Promise<unknown>, success?: string) => {
    setBusy(true); setError('')
    try { await operation(); if (success) setToast(success) }
    catch (e) { setError(firebaseAuthErrorMessage(e)) }
    finally { setBusy(false) }
  }
  const handleSignOut = async () => {
    setBusy(true); setError('')
    try { await signOutGoogle() } catch { /* Tetap keluar dari tampilan aplikasi bila Firebase gagal merespons. */ }
    setUser(null); setProfile(null); setTeams([]); setMembers([]); setMessages([]); setResponses([]); setUnreadIds([]); notifInitKeyRef.current = ''; setPage('overview'); setToast(''); setBusy(false)
  }
  const role = members.find(member => member.userId === user?.uid)?.role || (activeTeam?.ownerId === user?.uid ? 'BOSS' : 'EMPLOYEE')

  if (!authChecked) return <div className="loading-screen"><span className="spinner" /><p>Menghubungkan ruang tim…</p></div>
  if (!user) return <AuthScreen busy={busy} error={error} onSignIn={() => void run(async () => { await signInWithGoogle() })} />
  if (!profile || dataLoading && !teams.length) return <div className="loading-screen"><span className="spinner" /><p>Menyiapkan ruang kerjamu…</p></div>
  if (!teams.length) return <TeamSetupScreen user={user} busy={busy} error={error} onCreate={(name, target) => void run(async () => { const id = await createTeam(user, name, target); await setActiveTeam(user, id) }, 'Ruang tim dibuat.')} onJoin={code => void run(async () => { await joinTeamByCode(user, code) }, 'Berhasil bergabung ke ruang tim.')} onSignOut={() => void handleSignOut()} />
  if (!activeTeam) return <div className="loading-screen"><span className="spinner" /><p>Memuat ruang tim…</p></div>

  const title = ({ overview: 'Ringkasan', chat: 'Percakapan', tasks: 'Tugas tim', members: 'Anggota' } as const)[page]
  return <div className="workspace-shell">
    <WorkspaceNav user={user} team={activeTeam} page={page} unreadCount={unreadCount} onNavigate={setPage} onSignOut={() => void handleSignOut()} teams={teams} onSelectTeam={id => void run(() => setActiveTeam(user, id), 'Ruang aktif diperbarui.')} />
    <main className={`workspace-main page-${page}`}><header className="topbar"><div className="breadcrumbs"><span>{activeTeam.name}</span><span>/</span><strong>{title}</strong></div><div className="topbar-actions"><label className="search-box"><Search size={16} /><input placeholder="Cari di ruang ini" aria-label="Cari" onKeyDown={e => { if (e.key === 'Enter') { setPage('chat'); setToast('Pencarian teks belum tersedia; gunakan browser untuk menemukan pesan.') } }} /></label><button className="notification-button" onClick={handleBell} aria-label={unreadCount > 0 ? `Notifikasi, ${unreadCount} belum dibaca` : 'Notifikasi'}><Bell size={18} />{unreadCount > 0 && <span className="notif-badge">{unreadCount > 99 ? '99+' : unreadCount}</span>}</button><Avatar name={user.displayName || 'Akun'} photo={user.photoURL || undefined} size={33} /><button className="topbar-signout" onClick={() => void handleSignOut()} aria-label="Keluar dari akun"><LogOut size={16} /><span>Keluar</span></button></div></header>
      {notifPermission === 'default' && !notifBannerDismissed && <div className="notification-banner"><BellRing size={18} /><div><strong>Aktifkan notifikasi</strong><span>{isOwner ? 'Agar balasan tim langsung berbunyi, bergetar, dan muncul sebagai notifikasi.' : 'Agar perintah pemilik langsung berbunyi, bergetar, dan muncul sebagai notifikasi — segera balas ya.'}</span></div><button className="notification-banner-button" onClick={() => void enableNotifications()}>Aktifkan notifikasi</button><button className="notification-banner-close" onClick={dismissNotifBanner} aria-label="Tutup ajakan notifikasi"><X size={15} /></button></div>}
      {error && <div className="global-error"><AlertCircle size={16} /><span>{error}</span><button onClick={() => setError('')}>Tutup</button></div>}
      {page === 'overview' && <OverviewView team={activeTeam} members={members} messages={messages} responses={responses} navigate={setPage} displayName={user.displayName || 'Teman'} />}
      {page === 'chat' && <ChatView user={user} team={activeTeam} role={role} messages={messages} members={members} responses={responses} unreadIds={unreadIds} onChat={(text, reply) => run(() => sendChatMessage(user, role, activeTeam.id, text, reply, activeTeam.ownerId === user.uid)) as Promise<void>} onCommand={(text, urgent) => run(() => sendCommand(user, activeTeam.id, text, urgent ? 'URGENT' : 'NORMAL')) as Promise<void>} onReady={command => { markRead([command.id]); return run(() => respondReady(user, activeTeam.id, command, role, activeTeam.ownerId === user.uid), 'Status diperbarui.') }} onDone={(command, note) => { markRead([command.id]); return run(() => reportDone(user, activeTeam.id, command, role, note, activeTeam.ownerId === user.uid), 'Laporan selesai dikirim.') }} onDeleteMessage={message => run(() => deleteMessage(activeTeam.id, message), 'Pesan dihapus.') as Promise<void>} onDeleteHistory={() => run(() => deleteMessageHistory(activeTeam.id), 'Semua riwayat perintah dan chat dihapus.') as Promise<void>} />}
      {page === 'tasks' && <TasksView team={activeTeam} messages={messages} responses={responses} userId={user.uid} onOpenChat={() => setPage('chat')} />}
      {page === 'members' && <MembersView user={user} team={activeTeam} members={members} onSave={(name, target) => run(() => updateTeam(activeTeam.id, name, target)) as Promise<void>} onRole={(uid, memberRole) => run(() => setMemberRole(activeTeam.id, uid, memberRole)) as Promise<void>} onRemove={uid => run(() => removeMember(activeTeam.id, uid)) as Promise<void>} flash={setToast} onSignOut={() => void handleSignOut()} />}
      <footer className="workspace-footer"><span><CircleCheck size={14} /> Sinkronisasi Firestore aktif</span><span>Ruang Tim <i>•</i> <a href="/">Privat per akun</a></span></footer>
    </main>
    {toast && <div className="toast"><CircleCheck size={17} />{toast}</div>}
  </div>
}
