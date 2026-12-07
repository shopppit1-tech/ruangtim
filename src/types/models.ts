import type { Timestamp } from 'firebase/firestore'

export type MemberRole = 'BOSS' | 'EMPLOYEE'
export type MessageType = 'CHAT' | 'COMMAND' | 'STATUS_UPDATE'
export type CommandPriority = 'NORMAL' | 'URGENT'
export type ResponseStatus = 'READY' | 'DONE'
// 'all' = pesan/perintah pemilik, terlihat semua anggota.
// 'owner' = balasan anggota, hanya terlihat pemilik dan penulisnya.
export type MessageVisibility = 'all' | 'owner'

export interface UserProfile {
  userId: string
  displayName: string
  email?: string
  photoUrl?: string
  activeTeamId?: string
  createdAt?: Timestamp
  updatedAt?: Timestamp
}

export interface Team {
  id: string
  name: string
  joinCode: string
  ownerId: string
  ownerName: string
  targetEmployees: number
  memberUids: string[]
  createdAt?: Timestamp
  updatedAt?: Timestamp
}

export interface TeamMember {
  id: string
  userId: string
  displayName: string
  photoUrl?: string
  role: MemberRole
  createdAt?: Timestamp
  updatedAt?: Timestamp
}

export interface TeamMessage {
  id: string
  senderId: string
  senderName: string
  senderPhotoUrl?: string
  senderRole: MemberRole
  visibility?: MessageVisibility
  type: MessageType
  text: string
  priority?: CommandPriority
  commandId?: string
  responseAction?: ResponseStatus
  replyToId?: string
  replyToSenderName?: string
  replyToText?: string
  createdAt?: Timestamp
  updatedAt?: Timestamp
}

export interface TaskResponse {
  id: string
  commandId: string
  userId: string
  displayName: string
  photoUrl?: string
  status: ResponseStatus
  reportNote?: string
  readyAt?: Timestamp
  completedAt?: Timestamp
  createdAt?: Timestamp
  updatedAt?: Timestamp
}
