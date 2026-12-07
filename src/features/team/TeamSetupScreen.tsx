import { useState } from 'react'
import { ArrowRight, Building2, KeyRound, UsersRound } from 'lucide-react'
import type { User } from 'firebase/auth'

interface Props { user: User; busy: boolean; error: string; onCreate: (name: string, target: number) => void; onJoin: (code: string) => void; onSignOut: () => void }

export function TeamSetupScreen({ user, busy, error, onCreate, onJoin, onSignOut }: Props) {
  const [mode, setMode] = useState<'create' | 'join'>('create')
  const [name, setName] = useState('Tim Saya')
  const [target, setTarget] = useState(10)
  const [code, setCode] = useState('')
  return <main className="setup-shell">
    <header className="setup-top"><a className="brand brand-dark" href="/"><span className="brand-mark"><span /><span /></span><span>ruang<span className="brand-light">tim</span></span></a><button className="profile-chip" onClick={onSignOut}><img src={user.photoURL || undefined} alt="" /><span>{user.displayName || user.email}</span><span className="signout-inline">Keluar</span></button></header>
    <section className="setup-content">
      <div className="setup-kicker"><span className="eyebrow-dot" /> MULAI DARI SINI</div>
      <h1>Ruang kerja siapa<br />yang kamu masuki?</h1>
      <p className="setup-lead">Buat ruang baru untuk timmu, atau gabung ke ruang yang sudah ada.</p>
      <div className="setup-tabs"><button className={mode === 'create' ? 'selected' : ''} onClick={() => setMode('create')}><Building2 size={17} /> Buat ruang</button><button className={mode === 'join' ? 'selected' : ''} onClick={() => setMode('join')}><KeyRound size={17} /> Pakai kode</button></div>
      <div className="setup-form-card">
        {mode === 'create' ? <>
          <div className="field-label">Nama tim</div><input className="text-field" value={name} onChange={e => setName(e.target.value)} maxLength={60} placeholder="Contoh: Tim Operasional" />
          <div className="field-row"><div><div className="field-label">Target karyawan</div><p className="field-help">Untuk ringkasan progres tugas.</p></div><div className="stepper"><button onClick={() => setTarget(v => Math.max(1, v - 1))} aria-label="Kurangi">−</button><span>{target}</span><button onClick={() => setTarget(v => Math.min(100, v + 1))} aria-label="Tambah">+</button></div></div>
          <button className="primary-button full-button" disabled={busy || name.trim().length < 2} onClick={() => onCreate(name, target)}>{busy ? 'Membuat ruang…' : 'Buat ruang tim'}<ArrowRight size={17} /></button>
        </> : <>
          <div className="field-label">Kode undangan</div><input className="text-field code-field" value={code} onChange={e => setCode(e.target.value.toUpperCase().replace(/[^A-Z0-9]/g, '').slice(0, 16))} maxLength={16} placeholder="TK2H7A" />
          <p className="field-help code-help">Minta kode 4–16 karakter dari pemilik ruang tim.</p>
          <button className="primary-button full-button" disabled={busy || code.trim().length < 4} onClick={() => onJoin(code)}>{busy ? 'Mencari ruang…' : 'Gabung ke ruang'}<ArrowRight size={17} /></button>
        </>}
        {error && <p className="inline-error">{error}</p>}
      </div>
      <div className="setup-footnote"><UsersRound size={16} /><span>Nama dan foto profil mengikuti akun Google. Email hanya tersimpan di profil privatmu.</span></div>
    </section>
  </main>
}
