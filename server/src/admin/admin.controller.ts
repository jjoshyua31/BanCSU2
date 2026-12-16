import { Body, Controller, Get, Param, ParseIntPipe, Patch, Post, Put, Query, Res } from '@nestjs/common'
import type { Response } from 'express'
import { AdminService } from './admin.service'
import { AuthUser, CurrentUser, Roles } from '../auth/auth.decorators'
import { DecisionDto, SettingsDto, UpdateUserDto } from './admin.dto'

/** Returns JSON, or a CSV download when ?format=csv */
function out(rows: any[], format: string | undefined, name: string, res: Response) {
  if (format !== 'csv') return rows
  const cols = rows.length ? Object.keys(rows[0]) : []
  const esc = (v: any) => (v == null ? '' : `"${(v instanceof Date ? v.toISOString() : String(v)).replace(/"/g, '""')}"`)
  res.set({ 'Content-Type': 'text/csv', 'Content-Disposition': `attachment; filename="${name}.csv"` })
  return [cols.join(','), ...rows.map((r) => cols.map((c) => esc(r[c])).join(','))].join('\n')
}

@Roles('admin')
@Controller('admin')
export class AdminController {
  constructor(private admin: AdminService) {}

  @Get('members/pending') pendingMembers() { return this.admin.pendingMembers() }
  @Post('members/:id/decision')
  decideMember(@CurrentUser() a: AuthUser, @Param('id', ParseIntPipe) id: number, @Body() d: DecisionDto) {
    return this.admin.decideMember(a, id, d)
  }

  @Get('overview') overview() { return this.admin.overview() }

  @Get('organizations') orgs(@Query('status') s?: string) { return this.admin.organizations(s) }
  @Post('organizations/:id/decision')
  decideOrg(@CurrentUser() a: AuthUser, @Param('id', ParseIntPipe) id: number, @Body() d: DecisionDto) { return this.admin.decideOrganization(a, id, d) }

  @Get('loans') loans(@Query('status') s?: string) { return this.admin.loans(s) }
  @Post('loans/:id/decision')
  decideLoan(@CurrentUser() a: AuthUser, @Param('id', ParseIntPipe) id: number, @Body() d: DecisionDto) { return this.admin.decideLoan(a, id, d) }

  @Get('requests') requests(@Query('status') s?: string, @Query('kind') k?: string) { return this.admin.requests(s, k) }
  @Post('requests/:id/decision')
  decideRequest(@CurrentUser() a: AuthUser, @Param('id', ParseIntPipe) id: number, @Body() d: DecisionDto) { return this.admin.decideRequest(a, id, d) }

  @Get('users') users(@Query('role') r?: string, @Query('q') q?: string) { return this.admin.users(r, q) }
  @Patch('users/:id')
  updateUser(@CurrentUser() a: AuthUser, @Param('id', ParseIntPipe) id: number, @Body() b: UpdateUserDto) { return this.admin.updateUser(a, id, b) }

  @Get('reports/transactions')
  async txReport(@Query() q: Record<string, string>, @Res({ passthrough: true }) res: Response) {
    return out(await this.admin.transactionsReport(q), q.format, 'transactions-report', res)
  }
  @Get('reports/loans')
  async loanReport(@Query('format') f: string, @Res({ passthrough: true }) res: Response) {
    return out(await this.admin.loansReport(), f, 'loans-report', res)
  }
  @Get('reports/early-payers')
  async earlyReport(@Query('format') f: string, @Res({ passthrough: true }) res: Response) {
    return out(await this.admin.earlyPayersReport(), f, 'early-payers', res)
  }
  @Get('analytics/early-payers') analytics() { return this.admin.earlyPayerAnalytics() }

  @Get('settings') settings() { return this.admin.getSettings() }
  @Put('settings') saveSettings(@CurrentUser() a: AuthUser, @Body() b: SettingsDto) { return this.admin.updateSettings(a, b) }

  @Get('audit') audit(@Query('limit') l?: string) { return this.admin.audit(l) }
}
