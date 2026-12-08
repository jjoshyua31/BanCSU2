import { CanActivate, ExecutionContext, ForbiddenException, Injectable, UnauthorizedException } from '@nestjs/common'
import { Reflector } from '@nestjs/core'
import { JwtService } from '@nestjs/jwt'
import { DatabaseService } from '../database/database.service'
import { ACTIVE_ONLY, IS_PUBLIC, ROLES } from './auth.decorators'

/** Global guard: checks the token, reloads the user from the DB (suspensions apply instantly), then checks role/status. */
@Injectable()
export class AuthGuard implements CanActivate {
  constructor(private reflector: Reflector, private jwt: JwtService, private db: DatabaseService) {}

  async canActivate(ctx: ExecutionContext) {
    const targets = [ctx.getHandler(), ctx.getClass()]
    if (this.reflector.getAllAndOverride<boolean>(IS_PUBLIC, targets)) return true

    const req = ctx.switchToHttp().getRequest()
    const h: string = req.headers.authorization || ''
    if (!h.startsWith('Bearer ')) throw new UnauthorizedException('Not logged in')
    let payload: { sub: number }
    try { payload = await this.jwt.verifyAsync(h.slice(7)) } catch { throw new UnauthorizedException('Session expired, please log in again') }

    const { rows } = await this.db.query('SELECT id,role,full_name,org_name,email,phone,status FROM users WHERE id=$1', [payload.sub])
    if (!rows.length) throw new UnauthorizedException('Account no longer exists')
    const user = rows[0]
    if (user.status === 'suspended') throw new ForbiddenException('Your account is suspended')

    const roles = this.reflector.getAllAndOverride<string[]>(ROLES, targets)
    if (roles && !roles.includes(user.role)) throw new ForbiddenException('You do not have access to this')

    if (this.reflector.getAllAndOverride<boolean>(ACTIVE_ONLY, targets)) {
      if (user.role === 'admin') throw new ForbiddenException('Administrators do not have a bank account')
      if (user.status !== 'active')
        throw new ForbiddenException(user.status === 'pending' ? 'Your account is still waiting for admin approval' : 'Your account is not active')
    }
    req.user = user
    return true
  }
}
