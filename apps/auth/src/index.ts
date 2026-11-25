import { serve } from '@hono/node-server'
import { app } from './app.ts'
import { env } from './env.ts'

serve({ fetch: app.fetch, port: env.port }, info => {
  console.log(`auth listening on http://localhost:${info.port} (public URL ${env.baseURL}, database ${new URL(env.databaseUrl).pathname.slice(1)})`)
})
