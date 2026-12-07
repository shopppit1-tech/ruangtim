import { AlertTriangle, ArrowUpRight, CheckCheck, ClipboardCheck, Clock3 } from 'lucide-react'
import type { TaskResponse, Team, TeamMessage } from '../../types/models'
import { Avatar } from '../../components/Avatar'

export function TasksView({ team, messages, responses, userId, onOpenChat }: { team: Team; messages: TeamMessage[]; responses: TaskResponse[]; userId: string; onOpenChat: () => void }) {
  const commands = messages.filter(item => item.type === 'COMMAND').slice().reverse()
  const totalDone = responses.filter(r => r.status === 'DONE').length
  const totalReady = responses.filter(r => r.status === 'READY').length
  const myPending = commands.filter(command => !responses.some(r => r.commandId === command.id && r.userId === userId && r.status === 'DONE')).length
  return <section className="page-content tasks-page">
    <div className="page-title-row"><div><div className="eyebrow muted">PANTAU PEKERJAAN</div><h1>Tugas tim</h1><p>Perintah dan laporan selesai yang dibagikan di {team.name}.</p></div><button className="outline-button" onClick={onOpenChat}>Buka percakapan <ArrowUpRight size={16} /></button></div>
    <div className="task-stats"><div className="task-stat"><span className="stat-icon terracotta"><ClipboardCheck size={18} /></span><div><small>Total perintah</small><strong>{commands.length}</strong></div></div><div className="task-stat"><span className="stat-icon blue"><Clock3 size={18} /></span><div><small>Siap dikerjakan</small><strong>{totalReady}</strong></div></div><div className="task-stat"><span className="stat-icon green"><CheckCheck size={18} /></span><div><small>Laporan selesai</small><strong>{totalDone}</strong></div></div><div className="task-stat"><span className="stat-icon cream"><AlertTriangle size={18} /></span><div><small>Perlu perhatianmu</small><strong>{myPending}</strong></div></div></div>
    <div className="section-heading"><div><h2>Daftar perintah</h2><p>Terbaru muncul lebih dulu.</p></div><span className="soft-count">{commands.length} tugas</span></div>
    {commands.length ? <div className="task-list">{commands.map(command => {
      const list = responses.filter(r => r.commandId === command.id)
      const ready = list.filter(r => r.status === 'READY').length
      const done = list.filter(r => r.status === 'DONE').length
      const mine = list.find(r => r.userId === userId)
      const date = command.createdAt?.toDate().toLocaleDateString('id-ID', { day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' }) || 'Baru saja'
      return <article className="task-list-card" key={command.id}><div className="task-list-main"><div className={`task-priority-icon ${command.priority === 'URGENT' ? 'urgent' : ''}`}>{command.priority === 'URGENT' ? <AlertTriangle size={17} /> : <ClipboardCheck size={17} />}</div><div className="task-list-copy"><div className="task-list-meta"><span className={`priority-label ${command.priority === 'URGENT' ? 'urgent' : ''}`}>{command.priority === 'URGENT' ? 'MENDESAK' : 'PERINTAH'}</span><span>{date}</span></div><h3>{command.text}</h3><div className="task-owner"><Avatar name={command.senderName} photo={command.senderPhotoUrl} size={22} />{command.senderName}</div></div></div><div className="task-list-progress"><div className="progress-summary"><span><b>{ready}</b> siap <i>·</i> <b>{done}</b>/{team.targetEmployees} selesai</span><span>{Math.round(Math.min(1, done / Math.max(1, team.targetEmployees)) * 100)}%</span></div><div className="progress-track"><span style={{ width: `${Math.min(100, done / Math.max(1, team.targetEmployees) * 100)}%` }} /></div><div className="task-responder-avatars">{list.slice(0, 5).map((r, i) => <Avatar key={r.id} name={r.displayName} photo={r.photoUrl} size={25} className={i ? 'avatar-overlap' : ''} />)}{list.length === 0 && <small>Belum ada respons</small>}{mine && <span className={`response-pill ${mine.status.toLowerCase()}`}>{mine.status === 'DONE' ? 'Selesai' : 'Siap'}</span>}</div></div></article>
    })}</div> : <div className="empty-card"><span className="empty-card-icon"><ClipboardCheck size={22} /></span><h3>Belum ada perintah kerja</h3><p>Perintah yang dibagikan pemilik tim akan muncul di sini.</p><button className="text-button" onClick={onOpenChat}>Lihat percakapan tim <ArrowUpRight size={14} /></button></div>}
  </section>
}
