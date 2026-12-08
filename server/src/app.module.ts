import { Module } from '@nestjs/common'
import { DatabaseModule } from './database/database.module'
import { AuthModule } from './auth/auth.module'
import { BankModule } from './bank/bank.module'
import { AdminModule } from './admin/admin.module'

@Module({ imports: [DatabaseModule, AuthModule, BankModule, AdminModule] })
export class AppModule {}
