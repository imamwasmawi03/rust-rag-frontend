import { useState, type FormEvent } from 'react'
import { Link, Navigate, useLocation, useNavigate } from 'react-router'
import { KeyRound, Mail, Sparkles } from 'lucide-react'
import { useLoginMutation } from '../../features/auth/authApi'
import { selectIsAuthenticated } from '../../features/auth/authSlice'
import { useAppSelector } from '../../store/hooks'
import { getApiErrorMessage } from '../../utils/apiError'
import { Button } from '../../components/ui/Button'
import { Field, Input } from '../../components/ui/Field'
import { useToast } from '../../hooks/useToast'

export default function SignIn() {
  const navigate = useNavigate()
  const location = useLocation()
  const toast = useToast()
  const isAuthenticated = useAppSelector(selectIsAuthenticated)
  const [login, { isLoading }] = useLoginMutation()

  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [error, setError] = useState<string | null>(null)

  const from =
    (location.state as { from?: { pathname?: string } } | null)?.from
      ?.pathname ?? '/'

  if (isAuthenticated) {
    return <Navigate to="/" replace />
  }

  const handleSubmit = async (event: FormEvent) => {
    event.preventDefault()
    setError(null)

    if (!email.trim() || !password) {
      setError('Email dan password wajib diisi.')
      return
    }

    try {
      const result = await login({
        email: email.trim(),
        password,
      }).unwrap()
      toast.success(result.message || 'Login berhasil.')
      navigate(from, { replace: true })
    } catch (err) {
      setError(getApiErrorMessage(err, 'Email atau password salah.'))
    }
  }

  return (
    <div className="flex min-h-screen items-center justify-center bg-gradient-to-br from-slate-100 via-white to-brand-50 px-4 py-10">
      <div className="w-full max-w-md">
        <div className="mb-6 text-center">
          <span className="mx-auto flex size-12 items-center justify-center rounded-2xl bg-brand-600 text-white shadow-lg shadow-brand-200">
            <Sparkles className="size-6" />
          </span>
          <h1 className="mt-3 text-2xl font-semibold tracking-tight text-slate-900">
            RAG Console
          </h1>
          <p className="mt-1 text-sm text-slate-500">
            Masuk untuk mengelola knowledge base dan chat RAG.
          </p>
        </div>

        <form
          onSubmit={handleSubmit}
          className="space-y-4 rounded-2xl border border-slate-200 bg-white p-6 shadow-sm"
        >
          {error ? (
            <div className="rounded-lg border border-rose-200 bg-rose-50 px-3 py-2 text-xs text-rose-700">
              {error}
            </div>
          ) : null}

          <Field label="Email" htmlFor="email" required>
            <div className="relative">
              <Mail className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-slate-400" />
              <Input
                id="email"
                type="email"
                autoComplete="email"
                placeholder="nama@perusahaan.com"
                className="pl-9"
                value={email}
                onChange={(event) => setEmail(event.target.value)}
              />
            </div>
          </Field>

          <Field label="Password" htmlFor="password" required>
            <div className="relative">
              <KeyRound className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-slate-400" />
              <Input
                id="password"
                type="password"
                autoComplete="current-password"
                placeholder="••••••••"
                className="pl-9"
                value={password}
                onChange={(event) => setPassword(event.target.value)}
              />
            </div>
          </Field>

          <Button type="submit" className="w-full" loading={isLoading}>
            Masuk
          </Button>

          <p className="text-center text-xs text-slate-500">
            Belum punya akun?{' '}
            <Link
              to="/signup"
              className="font-medium text-brand-600 hover:underline"
            >
              Daftar sebagai Owner
            </Link>
          </p>
        </form>

        <p className="mt-4 text-center text-[11px] text-slate-400">
          Token akses dikirim sebagai header{' '}
          <code className="font-mono">Authorization: Bearer</code>.
        </p>
      </div>
    </div>
  )
}
