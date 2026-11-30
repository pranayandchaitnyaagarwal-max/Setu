// Server-side helper to read the authenticated user id + name from the
// NextAuth session. Intended for API routes.
import { getServerSession } from 'next-auth'
import { authOptions } from './auth-options'

export async function getSessionIdentity() {
  try {
    const session = await getServerSession(authOptions)
    const id = session?.user?.id
    if (!id) return null
    return {
      id,
      name: session.user.name || session.user.email?.split('@')[0] || 'User',
      email: session.user.email || '',
    }
  } catch {
    return null
  }
}