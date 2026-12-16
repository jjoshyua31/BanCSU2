import { BadRequestException, Injectable, NotFoundException } from '@nestjs/common'
import { DatabaseService } from '../database/database.service'
import { AuthUser } from '../auth/auth.decorators'
import { DecisionDto, SettingsDto, UpdateUserDto } from './admin.dto'

const EARLY_PAYERS = `
  SELECT l.id AS "loanId", COALESCE(u.org_name,u.full_name) AS borrower, u.email, l.principal, l.total_due AS "totalDue",
         l.paid_at AS "paidAt", l.due_date AS "dueDate", (l.due_date::date - l.paid_at::date) AS "daysEarly"
  FROM loans l JOIN users u ON u.id=l.user_id WHERE l.early_payer ORDER BY l.paid_at DESC`

@Injectable()
export class AdminService {
  constructor(private db: DatabaseService) {}
  private rows = async (sql: string, p: any[] = []) => (await this.db.query(sql, p)).rows

  pendingMembers() {
    return this.rows(`SELECT id,full_name AS "fullName",email,created_at AS "createdAt",
      (supabase_uid IS NOT NULL) AS google FROM users
      WHERE role='member' AND status='pending' ORDER BY created_at,id`)
  }

  async decideMember(admin: AuthUser, id: number, d: DecisionDto) {
    return this.db.tx(async c => {
      const status = d.decision === 'approve' ? 'active' : 'rejected'
      const result = await c.query(`UPDATE users SET status=$1
        WHERE id=$2 AND role='member' AND status='pending' RETURNING id`, [status,id])
      if (!result.rowCount) throw new BadRequestException('No pending application. Refresh the list.')
      if (status === 'active') await this.db.ensureAccount(c,id)
      await this.db.audit(c,admin.id,`member.${d.decision}`,{ userId:id })
      return { status }
    })
  }

  async overview() {
    const [users, orgs, money, pending, recent] = await Promise.all([
      this.rows(`SELECT count(*)::int AS n FROM users WHERE role='member'`),
      this.rows(`SELECT count(*)::int AS n FROM users WHERE role='organization'`),
      this.rows(`SELECT COALESCE(sum(balance),0) AS total FROM accounts`),
      this.rows(`SELECT (SELECT count(*) FROM requests WHERE status='pending')::int AS requests,
                        (SELECT count(*) FROM loans WHERE status='pending')::int AS loans,
                        (SELECT count(*) FROM users WHERE role='organization' AND status='pending')::int AS organizations`),
      this.rows(`SELECT t.reference, t.type, t.amount, t.created_at AS "createdAt", COALESCE(u.org_name,u.full_name) AS holder
                 FROM transactions t JOIN accounts a ON a.id=t.account_id JOIN users u ON u.id=a.user_id ORDER BY t.id DESC LIMIT 10`),
    ])
    return { members: users[0].n, organizations: orgs[0].n, totalDeposits: money[0].total, pending: pending[0], recentTransactions: recent }
  }

  organizations(status?: string) {
    return this.rows(
      `SELECT u.id, u.org_name AS "orgName", u.full_name AS "contactName", u.email, u.phone, u.status,
              a.account_number AS "accountNumber", a.balance, u.created_at AS "createdAt"
       FROM users u LEFT JOIN accounts a ON a.user_id=u.id WHERE u.role='organization' AND ($1::text IS NULL OR u.status=$1) ORDER BY u.id DESC`,
      [status || null])
  }

  async decideOrganization(admin: AuthUser, id: number, d: DecisionDto) {
    const status = d.decision === 'approve' ? 'active' : 'rejected'
    return this.db.tx(async c => {
      const r = await c.query(`UPDATE users SET status=$1 WHERE id=$2 AND role='organization'
        AND status='pending' RETURNING id`, [status, id])
      if (!r.rowCount) throw new BadRequestException('No pending organization. Refresh the list.')
      if (status === 'active') await this.db.ensureAccount(c, id)
      await this.db.audit(c, admin.id, `organization.${d.decision}`, { userId: id })
      return { ok: true, status }
    })
  }

  loans(status?: string) {
    return this.rows(
      `SELECT l.id, COALESCE(u.org_name,u.full_name) AS borrower, u.email, l.principal, l.interest_rate AS "interestRate",
              l.term_months AS "termMonths", l.total_due AS "totalDue", l.amount_paid AS "amountPaid", l.purpose, l.status,
              l.due_date AS "dueDate", l.paid_at AS "paidAt", l.early_payer AS "earlyPayer", l.created_at AS "createdAt"
       FROM loans l JOIN users u ON u.id=l.user_id WHERE ($1::text IS NULL OR l.status=$1) ORDER BY l.id DESC`, [status || null])
  }

  async decideLoan(admin: AuthUser, id: number, d: DecisionDto) {
    await this.db.tx(async (c) => {
      const loan = (await c.query('SELECT * FROM loans WHERE id=$1 FOR UPDATE', [id])).rows[0]
      if (!loan) throw new NotFoundException('Loan not found')
      if (loan.status !== 'pending') throw new BadRequestException('This loan was already decided')
      if (d.decision === 'approve') {
        const acct = (await c.query('SELECT id FROM accounts WHERE user_id=$1 FOR UPDATE', [loan.user_id])).rows[0]
        await this.db.applyBalance(c, acct.id, loan.principal, 'loan_disbursement', { note: `Loan #${loan.id} released` })
        await c.query(`UPDATE loans SET status='approved', due_date = now() + make_interval(months => term_months),
                       decided_by=$1, decided_at=now(), decision_note=$2 WHERE id=$3`, [admin.id, d.note || null, id])
      } else {
        await c.query(`UPDATE loans SET status='rejected', decided_by=$1, decided_at=now(), decision_note=$2 WHERE id=$3`, [admin.id, d.note || null, id])
      }
      await this.db.audit(c, admin.id, `loan.${d.decision}`, { loanId: id })
    })
    return { ok: true }
  }

  requests(status?: string, kind?: string) {
    return this.rows(
      `SELECT q.id, q.kind, q.amount, q.note, q.status, q.created_at AS "createdAt", COALESCE(u.org_name,u.full_name) AS holder,
              a.account_number AS "accountNumber", a.balance AS "currentBalance"
       FROM requests q JOIN accounts a ON a.id=q.account_id JOIN users u ON u.id=a.user_id
       WHERE ($1::text IS NULL OR q.status=$1) AND ($2::text IS NULL OR q.kind=$2) ORDER BY q.id DESC`, [status || null, kind || null])
  }

  async decideRequest(admin: AuthUser, id: number, d: DecisionDto) {
    await this.db.tx(async (c) => {
      const q = (await c.query('SELECT * FROM requests WHERE id=$1 FOR UPDATE', [id])).rows[0]
      if (!q) throw new NotFoundException('Request not found')
      if (q.status !== 'pending') throw new BadRequestException('This request was already decided')
      if (d.decision === 'approve') {
        await c.query('SELECT id FROM accounts WHERE id=$1 FOR UPDATE', [q.account_id])
        await this.db.applyBalance(c, q.account_id, q.kind === 'deposit' ? q.amount : -q.amount, q.kind, { note: q.note })
      }
      await c.query('UPDATE requests SET status=$1, decided_by=$2, decided_at=now() WHERE id=$3',
        [d.decision === 'approve' ? 'approved' : 'rejected', admin.id, id])
      await this.db.audit(c, admin.id, `request.${d.decision}`, { requestId: id, kind: q.kind, amount: q.amount })
    })
    return { ok: true }
  }

  users(role?: string, q?: string) {
    return this.rows(
      `SELECT u.id, u.role, u.full_name AS "fullName", u.org_name AS "orgName", u.email, u.phone, u.status,
              a.account_number AS "accountNumber", a.balance, u.created_at AS "createdAt"
       FROM users u LEFT JOIN accounts a ON a.user_id=u.id
       WHERE ($1::text IS NULL OR u.role=$1) AND ($2::text IS NULL OR u.full_name ILIKE $2 OR u.email ILIKE $2 OR u.org_name ILIKE $2)
       ORDER BY u.id DESC`, [role || null, q ? `%${q}%` : null])
  }

  async updateUser(admin: AuthUser, id: number, b: UpdateUserDto) {
    if (id === admin.id) throw new BadRequestException('You cannot change your own role or status')
    const { rows } = await this.db.query(
      `UPDATE users SET role=COALESCE($1,role), status=COALESCE($2,status) WHERE id=$3
       AND status NOT IN ('pending','rejected')
       AND (supabase_uid IS NULL OR COALESCE($1,role)='member') RETURNING id,role,status`, [b.role, b.status, id])
    if (!rows.length) throw new NotFoundException('User not found')
    if (rows[0].role !== 'admin') await this.db.ensureAccount(this.db.pool, rows[0].id)
    await this.db.audit(null, admin.id, 'user.update', { userId: id, ...b })
    return rows[0]
  }

  transactionsReport(q: Record<string, string>) {
    const p: any[] = []; const w = ['TRUE']
    if (q.type) { p.push(q.type); w.push(`t.type=$${p.length}`) }
    if (q.from) { p.push(q.from); w.push(`t.created_at >= $${p.length}`) }
    if (q.to) { p.push(q.to); w.push(`t.created_at < ($${p.length}::date + 1)`) }
    return this.rows(
      `SELECT t.reference, t.created_at AS date, t.type, t.amount, a.account_number AS account, COALESCE(u.org_name,u.full_name) AS holder, t.note
       FROM transactions t JOIN accounts a ON a.id=t.account_id JOIN users u ON u.id=a.user_id
       WHERE ${w.join(' AND ')} ORDER BY t.id DESC LIMIT 5000`, p)
  }

  loansReport() {
    return this.rows(`SELECT l.id, COALESCE(u.org_name,u.full_name) AS borrower, l.principal, l.total_due, l.amount_paid, l.status, l.due_date, l.paid_at, l.early_payer
                      FROM loans l JOIN users u ON u.id=l.user_id ORDER BY l.id DESC`)
  }

  earlyPayersReport() { return this.rows(EARLY_PAYERS) }

  async earlyPayerAnalytics() {
    const [list, trend, totals] = await Promise.all([
      this.rows(EARLY_PAYERS),
      this.rows(`SELECT to_char(date_trunc('month', paid_at),'YYYY-MM') AS month, count(*)::int AS "earlyPayers"
                 FROM loans WHERE early_payer GROUP BY 1 ORDER BY 1`),
      this.rows(`SELECT count(*) FILTER (WHERE status='paid')::int AS "paidLoans", count(*) FILTER (WHERE early_payer)::int AS "earlyPaidLoans" FROM loans`),
    ])
    const t = totals[0]
    return { ...t, earlyRate: t.paidLoans ? Math.round((t.earlyPaidLoans / t.paidLoans) * 100) : 0, trend, earlyPayers: list }
  }

  getSettings() { return this.db.getSettings() }

  async updateSettings(admin: AuthUser, b: SettingsDto) {
    await this.db.tx(async (c) => {
      for (const [k, v] of Object.entries(b))
        if (v !== undefined) await c.query('INSERT INTO settings(key,value) VALUES($1,$2) ON CONFLICT (key) DO UPDATE SET value=$2', [k, String(v)])
      await this.db.audit(c, admin.id, 'settings.update', b)
    })
    return this.db.getSettings()
  }

  audit(limit?: string) {
    return this.rows(
      `SELECT l.id, l.action, l.detail, l.created_at AS "createdAt", u.email AS actor
       FROM audit_log l LEFT JOIN users u ON u.id=l.actor_id ORDER BY l.id DESC LIMIT $1`, [Math.min(Number(limit) || 200, 1000)])
  }
}
