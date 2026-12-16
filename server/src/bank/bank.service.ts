import { BadRequestException, Injectable, NotFoundException } from '@nestjs/common'
import { DatabaseService, round2 } from '../database/database.service'
import { AuthService } from '../auth/auth.service'
import { AuthUser } from '../auth/auth.decorators'
import { LoanApplyDto, MoneyRequestDto, TransferDto, UpdateProfileDto } from './bank.dto'

const LOAN_SELECT = `SELECT id, principal, interest_rate AS "interestRate", term_months AS "termMonths", total_due AS "totalDue",
  amount_paid AS "amountPaid", round(total_due-amount_paid,2) AS "remaining", purpose, status, due_date AS "dueDate",
  paid_at AS "paidAt", early_payer AS "earlyPayer", decision_note AS "decisionNote", created_at AS "createdAt" FROM loans`

@Injectable()
export class BankService {
  constructor(private db: DatabaseService, private auth: AuthService) {}

  private async checkLimits(amount: number) {
    const s = await this.db.getSettings()
    if (amount < s.min_transaction || amount > s.max_transaction)
      throw new BadRequestException(`Amount must be between ${s.min_transaction} and ${s.max_transaction}`)
    return s
  }

  async updateProfile(userId: number, b: UpdateProfileDto) {
    const { rows } = await this.db.query(
      `UPDATE users SET full_name=COALESCE($1,full_name), org_name=COALESCE($2,org_name), phone=COALESCE($3,phone)
       WHERE id=$4 RETURNING *`, [b.fullName, b.orgName, b.phone, userId])
    return this.auth.publicUser(rows[0])
  }

  async account(userId: number) {
    const a = await this.db.getAccountOf(userId)
    return { accountNumber: a.account_number, balance: a.balance, createdAt: a.created_at }
  }

  /** Confirms who owns an account number (QR scan / transfer form). */
  async lookup(number: string) {
    const { rows } = await this.db.query(
      `SELECT a.account_number, COALESCE(u.org_name,u.full_name) AS holder FROM accounts a JOIN users u ON u.id=a.user_id
       WHERE a.account_number=upper($1) AND u.status='active'`, [number])
    if (!rows.length) throw new NotFoundException('Account not found')
    return { accountNumber: rows[0].account_number, holder: rows[0].holder }
  }

  async transactions(userId: number, q: Record<string, string>) {
    const a = await this.db.getAccountOf(userId)
    const p: any[] = [a.id]; const w = ['t.account_id=$1']
    if (q.type) { p.push(q.type); w.push(`t.type=$${p.length}`) }
    if (q.from) { p.push(q.from); w.push(`t.created_at >= $${p.length}`) }
    if (q.to) { p.push(q.to); w.push(`t.created_at < ($${p.length}::date + 1)`) }
    if (q.q) { p.push(`%${q.q}%`); const n = p.length; w.push(`(t.reference ILIKE $${n} OR t.note ILIKE $${n} OR u2.full_name ILIKE $${n} OR u2.org_name ILIKE $${n})`) }
    p.push(Math.min(Math.max(Number(q.limit) || 100, 1), 500))
    const { rows } = await this.db.query(
      `SELECT t.id, t.reference, t.type, t.amount, t.balance_after AS "balanceAfter", t.note, t.created_at AS "createdAt",
              a2.account_number AS "counterpartyAccount", COALESCE(u2.org_name,u2.full_name) AS "counterpartyName"
       FROM transactions t LEFT JOIN accounts a2 ON a2.id=t.counterparty_account_id LEFT JOIN users u2 ON u2.id=a2.user_id
       WHERE ${w.join(' AND ')} ORDER BY t.created_at DESC, t.id DESC LIMIT $${p.length}`, p)
    return rows
  }

  // Page by the immutable ledger ID so new entries cannot shift later pages.
  async historyPage(userId: number, before?: string) {
    if (before !== undefined && (typeof before !== 'string' || !/^[1-9][0-9]{0,9}$/.test(before) || Number(before) > 2147483647))
      throw new BadRequestException('Invalid transaction cursor.')
    const { rows } = await this.db.query(
      `SELECT t.id, t.reference, t.created_at AS "createdAt", t.type, t.amount,
              t.balance_after AS "balanceAfter", t.note,
              COALESCE(other.org_name,other.full_name) AS "counterpartyName"
       FROM transactions t JOIN accounts own ON own.id=t.account_id
       LEFT JOIN accounts dest ON dest.id=t.counterparty_account_id
       LEFT JOIN users other ON other.id=dest.user_id
       WHERE own.user_id=$1 AND ($2::integer IS NULL OR t.id < $2)
       ORDER BY t.id DESC LIMIT 501`, [userId,before ?? null])
    return { entries:rows.slice(0,500), next:rows.length > 500 ? rows[499].id : null }
  }

  async transfer(userId: number, b: TransferDto) {
    await this.checkLimits(b.amount)
    const sent = await this.db.tx(async (c) => {
      const me = await this.db.getAccountOf(userId, c)
      const to = (await c.query(
        `SELECT a.* FROM accounts a JOIN users u ON u.id=a.user_id WHERE a.account_number=upper($1) AND u.status='active'`,
        [b.toAccountNumber])).rows[0]
      if (!to) throw new NotFoundException('Recipient account not found')
      if (to.id === me.id) throw new BadRequestException('You cannot transfer to your own account')
      // lock both rows in a fixed order so opposite transfers can't deadlock
      await c.query('SELECT id FROM accounts WHERE id = ANY($1) ORDER BY id FOR UPDATE', [[me.id, to.id]])
      const out = await this.db.applyBalance(c, me.id, -b.amount, 'transfer_out', { counterparty: to.id, note: b.note })
      await this.db.applyBalance(c, to.id, b.amount, 'transfer_in', { counterparty: me.id, note: b.note })
      return out
    })
    return { reference: sent.reference, balance: sent.balance_after }
  }

  async createRequest(userId: number, kind: 'deposit' | 'withdrawal', b: MoneyRequestDto) {
    await this.checkLimits(b.amount)
    const a = await this.db.getAccountOf(userId)
    if (kind === 'withdrawal' && b.amount > a.balance) throw new BadRequestException('Insufficient balance')
    const { rows } = await this.db.query(
      'INSERT INTO requests(account_id,kind,amount,note) VALUES($1,$2,$3,$4) RETURNING id,kind,amount,status,created_at AS "createdAt"',
      [a.id, kind, b.amount, b.note || null])
    return rows[0]
  }

  async myRequests(userId: number) {
    const a = await this.db.getAccountOf(userId)
    return (await this.db.query(
      'SELECT id,kind,amount,note,status,created_at AS "createdAt",decided_at AS "decidedAt" FROM requests WHERE account_id=$1 ORDER BY id DESC', [a.id])).rows
  }

  async myLoans(userId: number) {
    return (await this.db.query(`${LOAN_SELECT} WHERE user_id=$1 ORDER BY id DESC`, [userId])).rows
  }

  async applyLoan(userId: number, b: LoanApplyDto) {
    const s = await this.db.getSettings()
    if (b.amount > s.max_loan_amount) throw new BadRequestException(`Maximum loan amount is ${s.max_loan_amount}`)
    const open = await this.db.query(`SELECT 1 FROM loans WHERE user_id=$1 AND status IN ('pending','approved')`, [userId])
    if (open.rowCount) throw new BadRequestException('You still have a pending or unpaid loan')
    const totalDue = round2(b.amount * (1 + (s.loan_interest_rate / 100) * (b.termMonths / 12))) // simple interest
    const { rows } = await this.db.query(
      `INSERT INTO loans(user_id,principal,interest_rate,term_months,total_due,purpose) VALUES($1,$2,$3,$4,$5,$6) RETURNING id`,
      [userId, b.amount, s.loan_interest_rate, b.termMonths, totalDue, b.purpose || null])
    return (await this.db.query(`${LOAN_SELECT} WHERE id=$1`, [rows[0].id])).rows[0]
  }

  async repay(user: AuthUser, loanId: number, amount: number) {
    const fullyPaid = await this.db.tx(async (c) => {
      const loan = (await c.query('SELECT * FROM loans WHERE id=$1 AND user_id=$2 FOR UPDATE', [loanId, user.id])).rows[0]
      if (!loan) throw new NotFoundException('Loan not found')
      if (loan.status !== 'approved') throw new BadRequestException('This loan is not open for repayment')
      const remaining = round2(loan.total_due - loan.amount_paid)
      if (amount > remaining) throw new BadRequestException(`Amount is more than the remaining balance (${remaining})`)
      const me = await this.db.getAccountOf(user.id, c)
      await this.db.applyBalance(c, me.id, -amount, 'loan_repayment', { note: `Loan #${loan.id} repayment` })
      const paid = round2(loan.amount_paid + amount)
      const done = paid >= loan.total_due
      await c.query('UPDATE loans SET amount_paid=$1, status=$2, paid_at=$3, early_payer=$4 WHERE id=$5',
        [paid, done ? 'paid' : 'approved', done ? new Date() : null, done && new Date() < new Date(loan.due_date), loan.id])
      return done
    })
    return { ok: true, fullyPaid }
  }
}
