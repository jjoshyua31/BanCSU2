import { createParamDecorator, ExecutionContext, SetMetadata } from '@nestjs/common'

export const IS_PUBLIC = 'isPublic'
export const ROLES = 'roles'
export const ACTIVE_ONLY = 'activeOnly'

/** No login needed. */
export const Public = () => SetMetadata(IS_PUBLIC, true)
/** Only these roles may call it. */
export const Roles = (...roles: string[]) => SetMetadata(ROLES, roles)
/** Needs an approved (active) member/organization account, i.e. one that has a bank account. */
export const ActiveOnly = () => SetMetadata(ACTIVE_ONLY, true)

export interface AuthUser { id: number; role: string; full_name: string; org_name: string | null; email: string; phone: string | null; status: string }
export const CurrentUser = createParamDecorator((_d: unknown, ctx: ExecutionContext): AuthUser => ctx.switchToHttp().getRequest().user)
