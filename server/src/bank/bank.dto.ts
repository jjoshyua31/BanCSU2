import { Transform, Type } from 'class-transformer'
import { Matches, IsInt, IsNumber, IsOptional, IsPositive, IsString, Max, MaxLength, Min, MinLength } from 'class-validator'

const trim = () => Transform(({ value }) => (typeof value === 'string' ? value.trim() : value))
const amountErr = { message: 'amount must be a positive number with at most 2 decimals' }

export class UpdateProfileDto {
  @IsOptional() @trim() @IsString() @MinLength(2) @MaxLength(100) fullName?: string
  @IsOptional() @trim() @IsString() @MaxLength(150) orgName?: string
  @IsOptional() @trim() @IsString() @MaxLength(30) phone?: string
}
export class PinDto {
  @IsString() @Matches(/^[0-9]{6}$/) pin: string
}
export class TransferDto extends PinDto {
  @trim() @IsString() @MinLength(5) toAccountNumber: string
  @Type(() => Number) @IsNumber({ maxDecimalPlaces: 2 }, amountErr) @IsPositive() @Max(10_000_000) amount: number
  @IsOptional() @IsString() @MaxLength(200) note?: string
}
export class MoneyRequestDto {
  @Type(() => Number) @IsNumber({ maxDecimalPlaces: 2 }, amountErr) @IsPositive() @Max(10_000_000) amount: number
  @IsOptional() @IsString() @MaxLength(200) note?: string
}
export class LoanApplyDto {
  @Type(() => Number) @IsNumber({ maxDecimalPlaces: 2 }, amountErr) @IsPositive() @Max(10_000_000) amount: number
  @Type(() => Number) @IsInt() @Min(1) @Max(60) termMonths: number
  @IsOptional() @trim() @IsString() @MaxLength(300) purpose?: string
}
export class WithdrawalDto extends MoneyRequestDto {
  @IsString() @Matches(/^[0-9]{6}$/) pin: string
}
export class RepayDto extends PinDto {
  @Type(() => Number) @IsNumber({ maxDecimalPlaces: 2 }, amountErr) @IsPositive() @Max(10_000_000) amount: number
}
