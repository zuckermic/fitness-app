import { Zap } from 'lucide-react'
import { signIn } from '@/lib/auth'

export const metadata = { title: 'Sign In' }

export default function LoginPage({
  searchParams,
}: {
  searchParams: { verify?: string; error?: string }
}) {
  if (searchParams.verify) {
    return (
      <div className="w-full max-w-md">
        <div className="rounded-2xl border border-zinc-800 bg-zinc-900 p-8 text-center">
          <div className="mb-4 flex justify-center">
            <div className="rounded-full bg-indigo-500/10 p-3">
              <Zap className="h-6 w-6 text-indigo-400" />
            </div>
          </div>
          <h1 className="mb-2 text-xl font-bold text-zinc-100">Check your email</h1>
          <p className="text-sm text-zinc-400">
            We sent a sign-in link to your email address. Click it to continue.
          </p>
        </div>
      </div>
    )
  }

  return (
    <div className="w-full max-w-md">
      <div className="rounded-2xl border border-zinc-800 bg-zinc-900 p-8">
        {/* Logo */}
        <div className="mb-8 text-center">
          <div className="mb-4 flex justify-center">
            <div className="rounded-xl bg-indigo-500/10 p-3">
              <Zap className="h-8 w-8 text-indigo-400" />
            </div>
          </div>
          <h1 className="text-2xl font-bold text-zinc-100">FounderOS</h1>
          <p className="mt-1 text-sm text-zinc-400">The all-in-one platform for startup founders</p>
        </div>

        {/* Error state */}
        {searchParams.error && (
          <div className="mb-4 rounded-lg border border-red-800 bg-red-900/20 px-4 py-3 text-sm text-red-400">
            {searchParams.error === 'OAuthAccountNotLinked'
              ? 'This email is already linked to another sign-in method.'
              : 'Something went wrong. Please try again.'}
          </div>
        )}

        {/* Google Sign In */}
        <form
          action={async () => {
            'use server'
            await signIn('google', { redirectTo: '/dashboard' })
          }}
        >
          <button
            type="submit"
            className="flex w-full items-center justify-center gap-3 rounded-lg border border-zinc-700 bg-white px-4 py-2.5 text-sm font-medium text-zinc-900 transition-colors hover:bg-zinc-100"
          >
            <svg className="h-4 w-4" viewBox="0 0 24 24">
              <path
                d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z"
                fill="#4285F4"
              />
              <path
                d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z"
                fill="#34A853"
              />
              <path
                d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.07H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.93l2.85-2.22.81-.62z"
                fill="#FBBC05"
              />
              <path
                d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.07l3.66 2.84c.87-2.6 3.3-4.53 6.16-4.53z"
                fill="#EA4335"
              />
            </svg>
            Continue with Google
          </button>
        </form>

        {/* Divider */}
        <div className="my-6 flex items-center gap-3">
          <div className="h-px flex-1 bg-zinc-800" />
          <span className="text-xs text-zinc-500">or</span>
          <div className="h-px flex-1 bg-zinc-800" />
        </div>

        {/* Magic Link */}
        <form
          action={async (formData: FormData) => {
            'use server'
            const email = formData.get('email') as string
            await signIn('resend', { email, redirectTo: '/dashboard' })
          }}
        >
          <div className="space-y-3">
            <input
              name="email"
              type="email"
              placeholder="you@startup.com"
              required
              className="flex h-10 w-full rounded-md border border-zinc-700 bg-zinc-800 px-3 py-2 text-sm text-zinc-100 placeholder:text-zinc-500 focus:outline-none focus:ring-2 focus:ring-indigo-500 focus:border-transparent"
            />
            <button
              type="submit"
              className="flex w-full items-center justify-center gap-2 rounded-lg bg-indigo-500 px-4 py-2.5 text-sm font-medium text-white transition-colors hover:bg-indigo-600"
            >
              Send magic link
            </button>
          </div>
        </form>

        {/* Footer */}
        <p className="mt-6 text-center text-xs text-zinc-500">
          By signing in, you agree to our{' '}
          <a href="/terms" className="underline hover:text-zinc-300">
            Terms
          </a>{' '}
          and{' '}
          <a href="/privacy" className="underline hover:text-zinc-300">
            Privacy Policy
          </a>
          .
        </p>
      </div>
    </div>
  )
}
