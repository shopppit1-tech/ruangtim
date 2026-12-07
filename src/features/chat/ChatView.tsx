import { useEffect, useRef, useState, type FormEvent } from 'react'
import { AlertTriangle, Check, CheckCheck, CircleCheck, Clock3, CornerUpLeft, Send, Trash2, X } from 'lucide-react'
import type { User } from 'firebase/auth'
import type { MemberRole, TaskResponse, Team, TeamMember, TeamMessage } from '../../types/models'
import { Avatar } from '../../components/Avatar'

interface Props {
  user: User; team: Team; role: MemberRole; messages: TeamMessage[]; members: TeamMember[]; responses: TaskResponse[]; unreadIds?: string[]
  onChat: (text: string, reply?: TeamMessage) => Promise<void>; onCommand: (text: string, urgent: boolean) => Promise<void>
  onReady: (command: TeamMessage) => Promise<void>; onDone: (command: TeamMessage, note: string) => Promise<void>
  onDeleteMessage: (message: TeamMessage) => Promise<void>; onDeleteHistory: () => Promise<void>
}
const time = (date?: TeamMessage['createdAt']) => date?.toDate().toLocaleTimeString('id-ID', { hour: '2-digit', minute: '2-digit' }) || 'baru saja'
const dayKey = (date?: TeamMessage['createdAt']) => { const d = date?.toDate(); return d ? `${d.getFullYear()}-${d.getMonth()}-${d.getDate()}` : 'tanpa-tanggal' }
const dayLabel = (date?: TeamMessage['createdAt']) => { const d = date?.toDate(); if (!d) return 'Baru saja'; const now = new Date(); const start = (x: Date) => new Date(x.getFullYear(), x.getMonth(), x.getDate()).getTime(); const diff = Math.round((start(now) - start(d)) / 86400000); if (diff === 0) return 'Hari ini'; if (diff === 1) return 'Kemarin'; return d.toLocaleDateString('id-ID', { day: 'numeric', month: 'long', year: 'numeric' }) }
const senderColor = (name: string) => ['#0f766e', '#b45309', '#1d4ed8', '#be185d', '#6d28d9', '#15803d'][Math.abs([...name].reduce((a, c) => a + c.charCodeAt(0), 0)) % 6]

export function ChatView({ user, team, role, messages, members, responses, unreadIds = [], onChat, onCommand, onReady, onDone, onDeleteMessage, onDeleteHistory }: Props) {
  const unread = new Set(unreadIds)
  const [text, setText] = useState('')
  const [commandMode, setCommandMode] = useState(role === 'BOSS')
  const [urgent, setUrgent] = useState(false)
  const [reply, setReply] = useState<TeamMessage | null>(null)
  const [busy, setBusy] = useState(false)
  const [reporting, setReporting] = useState<TeamMessage | null>(null)
  const [reportNote, setReportNote] = useState('')
  const [confirmDelete, setConfirmDelete] = useState<TeamMessage | 'all' | null>(null)
  const [deleting, setDeleting] = useState(false)
  const bottomRef = useRef<HTMLDivElement>(null)
  useEffect(() => { bottomRef.current?.scrollIntoView({ behavior: 'smooth', block: 'end' }) }, [messages.length])
  async function send(event: FormEvent) {
    event.preventDefault(); if (!text.trim() || busy) return
    setBusy(true)
    try {
      if (role === 'BOSS' && commandMode) await onCommand(text.trim(), urgent)
      else await onChat(text.trim(), reply || undefined)
      setText(''); setReply(null)
    } finally { setBusy(false) }
  }
  async function submitReport(event: FormEvent) {
    event.preventDefault(); if (!reporting || !reportNote.trim()) return
    setBusy(true)
    try { await onDone(reporting, reportNote); setReporting(null); setReportNote('') } finally { setBusy(false) }
  }
  const isOwner = team.ownerId === user.uid
  async function submitDelete() {
    if (!confirmDelete || deleting) return
    setDeleting(true)
    try {
      if (confirmDelete === 'all') await onDeleteHistory()
      else await onDeleteMessage(confirmDelete)
      setConfirmDelete(null)
    } finally { setDeleting(false) }
  }
  const deleteButton = (message: TeamMessage) => (isOwner || message.senderId === user.uid)
    ? <button type="button" className="delete-message-button" onClick={() => setConfirmDelete(message)} aria-label="Hapus pesan ini"><Trash2 size={14} /> Hapus</button>
    : null
  const commandCounts = (id: string) => {
    const list = responses.filter(r => r.commandId === id)
    return { ready: list.filter(r => r.status === 'READY').length, done: list.filter(r => r.status === 'DONE').length, list }
  }
  return <section className="conversation-panel">
    <div className="conversation-heading wa-header"><Avatar name={team.name} size={42} /><div className="wa-header-copy"><h2>{team.name}</h2><p><span className="online-dot" /> {members.length} anggota <span className="heading-sep">·</span> {isOwner ? 'Perintahmu ke semua anggota; balasan hanya terlihat olehmu' : 'Privat — balasanmu hanya dilihat pemilik'}</p></div>{isOwner && messages.length > 0 && <button type="button" className="delete-history-button" onClick={() => setConfirmDelete('all')}><Trash2 size={15} /> Hapus riwayat</button>}<div className="conversation-avatars">{members.slice(0, 4).map(m => <Avatar key={m.id} name={m.displayName} photo={m.photoUrl} size={30} />)}{members.length > 4 && <span className="avatar-more">+{members.length - 4}</span>}</div></div>
    <div className="message-stream">
      {messages.length === 0 && <div className="empty-stream"><div className="empty-message-art"><span>✳</span><span>↗</span><span>●</span></div><h3>Ruang ini siap dipakai.</h3><p>Mulai dengan menyapa tim atau bagikan tugas pertama.</p></div>}
      {messages.map((message, index) => { const showDay = index === 0 || dayKey(messages[index - 1].createdAt) !== dayKey(message.createdAt); const daySep = showDay ? <div className="wa-day-sep" key={`day-${message.id}`}><span>{dayLabel(message.createdAt)}</span></div> : null;
        const own = message.senderId === user.uid
        if (message.type === 'COMMAND') {
          const count = commandCounts(message.id)
          const mine = count.list.find(r => r.userId === user.uid)
          const isNew = unread.has(message.id) || (role === 'EMPLOYEE' && message.senderId !== user.uid && !mine)
          return <>{daySep}<article className={`command-card wa-bubble ${own ? 'wa-own' : 'wa-in'} ${isNew ? 'is-new' : ''}`} key={message.id}>
            <div className="command-topline"><span className={`priority-label ${message.priority === 'URGENT' ? 'urgent' : ''}`}>{message.priority === 'URGENT' && <AlertTriangle size={12} />}{message.priority === 'URGENT' ? 'MENDESAK' : 'PERINTAH TIM'}{isNew && <span className="new-label">BARU</span>}</span><span className="message-time">{time(message.createdAt)}</span></div>
            <p className="command-text">{message.text}</p>
            <div className="command-by"><Avatar name={message.senderName} photo={message.senderPhotoUrl} size={23} /><span>Dari <strong>{message.senderName}</strong></span><span className="role-dot">·</span><span>{message.senderRole === 'BOSS' ? 'Pemilik' : 'Anggota'}</span></div>
            <div className="command-progress"><div className="progress-summary"><span><b>{count.ready}</b> siap <i>·</i> <b>{count.done}</b>/{team.targetEmployees} selesai</span><span>{Math.round(Math.min(1, count.done / Math.max(1, team.targetEmployees)) * 100)}%</span></div><div className="progress-track"><span style={{ width: `${Math.min(100, count.done / Math.max(1, team.targetEmployees) * 100)}%` }} /></div></div>
            <div className="command-actions">{role === 'EMPLOYEE' && message.senderId !== user.uid && (!mine ? <button className="action-button ready-button" onClick={() => void onReady(message)}><Check size={15} /> Siap mengerjakan</button> : mine.status === 'READY' ? <button className="action-button done-button" onClick={() => { setReporting(message); setReportNote('') }}><CircleCheck size={15} /> Laporkan selesai</button> : <span className="response-pill done"><CheckCheck size={14} /> Sudah dilaporkan</span>)}{isOwner && deleteButton(message)}<details className="progress-details"><summary>{count.list.length} {isOwner ? 'respons tim' : 'respons kamu'}</summary><div className="response-popover">{count.list.length ? count.list.map(r => <div className="response-line" key={r.id}><Avatar name={r.displayName} photo={r.photoUrl} size={24} /><span>{r.displayName}</span><span className={`response-pill ${r.status.toLowerCase()}`}>{r.status === 'DONE' ? 'Selesai' : 'Siap'}</span>{r.reportNote && <small>{r.reportNote}</small>}</div>) : <p>Belum ada respons.</p>}</div></details></div><span className="wa-meta">{time(message.createdAt)}{own && <CheckCheck size={15} className="wa-check" aria-label="Terkirim" />}</span></article></>
        }
        if (message.type === 'STATUS_UPDATE') return <>{daySep}<div className={`status-message wa-bubble ${own ? 'own wa-own' : 'wa-in'}`} key={message.id}><span className={`status-symbol ${message.responseAction === 'DONE' ? 'is-done' : ''}`}>{message.responseAction === 'DONE' ? <CheckCheck size={16} /> : <Clock3 size={16} />}</span><div><strong>{own ? 'Kamu' : message.senderName} {message.responseAction === 'DONE' ? 'melaporkan tugas selesai' : 'siap mengerjakan tugas'}{unread.has(message.id) && <span className="new-label">BARU</span>}</strong><p>{message.text}</p><span className="wa-meta">{time(message.createdAt)}{own && <CheckCheck size={15} className="wa-check" aria-label="Terkirim" />}</span></div>{isOwner && deleteButton(message)}</div></>
        return <>{daySep}<div className={`chat-row ${own ? 'own' : ''}`} key={message.id}>{!own && <Avatar name={message.senderName} photo={message.senderPhotoUrl} size={32} />}<div className="chat-body"><div className={`chat-bubble wa-bubble ${own ? 'wa-own' : 'wa-in'}`}>{!own && <div className="wa-sender" style={{ color: senderColor(message.senderName) }}>{message.senderName}{message.senderRole === 'BOSS' && <span className="role-badge">PEMILIK</span>}{unread.has(message.id) && <span className="new-label">BARU</span>}</div>}{message.replyToText && <div className="quoted-message"><strong>{message.replyToSenderName}</strong><span>{message.replyToText}</span></div>}<span className="wa-text">{message.text}</span><span className="wa-meta">{time(message.createdAt)}{own && <CheckCheck size={15} className="wa-check" aria-label="Terkirim" />}</span></div><span className="chat-row-actions"><button className="reply-link" onClick={() => setReply(message)}><CornerUpLeft size={13} /> Balas</button>{deleteButton(message)}</span></div></div></>
      })}
      <div ref={bottomRef} />
    </div>
    <form className="composer" onSubmit={send}>
      {reply && <div className="reply-preview"><CornerUpLeft size={14} /><span><strong>Membalas {reply.senderName}</strong>{reply.text.slice(0, 84)}</span><button type="button" onClick={() => setReply(null)} aria-label="Batalkan balasan"><X size={15} /></button></div>}
      {role === 'BOSS' && <div className="composer-modes"><button type="button" className={commandMode ? 'mode-active' : ''} onClick={() => setCommandMode(true)}><span className="mode-dot command-dot" /> Perintah</button><button type="button" className={!commandMode ? 'mode-active' : ''} onClick={() => setCommandMode(false)}><span className="mode-dot chat-dot" /> Pesan</button>{commandMode && <button type="button" className={`urgent-toggle ${urgent ? 'on' : ''}`} onClick={() => setUrgent(v => !v)}><AlertTriangle size={13} /> Mendesak</button>}</div>}
      <div className="composer-row"><textarea value={text} onChange={e => setText(e.target.value.slice(0, 1500))} placeholder={role === 'BOSS' && commandMode ? 'Tulis tugas untuk semua anggota…' : isOwner ? 'Tulis pesan untuk semua anggota…' : 'Balas ke pemilik… hanya pemilik yang melihat'} rows={1} onKeyDown={e => { if (e.key === 'Enter' && !e.shiftKey) { e.preventDefault(); e.currentTarget.form?.requestSubmit() } }} /><span className="char-count">{text.length}/1500</span><button className="send-button" aria-label="Kirim" disabled={!text.trim() || busy}><Send size={17} /></button></div>
    </form>
    {reporting && <div className="modal-backdrop" onMouseDown={e => { if (e.target === e.currentTarget) setReporting(null) }}><form className="report-modal" onSubmit={submitReport}><button type="button" className="modal-close" onClick={() => setReporting(null)} aria-label="Tutup"><X size={18} /></button><div className="modal-icon green"><CheckCheck size={20} /></div><div className="eyebrow muted">LAPORAN TUGAS</div><h3>Bagaimana hasilnya?</h3><p className="modal-context">{reporting.text}</p><textarea value={reportNote} onChange={e => setReportNote(e.target.value.slice(0, 1000))} placeholder="Tulis catatan penyelesaian…" maxLength={1000} rows={4} autoFocus /><div className="modal-footer"><span>{reportNote.length}/1000</span><button className="primary-button" disabled={!reportNote.trim() || busy}>{busy ? 'Menyimpan…' : 'Kirim laporan'}<Check size={15} /></button></div></form></div>}
    {confirmDelete && <div className="modal-backdrop" onMouseDown={e => { if (e.target === e.currentTarget && !deleting) setConfirmDelete(null) }}><div className="report-modal delete-modal" role="alertdialog" aria-modal="true" aria-label="Konfirmasi hapus riwayat"><button type="button" className="modal-close" onClick={() => setConfirmDelete(null)} aria-label="Tutup" disabled={deleting}><X size={18} /></button><div className="modal-icon danger"><Trash2 size={20} /></div><div className="eyebrow muted">HAPUS RIWAYAT</div><h3>{confirmDelete === 'all' ? 'Hapus semua riwayat?' : 'Hapus pesan ini?'}</h3><p className="modal-context">{confirmDelete === 'all' ? 'Semua perintah, chat, balasan, dan status respons di ruang ini akan dihapus permanen untuk semua anggota. Tindakan ini tidak bisa dibatalkan.' : `“${confirmDelete.text.slice(0, 160)}” akan dihapus permanen${confirmDelete.type === 'COMMAND' ? ', termasuk respons siap/selesai terkait perintah ini' : ''}. Tindakan ini tidak bisa dibatalkan.`}</p><div className="modal-footer delete-modal-footer"><button type="button" className="outline-button" onClick={() => setConfirmDelete(null)} disabled={deleting}>Batal</button><button type="button" className="danger-button" onClick={() => void submitDelete()} disabled={deleting}><Trash2 size={15} /> {deleting ? 'Menghapus…' : confirmDelete === 'all' ? 'Ya, hapus semua' : 'Ya, hapus'}</button></div></div></div>}
  </section>
}
