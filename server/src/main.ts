import 'dotenv/config' // must stay first so env vars exist before modules load
import 'reflect-metadata'
import { NestFactory } from '@nestjs/core'
import { ValidationPipe } from '@nestjs/common'
import { AppModule } from './app.module'

async function bootstrap() {
  const app = await NestFactory.create(AppModule)
  app.setGlobalPrefix('api')
  app.enableCors({ origin: process.env.CORS_ORIGIN?.split(',') || true })
  app.useGlobalPipes(new ValidationPipe({ whitelist: true, transform: true }))
  const port = Number(process.env.PORT) || 3001
  await app.listen(port)
  console.log(`BanCSU API running on http://localhost:${port}/api`)
}
bootstrap().catch((e) => {
  console.error('Could not start. Is PostgreSQL running and DATABASE_URL correct?\n', e.message)
  process.exit(1)
})
