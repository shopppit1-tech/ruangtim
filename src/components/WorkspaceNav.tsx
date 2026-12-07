import { Activity, ClipboardCheck, LogOut, MessageCircle, UsersRound } from 'lucide-react'
import type { User } from 'firebase/auth'
import type { Team } from '../types/models'

export type WorkspacePage = 'overview' | 'chat' | 'tasks' | 'members'
const items: { id: WorkspacePage; label: string; icon: typeof Activity }[] = [
  { id: 'overview', label: 'Ringkasan', icon: Activity },
  { id: 'chat', label: 'Percakapan', icon: MessageCircle },
  { id: 'tasks', label: 'Tugas', icon: ClipboardCheck },
  { id: 'members', label: 'Anggota', icon: UsersRound },
]

interface Props { user: User; team: Team; page: WorkspacePage; unreadCount?: number; onNavigate: (page: WorkspacePage) => void; onSignOut: () => void; teams: Team[]; onSelectTeam: (id: string) => void }
export function WorkspaceNav({ user, team, page, unreadCount = 0, onNavigate, onSignOut, teams, onSelectTeam }: Props) {
  const badge = (id: WorkspacePage) => unreadCount > 0 && (id === 'chat' || id === 'tasks') ? <span className="nav-badge">{unreadCount > 99 ? '99+' : unreadCount}</span> : null
  return <>
    <aside className="side-nav">
      <a className="brand brand-dark" href="/" aria-label="Ruang Tim"><span className="brand-mark"><span /><span /></span><span>ruang<span className="brand-light">tim</span></span></a>
      <div className="team-switcher"><span className="team-monogram">{team.name.slice(0, 1).toUpperCase()}</span><span className="team-switch-copy"><small>RUANG AKTIF</small><strong>{team.name}</strong></span>{teams.length > 1 && <select value={team.id} aria-label="Pilih ruang" onChange={e => onSelectTeam(e.target.value)}>{teams.map(item => <option key={item.id} value={item.id}>{item.name}</option>)}</select>}</div>
      <div className="nav-label">RUANG KERJA</div><nav className="nav-list">{items.map(item => <button key={item.id} className={`nav-item ${page === item.id ? 'active' : ''}`} onClick={() => onNavigate(item.id)}><item.icon size={18} strokeWidth={1.9} /><span>{item.label}</span>{badge(item.id) || (item.id === 'tasks' && <span className="nav-live" />)}</button>)}</nav>
      <div className="side-quiet"><div className="quiet-mark"><span /><span /></div><strong>Kerja bareng,<br />lebih ringan.</strong><p>Semua obrolan dan langkah tim di satu tempat.</p></div>
      <div className="side-user"><img src={user.photoURL || undefined} alt="" /><span><strong>{user.displayName || 'Akun Google'}</strong><small>{team.ownerId === user.uid ? 'Pemilik ruang' : 'Anggota tim'}</small></span><button className="side-signout" title="Keluar" aria-label="Keluar dari akun" onClick={onSignOut}><LogOut size={17} /><span>Keluar</span></button></div>
    </aside>
    <nav className="mobile-nav">{items.map(item => <button key={item.id} className={page === item.id ? 'active' : ''} onClick={() => onNavigate(item.id)}><span className="mobile-nav-icon"><item.icon size={19} />{badge(item.id)}</span><span>{item.label}</span></button>)}<button className="mobile-signout" onClick={onSignOut} aria-label="Keluar dari akun"><LogOut size={19} /><span>Keluar</span></button></nav>
  </>
}
