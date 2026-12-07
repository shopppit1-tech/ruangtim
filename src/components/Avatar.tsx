import type { CSSProperties } from 'react'

const colors = ['#dc7960', '#546c9a', '#51896d', '#ad8252', '#8069a8', '#4d8990']
export function Avatar({ name, photo, size = 34, className = '' }: { name: string; photo?: string; size?: number; className?: string }) {
  const style = { width: size, height: size, '--avatar-color': colors[(name?.charCodeAt(0) || 0) % colors.length] } as CSSProperties
  return <span className={`avatar ${className}`} style={style}>{photo ? <img src={photo} alt="" referrerPolicy="no-referrer" /> : (name || '?').trim().split(/\s+/).slice(0, 2).map(part => part[0]).join('').toUpperCase()}</span>
}
