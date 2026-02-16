import { NextAuthOptions } from 'next-auth';
import { PrismaAdapter } from '@next-auth/prisma-adapter';
import CredentialsProvider from 'next-auth/providers/credentials';
import { compare, hash } from 'bcryptjs';
import { prisma } from './prisma';
import { z } from 'zod';

const credentialsSchema = z.object({
  email: z.string().email(),
  password: z.string().min(6),
});

export const authOptions: NextAuthOptions = {
  adapter: PrismaAdapter(prisma),
  session: {
    strategy: 'jwt',
    maxAge: 30 * 24 * 60 * 60, // 30 days
    updateAge: 24 * 60 * 60, // 24 hours
  },
  cookies: {
    sessionToken: {
      name: `__Secure-next-auth.session-token`,
      options: {
        httpOnly: true,
        sameSite: 'lax',
        path: '/',
        secure: process.env.NODE_ENV === 'production',
      },
    },
  },
  pages: {
    signIn: '/auth/signin',
    error: '/auth/error',
  },
  providers: [
    CredentialsProvider({
      name: 'credentials',
      credentials: {
        email: { label: 'Email', type: 'email' },
        password: { label: 'Password', type: 'password' },
      },
      async authorize(credentials) {
        try {
          const { email, password } = credentialsSchema.parse(credentials);

          const user = await prisma.user.findUnique({
            where: { email },
          });

          if (!user || !user.password) {
            return null;
          }

          const isValid = await compare(password, user.password);

          if (!isValid) {
            return null;
          }

          // Update last login
          await prisma.user.update({
            where: { id: user.id },
            data: { lastLoginAt: new Date() },
          });

          return {
            id: user.id,
            email: user.email,
            name: user.name,
            role: user.role,
            demoBalance: user.demoBalance,
            realBalance: user.realBalance,
            complianceAccepted: user.complianceAccepted,
          };
        } catch (error) {
          return null;
        }
      },
    }),
  ],
  callbacks: {
    async jwt({ token, user }) {
      if (user) {
        token.role = user.role;
        token.id = user.id;
        token.demoBalance = user.demoBalance;
        token.realBalance = user.realBalance;
        token.complianceAccepted = user.complianceAccepted;
      }
      return token;
    },
    async session({ session, token }) {
      if (token) {
        session.user.id = token.id as string;
        session.user.role = token.role as string;
        session.user.demoBalance = token.demoBalance as number;
        session.user.realBalance = token.realBalance as number;
        session.user.complianceAccepted = token.complianceAccepted as boolean;
      }
      return session;
    },
  },
  events: {
    async signIn({ user }) {
      await prisma.auditLog.create({
        data: {
          action: 'USER_SIGNIN',
          entityType: 'User',
          entityId: user.id,
          userId: user.id,
        },
      });
    },
    async signOut({ token }) {
      if (token?.sub) {
        await prisma.auditLog.create({
          data: {
            action: 'USER_SIGNOUT',
            entityType: 'User',
            entityId: token.sub,
            userId: token.sub,
          },
        });
      }
    },
  },
};

// Helper function to create admin user
export async function createAdminUser(email: string, password: string, name?: string) {
  const hashedPassword = await hash(password, 12);
  
  return prisma.user.create({
    data: {
      email,
      password: hashedPassword,
      name,
      role: 'ADMIN',
      complianceAccepted: true,
    },
  });
}

// Helper function to create demo player
export async function createDemoPlayer(email: string, password: string, name?: string) {
  const hashedPassword = await hash(password, 12);
  
  return prisma.user.create({
    data: {
      email,
      password: hashedPassword,
      name,
      role: 'PLAYER',
      demoBalance: 10000, // $100 demo credits
    },
  });
}
