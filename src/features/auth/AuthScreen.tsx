import { ArrowUpRight, BadgeCheck, CircleAlert, Fingerprint, LockKeyhole, MessageCircle, UsersRound } from 'lucide-react'
import { firebaseConfigReady } from '../../lib/firebase'

interface Props { busy: boolean; error: string; onSignIn: () => void }

export function AuthScreen({ busy, error, onSignIn }: Props) {
  return <main className="auth-shell">
    <section className="auth-story">
      <a className="brand" href="/" aria-label="Ruang Tim home"><span className="brand-mark"><span /><span /></span><span>ruang<span className="brand-light">tim</span></span></a>
      <div className="story-copy">
        <div className="eyebrow"><span className="eyebrow-dot" /> RUANG KERJA YANG TERHUBUNG</div>
        <h1>Kerja tim.<br /><em>Lebih terasa</em><br />bareng-bareng.</h1>
        <p>Satu ruang untuk ngobrol, membagi tugas, dan melihat progres tanpa kehilangan konteks.</p>
        <div className="story-stats"><span><MessageCircle size={16} /> Chat tim</span><span><UsersRound size={16} /> Progres bersama</span></div>
      </div>
      <div className="auth-quote"><div className="quote-avatars"><i>NA</i><i>RA</i><i>+8</i></div><span>Semua bergerak dari ruang yang sama.</span><ArrowUpRight size={17} /></div>
      <div className="story-orbit orbit-one" /><div className="story-orbit orbit-two" />
    </section>
    <section className="auth-panel">
      <div className="mobile-brand"><span className="brand-mark"><span /><span /></span><span>ruang<span className="brand-light">tim</span></span></div>
      <div className="auth-card">
        <div className="auth-icon"><Fingerprint size={23} /></div>
        <p className="eyebrow muted">RUANG KERJA TIM</p>
        <h2>Masuk ke ruangmu</h2>
        <p className="auth-description">Gunakan akun Google yang sudah terdaftar di tim untuk melanjutkan.</p>
        {error && <div className="notice notice-error"><CircleAlert size={18} /><span>{error}</span></div>}
        {!firebaseConfigReady ? <div className="setup-notice">
          <div className="setup-notice-title"><LockKeyhole size={17} /> Firebase Web belum diatur</div>
          <p>Tambahkan nilai Web App di file <code>.env</code> lokal sebelum login:</p>
          <code className="env-snippet">VITE_FIREBASE_API_KEY=…<br />VITE_FIREBASE_APP_ID=…</code>
          <p className="setup-small">Panduan lengkap ada di README. Nilai ini diambil dari Firebase Console → Project settings → Your apps.</p>
        </div> : <button className="google-button" onClick={onSignIn} disabled={busy}>
          {busy ? <span className="spinner" /> : <GoogleGlyph />}{busy ? 'Menghubungkan…' : 'Lanjutkan dengan Google'}
        </button>}
        <div className="privacy-note"><BadgeCheck size={15} /><span>Profil dan preferensi ruang kerjamu terpisah per akun.</span></div>
      </div>
      <footer className="auth-footer">Dibuat untuk kerja yang lebih nyambung <span>•</span> Ruang Tim</footer>
    </section>
  </main>
}

function GoogleGlyph() {
  return <svg width="20" height="20" viewBox="0 0 48 48" aria-hidden="true"><path fill="#FFC107" d="M43.6 24.5c0-1.4-.1-2.8-.4-4.1H24v7.8h11a9.5 9.5 0 0 1-4.1 6.2v5h6.6c3.9-3.6 6.1-8.8 6.1-14.9Z"/><path fill="#FF3D00" d="M24 44c5.5 0 10.2-1.8 13.5-4.8l-6.6-5c-1.8 1.2-4 1.9-6.9 1.9-5.3 0-9.8-3.6-11.4-8.4H5.8v5.2A20 20 0 0 0 24 44Z"/><path fill="#4CAF50" d="M12.6 27.7a12 12 0 0 1 0-7.4v-5.2H5.8a20 20 0 0 0 0 17.8l6.8-5.2Z"/><path fill="#1976D2" d="M24 12c3 0 5.7 1 7.8 3.1l5.8-5.8A19.4 19.4 0 0 0 24 4 20 20 0 0 0 5.8 15.1l6.8 5.2C14.2 15.5 18.7 12 24 12Z"/></svg>
}
