import { NextResponse, type NextRequest } from 'next/server'
import { clientIp } from '@/server/client-ip'
import { createSupabase } from '@/server/supabase'

/** Refreshes an expiring session. Access control lives in requireUser(), not here. */
export async function proxy(request: NextRequest) {
  let response = NextResponse.next({ request })
  const supabase = createSupabase({
    getAll: () => request.cookies.getAll(),
    setAll: (list) => {
      for (const { name, value } of list) request.cookies.set(name, value)
      response = NextResponse.next({ request })
      for (const { name, value, options } of list) response.cookies.set(name, value, options)
      response.headers.set('Cache-Control', 'private, no-store')
    },
  }, clientIp(request.headers))
  await supabase.auth.getClaims()
  return response
}

export const config = {
  matcher: ['/((?!_next/|.*\\.[a-z0-9]+$).*)'],
}
