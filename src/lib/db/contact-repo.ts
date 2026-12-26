import type { RowDataPacket } from 'mysql2/promise'
import type { ContactStatus, ContactSubmission } from '@/types/store'
import { dbExecute, dbQuery } from './pool'

let ensuredContactTable = false

async function ensureContactMessagesTable(): Promise<void> {
  if (ensuredContactTable) return
  try {
    await dbExecute(`
      CREATE TABLE IF NOT EXISTS contact_messages (
        id BIGINT UNSIGNED NOT NULL AUTO_INCREMENT PRIMARY KEY,
        name VARCHAR(120) NOT NULL,
        email VARCHAR(190) NOT NULL,
        phone VARCHAR(32) NOT NULL DEFAULT '',
        subject VARCHAR(160) NOT NULL DEFAULT 'General Inquiry',
        message TEXT NOT NULL,
        status ENUM('new', 'read', 'resolved') NOT NULL DEFAULT 'new',
        created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
        KEY idx_contact_messages_status (status),
        KEY idx_contact_messages_created (created_at)
      ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci
    `)
    ensuredContactTable = true
  } catch (err) {
    console.warn('[ensureContactMessagesTable warning]', err)
  }
}

function mapContactRow(row: RowDataPacket): ContactSubmission {
  const statusRaw = String(row.status || 'new')
  const status: ContactStatus =
    statusRaw === 'read' || statusRaw === 'resolved' ? statusRaw : 'new'
  return {
    id: Number(row.id),
    name: String(row.name || ''),
    email: String(row.email || ''),
    phone: String(row.phone || ''),
    subject: String(row.subject || 'General Inquiry'),
    message: String(row.message || ''),
    status,
    createdAt: row.created_at ? new Date(row.created_at).toISOString() : new Date().toISOString(),
  }
}

export async function createContactMessage(input: {
  name: string
  email: string
  phone?: string
  subject?: string
  message: string
}): Promise<number> {
  await ensureContactMessagesTable()
  const res = await dbExecute(
    `INSERT INTO contact_messages (name, email, phone, subject, message, status)
     VALUES (?, ?, ?, ?, ?, 'new')`,
    [
      input.name.trim(),
      input.email.trim(),
      (input.phone || '').trim(),
      (input.subject || 'General Inquiry').trim() || 'General Inquiry',
      input.message.trim(),
    ]
  )
  return Number(res.insertId)
}

export async function listContactMessages(): Promise<ContactSubmission[]> {
  await ensureContactMessagesTable()
  const rows = await dbQuery<RowDataPacket[]>(
    'SELECT * FROM contact_messages ORDER BY created_at DESC, id DESC LIMIT 250'
  )
  return rows.map(mapContactRow)
}

export async function updateContactMessageStatus(
  id: number,
  status: ContactStatus
): Promise<ContactSubmission | null> {
  await ensureContactMessagesTable()
  await dbExecute('UPDATE contact_messages SET status = ? WHERE id = ?', [status, id])
  const rows = await dbQuery<RowDataPacket[]>(
    'SELECT * FROM contact_messages WHERE id = ? LIMIT 1',
    [id]
  )
  return rows[0] ? mapContactRow(rows[0]) : null
}

export async function deleteContactMessage(id: number): Promise<boolean> {
  await ensureContactMessagesTable()
  const res = await dbExecute('DELETE FROM contact_messages WHERE id = ?', [id])
  return res.affectedRows > 0
}
