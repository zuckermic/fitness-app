import NextAuth from 'next-auth'
import { PrismaAdapter } from '@auth/prisma-adapter'
import { db } from './db'
import { authConfig } from './auth.config'
import { nanoid } from 'nanoid'

export const { handlers, auth, signIn, signOut } = NextAuth({
  ...authConfig,
  adapter: PrismaAdapter(db),
  session: { strategy: 'jwt' },
  callbacks: {
    async jwt({ token, user }) {
      // user is only set on initial sign-in; persist org data into the JWT
      if (user?.id) {
        const membership = await db.orgMember.findFirst({
          where: { userId: user.id },
          include: { org: true },
          orderBy: { joinedAt: 'asc' },
        })
        if (membership) {
          token.orgId = membership.orgId
          token.orgPlan = membership.org?.plan
          token.role = membership.role
        }
      }
      return token
    },
    async session({ session, token }) {
      const u = session.user as unknown as Record<string, unknown>
      if (token.sub) u.id = token.sub
      u.orgId = token.orgId
      u.orgPlan = token.orgPlan
      u.role = token.role
      return session
    },
    async signIn({ user }) {
      if (!user.email) return false
      // Create default org for new users
      const existing = await db.orgMember.findFirst({
        where: { user: { email: user.email } },
      })
      if (!existing && user.id) {
        const orgName = user.name ? `${user.name}'s Workspace` : 'My Workspace'
        const slug = nanoid(8)
        const org = await db.organization.create({
          data: { name: orgName, slug },
        })
        await db.orgMember.create({
          data: { orgId: org.id, userId: user.id, role: 'OWNER' },
        })
      }
      return true
    },
  },
})
