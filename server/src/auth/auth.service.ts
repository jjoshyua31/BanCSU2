import { BadRequestException, ConflictException, ForbiddenException, Injectable, UnauthorizedException } from '@nestjs/common'
import { JwtService } from '@nestjs/jwt'
import { googleProfile } from './google'
import * as bcrypt from 'bcryptjs'
import { DatabaseService } from '../database/database.service'
import { GoogleDto, ChangePasswordDto, LoginDto, RegisterDto } from './auth.dto'

@Injectable()
export class AuthService {
  constructor(private db: DatabaseService, private jwt: JwtService) {}

  async publicUser(u: any) {
    const a = await this.db.getAccountOf(u.id)
    return {
      id: u.id, role: u.role, fullName: u.full_name, orgName: u.org_name, email: u.email, phone: u.phone, status: u.status,
      account: a ? { accountNumber: a.account_number, balance: a.balance } : null,
    }
  }

  private async session(u: any) {
    return { token: await this.jwt.signAsync({ sub: u.id, role: u.role }), user: await this.publicUser(u) }
  }

  async google(b: GoogleDto) {
    const { uid, name, email } = await googleProfile(b.accessToken)
    const u = await this.db.tx(async c => {
      // Only registration may insert. Never attach a Google identity by matching email.
      if (b.intent === 'register') {
        await c.query(
          `INSERT INTO users(role,full_name,email,password_hash,status,supabase_uid)
           VALUES ('member',$1,$2,'!google-only','pending',$3) ON CONFLICT DO NOTHING`,
          [name, email, uid])
      }
      return (await c.query('SELECT * FROM users WHERE supabase_uid=$1', [uid])).rows[0]
    })
    if (!u) throw new ConflictException(b.intent === 'login'
      ? 'No linked membership. Register first or use your original login method.'
      : 'This email already has an account. Use your original login method.')
    if (u.role !== 'member' || u.email.toLowerCase() !== email)
      throw new ForbiddenException('Contact an administrator to review your membership.')
    if (u.status === 'pending') return { status: 'pending', fullName: u.full_name, email: u.email }
    if (u.status !== 'active') throw new ForbiddenException('Membership is rejected or suspended. Contact an administrator.')
    return this.session(u)
  }

  async register(b: RegisterDto) {
    const type = b.accountType || 'member'
    if (type === 'organization' && !b.orgName) throw new BadRequestException('orgName: organization name is required')
    const dup = await this.db.query('SELECT 1 FROM users WHERE email=lower($1)', [b.email])
    if (dup.rowCount) throw new ConflictException('That email is already registered')
    await this.db.tx((c) => this.db.createUser(c, {
      role: type, fullName: b.fullName, orgName: b.orgName, email: b.email, phone: b.phone, password: b.password,
      status: 'pending',
    }))
    return { status: 'pending' }
  }

  async login(b: LoginDto) {
    const u = (await this.db.query('SELECT * FROM users WHERE email=lower($1)', [b.email])).rows[0]
    if (!u || u.supabase_uid || !(await bcrypt.compare(b.password, u.password_hash))) throw new UnauthorizedException('Incorrect email or password')
    if (u.status !== 'active') throw new ForbiddenException(u.status === 'pending' ? 'Waiting for administrator approval.' : 'Account is not active.')
    return this.session(u)
  }

  async changePassword(userId: number, b: ChangePasswordDto) {
    const u = (await this.db.query('SELECT password_hash FROM users WHERE id=$1', [userId])).rows[0]
    if (!(await bcrypt.compare(b.currentPassword, u.password_hash))) throw new BadRequestException('Current password is incorrect')
    await this.db.query('UPDATE users SET password_hash=$1 WHERE id=$2', [await bcrypt.hash(b.newPassword, 10), userId])
    return { ok: true }
  }
}
