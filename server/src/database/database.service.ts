import { BadRequestException, Injectable, OnModuleDestroy, OnModuleInit } from '@nestjs/common'
import { Pool, PoolClient, types } from 'pg'
import * as bcrypt from 'bcryptjs'
import * as crypto from 'node:crypto'
import * as fs from 'node:fs'
import * as path from 'node:path'

types.setTypeParser(1700, (v) => parseFloat(v)) // NUMERIC -> JS number

export const round2 = (n: number) => Math.round((n + Number.EPSILON) * 100) / 100

@Injectable()
export class DatabaseService implements OnModuleInit, OnModuleDestroy {
readonly pool = new Pool({
    connectionString: process.env.DATABASE_URL,
    ssl: process.env.DATABASE_SSL === 'true' ? { rejectUnauthorized: false } : undefined,
  })
  query(sql: string, params?: any[], c: Pool | PoolClient = this.pool) {
    return c.query(sql, params)
  }

  /** Runs fn inside a DB transaction; rolls back on any error. */
  async tx<T>(fn: (c: PoolClient) => Promise<T>): Promise<T> {
    const c = await this.pool.connect()
    try {
      await c.query('BEGIN')
      const out = await fn(c)
      await c.query('COMMIT')
      return out
    } catch (e) {
      await c.query('ROLLBACK')
      throw e
    } finally {
      c.release()
    }
  }

  async audit(c: Pool | PoolClient | null, actorId: number, action: string, detail: object = {}) {
    await (c || this.pool).query('INSERT INTO audit_log(actor_id,action,detail) VALUES($1,$2,$3)', [actorId, action, detail])
  }

  async getSettings(c: Pool | PoolClient = this.pool) {
    const { rows } = await c.query('SELECT key,value FROM settings')
    const s = Object.fromEntries(rows.map((r) => [r.key, r.value]))
    return {
      loan_interest_rate: Number(s.loan_interest_rate),
      max_loan_amount: Number(s.max_loan_amount),
      min_transaction: Number(s.min_transaction),
      max_transaction: Number(s.max_transaction),
    }
  }

  async getAccountOf(userId: number, c: Pool | PoolClient = this.pool) {
    return (await c.query('SELECT * FROM accounts WHERE user_id=$1', [userId])).rows[0]
  }

  async ensureAccount(c: Pool | PoolClient, userId: number) {
    await c.query(
      `INSERT INTO accounts(user_id,account_number)
       VALUES($1, 'BCSU-' || nextval('account_number_seq')) ON CONFLICT (user_id) DO NOTHING`, [userId])
  }

  /** Create a user (+ bank account unless admin) inside the caller's transaction. */
  async createUser(c: PoolClient, u: { role: string; fullName: string; orgName?: string; email: string; phone?: string; password: string; status: string }) {
    const hash = await bcrypt.hash(u.password, 10)
    const r = await c.query(
      `INSERT INTO users(role,full_name,org_name,email,phone,password_hash,status)
       VALUES($1,$2,$3,lower($4),$5,$6,$7) RETURNING id`,
      [u.role, u.fullName, u.orgName || null, u.email, u.phone || null, hash, u.status])
    if (u.role !== 'admin' && u.status !== 'pending') await this.ensureAccount(c, r.rows[0].id)
    return r.rows[0].id as number
  }

  /** Change a balance atomically and write the ledger row. delta < 0 = debit. */
  async applyBalance(c: PoolClient, accountId: number, delta: number, type: string, opts: { counterparty?: number | null; note?: string | null } = {}) {
    const r = await c.query(
      'UPDATE accounts SET balance = balance + $1 WHERE id = $2 AND balance + $1 >= 0 RETURNING balance', [delta, accountId])
    if (!r.rowCount) throw new BadRequestException('Insufficient balance')
    const t = await c.query(
      `INSERT INTO transactions(reference,account_id,type,amount,balance_after,counterparty_account_id,note)
       VALUES($1,$2,$3,$4,$5,$6,$7) RETURNING *`,
      ['TXN-' + crypto.randomBytes(5).toString('hex').toUpperCase(), accountId, type, Math.abs(delta), r.rows[0].balance, opts.counterparty ?? null, opts.note ?? null])
    return t.rows[0]
  }

  async onModuleInit() {
    await this.pool.query(fs.readFileSync(path.join(__dirname, '..', '..', 'sql', 'schema.sql'), 'utf8'))
    const { ADMIN_EMAIL: email, ADMIN_PASSWORD: password } = process.env
    if (email && password) {
      const exists = await this.pool.query(`SELECT 1 FROM users WHERE role='admin' LIMIT 1`)
      if (!exists.rowCount) {
        await this.tx((c) => this.createUser(c, { role: 'admin', fullName: 'System Administrator', email, password, status: 'active' }))
        console.log(`Seeded admin account: ${email}`)
      }
    }
  }

  async onModuleDestroy() {
    await this.pool.end()
  }
}
