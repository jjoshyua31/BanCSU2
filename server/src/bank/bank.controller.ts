import { Body, Controller, Get, Header, Param, ParseIntPipe, Patch, Post, Query } from '@nestjs/common'
import { BankService } from './bank.service'
import { ActiveOnly, AuthUser, CurrentUser } from '../auth/auth.decorators'
import { PinService } from './pin.service'
import { PinDto, WithdrawalDto, LoanApplyDto, MoneyRequestDto, RepayDto, TransferDto, UpdateProfileDto } from './bank.dto'

@Controller()
export class BankController {
  constructor(private bank: BankService, private pins: PinService) {}

  @ActiveOnly() @Get('pin') pinStatus(@CurrentUser() u:AuthUser) { return this.pins.status(u.id) }
  @ActiveOnly() @Post('pin') setupPin(@CurrentUser() u:AuthUser, @Body() b:PinDto) { return this.pins.setup(u.id,b.pin) }

  @Patch('profile') profile(@CurrentUser() u: AuthUser, @Body() b: UpdateProfileDto) { return this.bank.updateProfile(u.id, b) }

  @ActiveOnly() @Get('account') account(@CurrentUser() u: AuthUser) { return this.bank.account(u.id) }
  @ActiveOnly() @Get('accounts/lookup/:number') lookup(@Param('number') n: string) { return this.bank.lookup(n) }
  @ActiveOnly() @Get('transactions/export') @Header('Cache-Control', 'private, no-store')
  historyPage(@CurrentUser() u: AuthUser, @Query('before') before?: string) {
    return this.bank.historyPage(u.id, before)
  }
  @ActiveOnly() @Get('transactions') transactions(@CurrentUser() u: AuthUser, @Query() q: Record<string, string>) { return this.bank.transactions(u.id, q) }

  @ActiveOnly() @Post('transfers') async transfer(@CurrentUser() u: AuthUser, @Body() b: TransferDto) { await this.pins.check(u.id,b.pin); return this.bank.transfer(u.id, b) }
  @ActiveOnly() @Post('deposits') deposit(@CurrentUser() u: AuthUser, @Body() b: MoneyRequestDto) { return this.bank.createRequest(u.id, 'deposit', b) }
  @ActiveOnly() @Post('withdrawals') async withdraw(@CurrentUser() u: AuthUser, @Body() b: WithdrawalDto) { await this.pins.check(u.id,b.pin); return this.bank.createRequest(u.id, 'withdrawal', b) }
  @ActiveOnly() @Get('requests') requests(@CurrentUser() u: AuthUser) { return this.bank.myRequests(u.id) }

  @ActiveOnly() @Get('loans') loans(@CurrentUser() u: AuthUser) { return this.bank.myLoans(u.id) }
  @ActiveOnly() @Post('loans') apply(@CurrentUser() u: AuthUser, @Body() b: LoanApplyDto) { return this.bank.applyLoan(u.id, b) }
  @ActiveOnly() @Post('loans/:id/repay')
  async repay(@CurrentUser() u: AuthUser, @Param('id', ParseIntPipe) id: number, @Body() b: RepayDto) { await this.pins.check(u.id,b.pin); return this.bank.repay(u, id, b.amount) }
}
