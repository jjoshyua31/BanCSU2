import { Type } from 'class-transformer'
import { IsIn, IsNumber, IsOptional, IsPositive, IsString, Max, MaxLength, Min } from 'class-validator'

export class DecisionDto {
  @IsIn(['approve', 'reject']) decision: 'approve' | 'reject'
  @IsOptional() @IsString() @MaxLength(300) note?: string
}
export class UpdateUserDto {
  @IsOptional() @IsIn(['member', 'organization', 'admin']) role?: string
  @IsOptional() @IsIn(['active', 'suspended']) status?: string
}
export class SettingsDto {
  @IsOptional() @Type(() => Number) @IsNumber() @Min(0) @Max(100) loan_interest_rate?: number
  @IsOptional() @Type(() => Number) @IsNumber() @IsPositive() max_loan_amount?: number
  @IsOptional() @Type(() => Number) @IsNumber() @IsPositive() min_transaction?: number
  @IsOptional() @Type(() => Number) @IsNumber() @IsPositive() max_transaction?: number
}
