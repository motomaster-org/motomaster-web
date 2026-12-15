import fs from 'node:fs'
import mysql from 'mysql2/promise'
import type { Pool, PoolConnection, RowDataPacket, ResultSetHeader } from 'mysql2/promise'

declare global {
  var __motoMasterMysqlPool: Pool | undefined
  var __motoMasterMysqlPoolKey: string | undefined
}

export function isMySqlConfigured(): boolean {
  return Boolean(
    process.env.DATABASE_URL?.trim() ||
      (process.env.DB_HOST?.trim() && process.env.DB_USER?.trim() && process.env.DB_NAME?.trim())
  )
}

function resolveSslConfig(host?: string) {
  const sslEnabled =
    process.env.DB_SSL === 'true' || Boolean(host && host.toLowerCase().includes('tidbcloud.com'))
  if (!sslEnabled) return undefined

  const caPath = process.env.DB_SSL_CA?.trim()
  const rejectUnauthorized = process.env.DB_SSL_REJECT_UNAUTHORIZED !== 'false'

  return {
    minVersion: 'TLSv1.2' as const,
    rejectUnauthorized,
    ...(caPath && fs.existsSync(caPath) ? { ca: fs.readFileSync(caPath, 'utf8') } : {}),
  }
}

function createPoolInstance(): Pool {
  const connectionUrl = process.env.DATABASE_URL?.trim()
  if (connectionUrl) {
    let host: string | undefined
    try {
      host = new URL(connectionUrl).hostname
    } catch {
      host = undefined
    }
    return mysql.createPool({
      uri: connectionUrl,
      ssl: resolveSslConfig(host),
      waitForConnections: true,
      connectionLimit: 10,
      queueLimit: 0,
      enableKeepAlive: true,
      keepAliveInitialDelay: 10000,
      decimalNumbers: true,
      timezone: 'Z',
    })
  }

  const host = process.env.DB_HOST?.trim() || '127.0.0.1'
  return mysql.createPool({
    host,
    port: Number(process.env.DB_PORT || 3306),
    user: process.env.DB_USER?.trim() || 'root',
    password: process.env.DB_PASSWORD || '',
    database: process.env.DB_NAME?.trim() || 'motomaster',
    ssl: resolveSslConfig(host),
    waitForConnections: true,
    connectionLimit: 10,
    queueLimit: 0,
    enableKeepAlive: true,
    keepAliveInitialDelay: 10000,
    decimalNumbers: true,
    timezone: 'Z',
  })
}

function getPoolConfigKey(): string {
  return JSON.stringify([
    process.env.DATABASE_URL?.trim() || '',
    process.env.DB_HOST?.trim() || '',
    process.env.DB_PORT || '',
    process.env.DB_USER?.trim() || '',
    process.env.DB_NAME?.trim() || '',
    process.env.DB_SSL || '',
  ])
}

export function getMysqlPool(): Pool {
  if (!isMySqlConfigured()) {
    throw new Error('MySQL is not configured. Set DATABASE_URL or DB_HOST/DB_USER/DB_NAME.')
  }
  const key = getPoolConfigKey()
  if (!globalThis.__motoMasterMysqlPool || globalThis.__motoMasterMysqlPoolKey !== key) {
    if (globalThis.__motoMasterMysqlPool) {
      const oldPool = globalThis.__motoMasterMysqlPool
      void oldPool.end().catch(() => {})
    }
    globalThis.__motoMasterMysqlPool = createPoolInstance()
    globalThis.__motoMasterMysqlPoolKey = key
  }
  return globalThis.__motoMasterMysqlPool
}

type SqlParam = string | number | boolean | null | Date

export async function dbQuery<T extends RowDataPacket[]>(
  sql: string,
  params: SqlParam[] = []
): Promise<T> {
  const pool = getMysqlPool()
  const [rows] = await pool.query<T>(sql, params)
  return rows
}

export async function dbExecute(
  sql: string,
  params: SqlParam[] = []
): Promise<ResultSetHeader> {
  const pool = getMysqlPool()
  const [result] = await pool.execute<ResultSetHeader>(sql, params)
  return result
}

export async function withTransaction<T>(
  fn: (conn: PoolConnection) => Promise<T>
): Promise<T> {
  const pool = getMysqlPool()
  const conn = await pool.getConnection()
  try {
    await conn.beginTransaction()
    const result = await fn(conn)
    await conn.commit()
    return result
  } catch (error) {
    await conn.rollback()
    throw error
  } finally {
    conn.release()
  }
}

