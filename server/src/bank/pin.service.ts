import { BadRequestException, ForbiddenException, Injectable } from '@nestjs/common'
import * as bcrypt from 'bcryptjs'
import { DatabaseService } from '../database/database.service'

@Injectable()
export class PinService {
  constructor(private db:DatabaseService) {}

  async status(id:number) {
    const exists = await this.db.query("SELECT to_regclass('bancsu_private.transaction_pins') IS NOT NULL AS present")
    if (!exists.rows[0].present) return { configured:false }
    const r = await this.db.query('SELECT 1 FROM bancsu_private.transaction_pins WHERE user_id=$1',[id])
    return { configured: !!r.rowCount }
  }

  async setup(id:number,pin:string) {
    if (/^(\d)\1{5}$|^123456$|^654321$/.test(pin)) throw new BadRequestException('Choose a less predictable PIN.')
    const hash = await bcrypt.hash(pin,12)
    return this.db.tx(async c => {
      await c.query('SELECT pg_advisory_xact_lock(917318223)')
      await c.query('CREATE SCHEMA IF NOT EXISTS bancsu_private')
      await c.query(`CREATE TABLE IF NOT EXISTS bancsu_private.transaction_pins (
        user_id integer PRIMARY KEY REFERENCES public.users(id) ON DELETE CASCADE,
        pin_hash text NOT NULL, failures integer NOT NULL DEFAULT 0, blocked_until timestamptz
      )`)
      await c.query('REVOKE ALL ON TABLE bancsu_private.transaction_pins FROM PUBLIC')
      const result = await c.query('INSERT INTO bancsu_private.transaction_pins (user_id,pin_hash) VALUES ($1,$2) ON CONFLICT DO NOTHING',[id,hash])
      if (!result.rowCount) throw new BadRequestException('A PIN is already set.')
      await this.db.audit(c,id,'pin.created',{})
      return { configured:true }
    })
  }

  async check(id:number,pin:string) {
    if (!(await this.status(id)).configured) throw new ForbiddenException('Set a transaction PIN in Profile first.')
    const ok = await this.db.tx(async c => {
      const r = await c.query(`SELECT pin_hash,blocked_until > now() AS locked FROM bancsu_private.transaction_pins
        WHERE user_id=$1 FOR UPDATE`,[id])
      const row = r.rows[0]
      if (!row || row.locked) return false
      const valid = await bcrypt.compare(pin,row.pin_hash)
      await c.query(`UPDATE bancsu_private.transaction_pins SET
        failures=CASE WHEN $2 OR failures>=4 THEN 0 ELSE failures+1 END,
        blocked_until=CASE WHEN NOT $2 AND failures>=4 THEN now()+interval '15 minutes' ELSE NULL END
        WHERE user_id=$1`,[id,valid])
      return valid
    })
    if (!ok) throw new ForbiddenException('Incorrect PIN or locked for 15 minutes after five attempts.')
  }
}
