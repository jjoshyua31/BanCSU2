import { Body, Controller, Get, Post } from '@nestjs/common'
import { AuthService } from './auth.service'
import { GoogleDto, ChangePasswordDto, LoginDto, RegisterDto } from './auth.dto'
import { AuthUser, CurrentUser, Public } from './auth.decorators'

@Controller('auth')
export class AuthController {
  constructor(private auth: AuthService) {}

  @Public() @Post('google') google(@Body() b: GoogleDto) { return this.auth.google(b) }
  @Public() @Post('register') register(@Body() b: RegisterDto) { return this.auth.register(b) }
  @Public() @Post('login') login(@Body() b: LoginDto) { return this.auth.login(b) }
  @Get('me') me(@CurrentUser() u: AuthUser) { return this.auth.publicUser(u) }
  @Post('change-password') change(@CurrentUser() u: AuthUser, @Body() b: ChangePasswordDto) { return this.auth.changePassword(u.id, b) }
}
