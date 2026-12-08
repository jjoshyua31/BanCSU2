import { BadRequestException, ConflictException, ForbiddenException, Injectable, UnauthorizedException } from '@nestjs/common'
import { JwtService } from '@nestjs/jwt'
import * as bcrypt from 'bcryptjs'
import { DatabaseService } from '../database/database.service'
import { ChangePasswordDto, LoginDto, RegisterDto } from './auth.dto'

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

  async register(b: RegisterDto) {
    const type = b.accountType || 'member'
    if (type === 'organization' && !b.orgName) throw new BadRequestException('orgName: organization name is required')
    const dup = await this.db.query('SELECT 1 FROM users WHERE email=lower($1)', [b.email])
    if (dup.rowCount) throw new ConflictException('That email is already registered')
    const id = await this.db.tx((c) => this.db.createUser(c, {
      role: type, fullName: b.fullName, orgName: b.orgName, email: b.email, phone: b.phone, password: b.password,
      status: type === 'organization' ? 'pending' : 'active', // organizations need admin approval
    }))
    const u = (await this.db.query('SELECT * FROM users WHERE id=$1', [id])).rows[0]
    return this.session(u)
  }

  async login(b: LoginDto) {
    const u = (await this.db.query('SELECT * FROM users WHERE email=lower($1)', [b.email])).rows[0]
    if (!u || !(await bcrypt.compare(b.password, u.password_hash))) throw new UnauthorizedException('Incorrect email or password')
    if (u.status === 'suspended') throw new ForbiddenException('Your account is suspended')
    return this.session(u)
  }

  async changePassword(userId: number, b: ChangePasswordDto) {
    const u = (await this.db.query('SELECT password_hash FROM users WHERE id=$1', [userId])).rows[0]
    if (!(await bcrypt.compare(b.currentPassword, u.password_hash))) throw new BadRequestException('Current password is incorrect')
    await this.db.query('UPDATE users SET password_hash=$1 WHERE id=$2', [await bcrypt.hash(b.newPassword, 10), userId])
    return { ok: true }
  }
}
