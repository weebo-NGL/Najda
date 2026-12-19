import handler from 'vinext/server/fetch-handler'
import { api } from '../core/api.mjs'
import html from '../core/page.html?raw'
export default {
 async fetch(request: Request, env: Cloudflare.Env, ctx: ExecutionContext){
  const path = new URL(request.url).pathname
  if (path === '/api') return api(request,env)
  if (['/','/demo','/prototype'].includes(path)) return new Response(html,{headers:{'Content-Type':'text/html; charset=utf-8','Referrer-Policy':'no-referrer','Cache-Control':'no-store'}})
  return handler.fetch(request,env,ctx)
 }
}