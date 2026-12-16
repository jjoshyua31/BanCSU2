import { Transform } from 'class-transformer'
import { IsEmail, IsIn, IsOptional, IsString, MaxLength, MinLength } from 'class-validator'

const trim = () => Transform(({ value }) => (typeof value === 'string' ? value.trim() : value))

export class RegisterDto {
  @IsOptional() @IsIn(['member', 'organization']) accountType?: 'member' | 'organization'
  @trim() @IsString() @MinLength(2) @MaxLength(100) fullName: string
  @IsOptional() @trim() @IsString() @MaxLength(150) orgName?: string
  @trim() @IsEmail() @MaxLength(150) email: string
  @IsOptional() @trim() @IsString() @MaxLength(30) phone?: string
  @IsString() @MinLength(8, { message: 'password must be at least 8 characters' }) @MaxLength(100) password: string
}
export class LoginDto {
  @IsEmail() email: string
  @IsString() @MinLength(1) password: string
}
export class ChangePasswordDto {
  @IsString() currentPassword: string
  @IsString() @MinLength(8) @MaxLength(100) newPassword: string
}

export class GoogleDto {
  @IsString() @MinLength(20) @MaxLength(16384) accessToken: string
  @IsIn(['register', 'login']) intent: 'register' | 'login'
}
