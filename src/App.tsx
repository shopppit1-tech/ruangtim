import { useEffect, useMemo, useState } from 'react'
import { AlertCircle, Bell, CircleCheck, LogOut, Search } from 'lucide-react'
import type { User } from 'firebase/auth'
import { Avatar } from './components/Avatar'
import { WorkspaceNav, type WorkspacePage } from './components/WorkspaceNav'
import { AuthScreen } from './features/auth/AuthScreen'
import { firebaseAuthErrorMessage, observeAuth, signInWithGoogle, signOutGoogle } from './features/auth/firebaseAuth'
import { ensureUserProfile, joinTeamByCode, observeMessages, observeTaskResponses, observeTeamMembers, observeUserProfile, observeUserTeams, removeMember, reportDone, respondReady, sendChatMessage, sendCommand, setActiveTeam, setMemberRole, updateTeam, createTeam } from './lib/teamRepository'
import { firebaseConfigReady } from './lib/firebase'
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
  const [page, setPage] = useState<WorkspacePage>('overview')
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
    if (!user || !activeTeam) { setMembers([]); setMessages([]); setResponses([]); return }
    setDataLoading(true)
    let pending = 3
    const loaded = () => { pending -= 1; if (pending <= 0) setDataLoading(false) }
    const fail = (e: Error) => { setError(firebaseAuthErrorMessage(e)); loaded() }
    const a = observeTeamMembers(activeTeam.id, value => { setMembers(value); loaded() }, fail)
    const isOwner = activeTeam.ownerId === user.uid
    const b = observeMessages(activeTeam.id, user.uid, isOwner, value => { setMessages(value); loaded() }, fail)
    const c = observeTaskResponses(activeTeam.id, user.uid, isOwner, value => { setResponses(value); loaded() }, fail)
    return () => { a(); b(); c() }
  }, [user, activeTeam?.id, activeTeam?.ownerId])

  useEffect(() => { if (toast) { const timer = window.setTimeout(() => setToast(''), 3000); return () => window.clearTimeout(timer) } }, [toast])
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
    setUser(null); setProfile(null); setTeams([]); setMembers([]); setMessages([]); setResponses([]); setPage('overview'); setToast(''); setBusy(false)
  }
  const role = members.find(member => member.userId === user?.uid)?.role || (activeTeam?.ownerId === user?.uid ? 'BOSS' : 'EMPLOYEE')

  if (!authChecked) return <div className="loading-screen"><span className="spinner" /><p>Menghubungkan ruang tim…</p></div>
  if (!user) return <AuthScreen busy={busy} error={error} onSignIn={() => void run(async () => { await signInWithGoogle() })} />
  if (!profile || dataLoading && !teams.length) return <div className="loading-screen"><span className="spinner" /><p>Menyiapkan ruang kerjamu…</p></div>
  if (!teams.length) return <TeamSetupScreen user={user} busy={busy} error={error} onCreate={(name, target) => void run(async () => { const id = await createTeam(user, name, target); await setActiveTeam(user, id) }, 'Ruang tim dibuat.')} onJoin={code => void run(async () => { await joinTeamByCode(user, code) }, 'Berhasil bergabung ke ruang tim.')} onSignOut={() => void handleSignOut()} />
  if (!activeTeam) return <div className="loading-screen"><span className="spinner" /><p>Memuat ruang tim…</p></div>

  const title = ({ overview: 'Ringkasan', chat: 'Percakapan', tasks: 'Tugas tim', members: 'Anggota' } as const)[page]
  return <div className="workspace-shell">
    <WorkspaceNav user={user} team={activeTeam} page={page} onNavigate={setPage} onSignOut={() => void handleSignOut()} teams={teams} onSelectTeam={id => void run(() => setActiveTeam(user, id), 'Ruang aktif diperbarui.')} />
    <main className="workspace-main"><header className="topbar"><div className="breadcrumbs"><span>{activeTeam.name}</span><span>/</span><strong>{title}</strong></div><div className="topbar-actions"><label className="search-box"><Search size={16} /><input placeholder="Cari di ruang ini" aria-label="Cari" onKeyDown={e => { if (e.key === 'Enter') { setPage('chat'); setToast('Pencarian teks belum tersedia; gunakan browser untuk menemukan pesan.') } }} /></label><button className="notification-button" onClick={() => setToast('Notifikasi aktivitas aktif selama aplikasi terbuka.')} aria-label="Notifikasi"><Bell size={18} /><i /></button><Avatar name={user.displayName || 'Akun'} photo={user.photoURL || undefined} size={33} /><button className="topbar-signout" onClick={() => void handleSignOut()} aria-label="Keluar dari akun"><LogOut size={16} /><span>Keluar</span></button></div></header>
      {error && <div className="global-error"><AlertCircle size={16} /><span>{error}</span><button onClick={() => setError('')}>Tutup</button></div>}
      {page === 'overview' && <OverviewView team={activeTeam} members={members} messages={messages} responses={responses} navigate={setPage} displayName={user.displayName || 'Teman'} />}
      {page === 'chat' && <ChatView user={user} team={activeTeam} role={role} messages={messages} members={members} responses={responses} onChat={(text, reply) => run(() => sendChatMessage(user, role, activeTeam.id, text, reply, activeTeam.ownerId === user.uid)) as Promise<void>} onCommand={(text, urgent) => run(() => sendCommand(user, activeTeam.id, text, urgent ? 'URGENT' : 'NORMAL')) as Promise<void>} onReady={command => run(() => respondReady(user, activeTeam.id, command, role, activeTeam.ownerId === user.uid), 'Status diperbarui.')} onDone={(command, note) => run(() => reportDone(user, activeTeam.id, command, role, note, activeTeam.ownerId === user.uid), 'Laporan selesai dikirim.')} />}
      {page === 'tasks' && <TasksView team={activeTeam} messages={messages} responses={responses} userId={user.uid} onOpenChat={() => setPage('chat')} />}
      {page === 'members' && <MembersView user={user} team={activeTeam} members={members} onSave={(name, target) => run(() => updateTeam(activeTeam.id, name, target)) as Promise<void>} onRole={(uid, memberRole) => run(() => setMemberRole(activeTeam.id, uid, memberRole)) as Promise<void>} onRemove={uid => run(() => removeMember(activeTeam.id, uid)) as Promise<void>} flash={setToast} onSignOut={() => void handleSignOut()} />}
      <footer className="workspace-footer"><span><CircleCheck size={14} /> Sinkronisasi Firestore aktif</span><span>Ruang Tim <i>•</i> <a href="/">Privat per akun</a></span></footer>
    </main>
    {toast && <div className="toast"><CircleCheck size={17} />{toast}</div>}
  </div>
}
