export const BACKUP_HISTORY_KEY = 'bgy-backup-history-v1'
export const BACKUP_REMINDER_DAYS = 7
export type BackupHistory = { startedAt: string; filename: string; fingerprint: string }

export function readBackupHistory(raw: string | null): BackupHistory | null {
  if (!raw) return null
  try {
    const value = JSON.parse(raw)
    return typeof value.startedAt === 'string' && Number.isFinite(Date.parse(value.startedAt))
      && typeof value.filename === 'string' && /^[a-f0-9]{64}$/.test(value.fingerprint) ? value : null
  } catch { return null }
}

// Only hash the tables; each export has a new creation timestamp.
export async function backupFingerprint(text: string): Promise<string> {
  const { tables } = JSON.parse(text)
  const bytes = new TextEncoder().encode(JSON.stringify(tables))
  const digest = await crypto.subtle.digest('SHA-256', bytes)
  return Array.from(new Uint8Array(digest), byte => byte.toString(16).padStart(2,'0')).join('')
}

export function backupIsDue(history: BackupHistory | null, now = Date.now()) {
  return !history || now - Date.parse(history.startedAt) >= BACKUP_REMINDER_DAYS * 86400000
}
