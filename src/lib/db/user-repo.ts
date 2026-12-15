import type { RowDataPacket } from 'mysql2/promise'
import type { CustomerAddress, User } from '@/types/store'
import { dbExecute, dbQuery } from './pool'

export interface UserWithPassword extends User {
  passwordHash: string
}

function mapUserRow(row: RowDataPacket): UserWithPassword {
  return {
    id: Number(row.id),
    name: String(row.name),
    email: String(row.email),
    phone: row.phone ? String(row.phone) : null,
    role: row.role === 'admin' ? 'admin' : 'customer',
    emailVerified: Boolean(row.email_verified),
    createdAt: new Date(row.created_at).toISOString(),
    passwordHash: String(row.password_hash),
  }
}

export function stripPassword(user: UserWithPassword): User {
  const { passwordHash: _, ...rest } = user
  return rest
}

export async function getUserByEmail(email: string): Promise<UserWithPassword | null> {
  const normalized = email.trim().toLowerCase()
  const rows = await dbQuery<RowDataPacket[]>('SELECT * FROM users WHERE email = ? LIMIT 1', [
    normalized,
  ])
  return rows[0] ? mapUserRow(rows[0]) : null
}

export async function getUserById(id: number): Promise<User | null> {
  const rows = await dbQuery<RowDataPacket[]>('SELECT * FROM users WHERE id = ? LIMIT 1', [id])
  return rows[0] ? stripPassword(mapUserRow(rows[0])) : null
}

export async function updateUserProfile(
  id: number,
  patch: { name?: string; phone?: string | null; passwordHash?: string }
): Promise<User | null> {
  if (patch.passwordHash) {
    await dbExecute(
      'UPDATE users SET name = COALESCE(?, name), phone = ?, password_hash = ? WHERE id = ?',
      [patch.name?.trim() || null, patch.phone ?? null, patch.passwordHash, id]
    )
  } else {
    await dbExecute('UPDATE users SET name = COALESCE(?, name), phone = ? WHERE id = ?', [
      patch.name?.trim() || null,
      patch.phone ?? null,
      id,
    ])
  }
  return getUserById(id)
}

export async function createUser(input: {
  name: string
  email: string
  phone?: string | null
  passwordHash: string
  role?: 'customer' | 'admin'
}): Promise<User> {
  const normalizedEmail = input.email.trim().toLowerCase()
  const role = input.role ?? 'customer'

  const res = await dbExecute(
    'INSERT INTO users (name, email, phone, password_hash, role, email_verified) VALUES (?, ?, ?, ?, ?, 1)',
    [input.name.trim(), normalizedEmail, input.phone?.trim() || null, input.passwordHash, role]
  )
  const created = await getUserById(res.insertId)
  if (!created) throw new Error('Failed to create user')
  return created
}

export async function listUsers(): Promise<
  Array<User & { orderCount: number; totalSpent: number }>
> {
  const rows = await dbQuery<RowDataPacket[]>(
    `SELECT u.id, u.name, u.email, u.phone, u.role, u.email_verified, u.created_at,
            COUNT(o.id) AS order_count,
            COALESCE(SUM(CASE WHEN o.payment_status = 'paid' THEN o.total_amount ELSE 0 END), 0) AS total_spent
     FROM users u
     LEFT JOIN orders o ON o.user_id = u.id
     GROUP BY u.id, u.name, u.email, u.phone, u.role, u.email_verified, u.created_at
     ORDER BY u.created_at DESC`
  )
  return rows.map((r) => ({
    id: Number(r.id),
    name: String(r.name),
    email: String(r.email),
    phone: r.phone ? String(r.phone) : null,
    role: r.role === 'admin' ? 'admin' : 'customer',
    emailVerified: Boolean(r.email_verified),
    createdAt: new Date(r.created_at).toISOString(),
    orderCount: Number(r.order_count || 0),
    totalSpent: Number(r.total_spent || 0),
  }))
}

export async function getUserAddresses(userId: number): Promise<CustomerAddress[]> {
  const rows = await dbQuery<RowDataPacket[]>(
    'SELECT * FROM customer_addresses WHERE user_id = ? ORDER BY is_default DESC, id DESC',
    [userId]
  )
  return rows.map((r) => ({
    id: Number(r.id),
    userId: Number(r.user_id),
    label: String(r.label),
    fullName: String(r.full_name),
    phone: String(r.phone),
    line1: String(r.line1),
    line2: r.line2 ? String(r.line2) : null,
    city: String(r.city),
    state: String(r.state),
    postalCode: String(r.postal_code),
    country: String(r.country),
    isDefault: Boolean(r.is_default),
  }))
}

export async function createUserAddress(
  input: Omit<CustomerAddress, 'id'>
): Promise<CustomerAddress> {
  if (input.isDefault) {
    await dbExecute('UPDATE customer_addresses SET is_default = 0 WHERE user_id = ?', [
      input.userId,
    ])
  }
  const res = await dbExecute(
    `INSERT INTO customer_addresses (user_id, label, full_name, phone, line1, line2, city, state, postal_code, country, is_default)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
    [
      input.userId,
      input.label,
      input.fullName,
      input.phone,
      input.line1,
      input.line2,
      input.city,
      input.state,
      input.postalCode,
      input.country,
      input.isDefault ? 1 : 0,
    ]
  )
  return { ...input, id: res.insertId }
}

export async function deleteUserAddress(userId: number, addressId: number): Promise<boolean> {
  const res = await dbExecute('DELETE FROM customer_addresses WHERE id = ? AND user_id = ?', [
    addressId,
    userId,
  ])
  return res.affectedRows > 0
}

export async function getUserWishlistIds(userId: number): Promise<number[]> {
  const rows = await dbQuery<RowDataPacket[]>(
    'SELECT product_id FROM wishlists WHERE user_id = ?',
    [userId]
  )
  return rows.map((r) => Number(r.product_id))
}

export async function toggleUserWishlist(userId: number, productId: number): Promise<number[]> {
  const rows = await dbQuery<RowDataPacket[]>(
    'SELECT product_id FROM wishlists WHERE user_id = ? AND product_id = ?',
    [userId, productId]
  )
  if (rows.length > 0) {
    await dbExecute('DELETE FROM wishlists WHERE user_id = ? AND product_id = ?', [
      userId,
      productId,
    ])
  } else {
    await dbExecute('INSERT IGNORE INTO wishlists (user_id, product_id) VALUES (?, ?)', [
      userId,
      productId,
    ])
  }
  return getUserWishlistIds(userId)
}
