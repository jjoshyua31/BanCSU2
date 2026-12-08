import { Body, Controller, Get, Param, ParseIntPipe, Patch, Post, Query } from '@nestjs/common'
import { BankService } from './bank.service'
import { ActiveOnly, AuthUser, CurrentUser } from '../auth/auth.decorators'
import { LoanApplyDto, MoneyRequestDto, RepayDto, TransferDto, UpdateProfileDto } from './bank.dto'

@Controller()
export class BankController {
  constructor(private bank: BankService) {}

  @Patch('profile') profile(@CurrentUser() u: AuthUser, @Body() b: UpdateProfileDto) { return this.bank.updateProfile(u.id, b) }

  @ActiveOnly() @Get('account') account(@CurrentUser() u: AuthUser) { return this.bank.account(u.id) }
  @ActiveOnly() @Get('accounts/lookup/:number') lookup(@Param('number') n: string) { return this.bank.lookup(n) }
  @ActiveOnly() @Get('transactions') transactions(@CurrentUser() u: AuthUser, @Query() q: Record<string, string>) { return this.bank.transactions(u.id, q) }

  @ActiveOnly() @Post('transfers') transfer(@CurrentUser() u: AuthUser, @Body() b: TransferDto) { return this.bank.transfer(u.id, b) }
  @ActiveOnly() @Post('deposits') deposit(@CurrentUser() u: AuthUser, @Body() b: MoneyRequestDto) { return this.bank.createRequest(u.id, 'deposit', b) }
  @ActiveOnly() @Post('withdrawals') withdraw(@CurrentUser() u: AuthUser, @Body() b: MoneyRequestDto) { return this.bank.createRequest(u.id, 'withdrawal', b) }
  @ActiveOnly() @Get('requests') requests(@CurrentUser() u: AuthUser) { return this.bank.myRequests(u.id) }

  @ActiveOnly() @Get('loans') loans(@CurrentUser() u: AuthUser) { return this.bank.myLoans(u.id) }
  @ActiveOnly() @Post('loans') apply(@CurrentUser() u: AuthUser, @Body() b: LoanApplyDto) { return this.bank.applyLoan(u.id, b) }
  @ActiveOnly() @Post('loans/:id/repay')
  repay(@CurrentUser() u: AuthUser, @Param('id', ParseIntPipe) id: number, @Body() b: RepayDto) { return this.bank.repay(u, id, b.amount) }
}
