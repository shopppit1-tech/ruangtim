import { useState } from 'react'
import { BellRing, Copy, Crown, KeyRound, LogOut, MoreHorizontal, Save, ShieldCheck, Trash2, UserPlus, UsersRound } from 'lucide-react'
import { notificationPermission, requestNotificationPermission, unlockNotificationSound, type NotificationPermissionState } from '../../lib/notifications'
import type { User } from 'firebase/auth'
import type { Team, TeamMember } from '../../types/models'
import { Avatar } from '../../components/Avatar'

interface Props {
  user: User
  team: Team
  members: TeamMember[]
  onSave: (name: string, target: number) => Promise<void>
  onRole: (uid: string, role: TeamMember['role']) => Promise<void>
  onRemove: (uid: string) => Promise<void>
  flash: (message: string) => void
  onSignOut: () => void
}

export function MembersView({ user, team, members, onSave, onRole, onRemove, flash, onSignOut }: Props) {
  const isOwner = team.ownerId === user.uid
  const [name, setName] = useState(team.name)
  const [target, setTarget] = useState(team.targetEmployees)
  const [saving, setSaving] = useState(false)
  const [menu, setMenu] = useState<string | null>(null)
  const [notifPermission, setNotifPermission] = useState<NotificationPermissionState>(() => notificationPermission())

  async function enableNotifications() {
    unlockNotificationSound()
    const result = await requestNotificationPermission()
    setNotifPermission(result)
    if (result === 'granted') flash('Notifikasi aktif. Perintah dan balasan baru akan berbunyi dan bergetar.')
    else if (result === 'denied') flash('Notifikasi diblokir browser. Izinkan dari pengaturan situs di browser, lalu coba lagi.')
    else flash('Browser ini tidak mendukung notifikasi sistem; badge dan bunyi di aplikasi tetap aktif.')
  }

  async function save() {
    setSaving(true)
    try { await onSave(name, target); flash('Pengaturan ruang disimpan.') }
    finally { setSaving(false) }
  }

  async function copyCode() {
    await navigator.clipboard.writeText(team.joinCode)
    flash('Kode undangan disalin.')
  }

  return <section className="page-content members-page">
    <div className="page-title-row">
      <div><div className="eyebrow muted">ORANG-ORANG DI RUANG INI</div><h1>Anggota tim</h1><p>Kenali orang di balik setiap langkah kerja.</p></div>
      <span className="soft-count"><UsersRound size={15} /> {members.length} anggota</span>
    </div>
    <div className="members-layout">
      <div className="member-column">
        <div className="section-heading"><div><h2>Daftar anggota</h2><p>Anggota yang bergabung di ruang ini.</p></div></div>
        <div className="member-list">
          {members.map(member => {
            const isTeamOwner = member.userId === team.ownerId
            const isLeader = member.role === 'BOSS'
            return <div className="member-card" key={member.id}>
              <Avatar name={member.displayName} photo={member.photoUrl} size={42} />
              <div className="member-main">
                <strong>{member.displayName}{member.userId === user.uid && <span className="you-label">KAMU</span>}</strong>
                <small>{isTeamOwner ? 'Pemilik ruang' : isLeader ? 'Pemimpin tim' : 'Anggota tim'}</small>
              </div>
              <span className={`member-role ${isTeamOwner ? 'owner' : ''}`}>
                {isTeamOwner ? <><Crown size={13} /> Pemilik</> : isLeader ? <><Crown size={13} /> Pemimpin</> : <><ShieldCheck size={13} /> Karyawan</>}
              </span>
              {isOwner && !isTeamOwner && <div className="member-menu-wrap">
                <button className="icon-button" onClick={() => setMenu(menu === member.userId ? null : member.userId)} aria-label="Tindakan anggota"><MoreHorizontal size={18} /></button>
                {menu === member.userId && <div className="member-menu">
                  <button onClick={async () => { await onRole(member.userId, isLeader ? 'EMPLOYEE' : 'BOSS'); setMenu(null) }}>{isLeader ? 'Jadikan karyawan' : 'Jadikan pemimpin tim'}</button>
                  <button className="danger-item" onClick={async () => { await onRemove(member.userId); setMenu(null); flash('Anggota dikeluarkan dari ruang.') }}><Trash2 size={14} /> Keluarkan dari ruang</button>
                </div>}
              </div>}
            </div>
          })}
        </div>
      </div>
      <aside className="invite-column">
        <div className="invite-card">
          <div className="invite-icon"><KeyRound size={18} /></div>
          <div className="eyebrow muted">KODE UNDANGAN</div>
          <h2>Ajak anggota masuk</h2>
          <p>Bagikan kode unik ini kepada anggota yang akan bergabung ke ruang tim.</p>
          <button className="invite-code" onClick={() => void copyCode()}><span>{team.joinCode}</span><Copy size={17} /></button>
          <div className="invite-foot"><UserPlus size={15} /> Anggota akan masuk sebagai karyawan.</div>
        </div>
        <div className="account-card">
          <div className="section-heading"><div><h3>Akun kamu</h3><p>{user.displayName || 'Akun Google'}{user.email ? ` · ${user.email}` : ''}</p></div></div>
          {notifPermission !== 'granted' && <button className="notification-banner-button" onClick={() => void enableNotifications()}><BellRing size={16} /> Aktifkan notifikasi</button>}
          <button className="account-signout" onClick={onSignOut}><LogOut size={16} /> Keluar dari akun</button>
        </div>
        <div className="team-settings-card">
          <div className="section-heading"><div><h3>Pengaturan ruang</h3><p>{isOwner ? 'Kelola informasi dan target tim.' : 'Ringkasan pengaturan tim.'}</p></div></div>
          {isOwner ? <>
            <label className="field-label" htmlFor="team-name">Nama ruang</label>
            <input id="team-name" className="text-field compact" value={name} onChange={e => setName(e.target.value)} maxLength={60} />
            <label className="field-label" htmlFor="team-target">Target karyawan</label>
            <div className="target-control">
              <button onClick={() => setTarget(v => Math.max(1, v - 1))} aria-label="Kurangi target">−</button>
              <input id="team-target" value={target} onChange={e => setTarget(Math.max(1, Math.min(100, Number(e.target.value) || 1)))} type="number" min="1" max="100" />
              <button onClick={() => setTarget(v => Math.min(100, v + 1))} aria-label="Tambah target">+</button>
            </div>
            <button className="outline-button save-settings" disabled={saving || (name === team.name && target === team.targetEmployees)} onClick={() => void save()}>{saving ? 'Menyimpan…' : 'Simpan perubahan'}<Save size={14} /></button>
          </> : <div className="readonly-setting"><span>Nama ruang</span><strong>{team.name}</strong><span>Target karyawan</span><strong>{team.targetEmployees} orang</strong></div>}
        </div>
      </aside>
    </div>
  </section>
}
