// Runs the real route handlers. Only the Next response helper and the two
// Supabase client factories are replaced; no network or database is touched.
import { registerHooks } from 'node:module'
import { pathToFileURL } from 'node:url'
import { resolve } from 'node:path'

const root = resolve(import.meta.dirname, '../..')
const stubs = {
  'next/server': `export const NextResponse = { json: (body, init = {}) => new Response(JSON.stringify(body), { status: init.status ?? 200, headers: init.headers }) }`,
  '@/lib/supabase/server': `export async function createClient() { return globalThis.__server }`,
  '@/lib/supabase/service': `export function createServiceClient() { return globalThis.__service }`,
}
registerHooks({
  resolve(specifier, context, nextResolve) {
    if (Object.hasOwn(stubs, specifier)) return { url: `data:text/javascript,${encodeURIComponent(stubs[specifier])}`, shortCircuit: true }
    if (specifier.startsWith('@/')) return { url: pathToFileURL(resolve(root, `${specifier.slice(2)}.ts`)).href, shortCircuit: true }
    return nextResolve(specifier, context)
  },
})

export const loadRoute = (name) => import(pathToFileURL(resolve(root, `app/api/${name}/route.ts`)).href)

let caller = 0
// A fresh client address per request keeps the in-memory limiters out of the way.
export function post(body, headers = {}) {
  caller += 1
  return new Request('https://academy.test/api/x', {
    method: 'POST',
    body: typeof body === 'string' ? body : JSON.stringify(body),
    headers: { 'content-type': 'application/json', 'x-forwarded-for': `203.0.113.${caller}`, ...headers },
  })
}

// `child` is what row level security lets this caller see (null = nothing).
export function install({ user = null, child = null, isAdmin = false, loginStatus = 'active', banError = null } = {}) {
  const calls = []
  globalThis.__server = {
    auth: {
      getUser: async () => ({ data: { user } }),
      signInWithPassword: async () => { calls.push('signIn'); return { error: null } },
      signUp: async () => { calls.push('signUp'); return { data: {}, error: null } },
    },
    from: (table) => ({
      select() { return this },
      eq() { return this },
      async maybeSingle() { return { data: table === 'academy_children' ? child : isAdmin ? { id: user.id } : null } },
    }),
  }
  globalThis.__service = {
    rpc: async (name) => {
      calls.push(name)
      if (name === 'academy_student_login_for_child') return { data: [{ auth_user_id: 'auth-1', username: 'kid.one', status: loginStatus }], error: null }
      return { data: true, error: null }
    },
    auth: { admin: { updateUserById: async (_id, attributes) => { calls.push(`ban:${attributes.ban_duration}`); return { error: banError } } } },
  }
  return calls
}
