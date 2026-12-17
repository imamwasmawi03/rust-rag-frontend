import { useState, type FormEvent } from 'react'
import { Link, Navigate, useNavigate } from 'react-router'
import { Sparkles, UserPlus } from 'lucide-react'
import { useRegisterMutation } from '../../features/auth/authApi'
import { selectIsAuthenticated } from '../../features/auth/authSlice'
import { useAppSelector } from '../../store/hooks'
import { getApiErrorMessage } from '../../utils/apiError'
import { Button } from '../../components/ui/Button'
import { Field, Input } from '../../components/ui/Field'
import { useToast } from '../../hooks/useToast'

export default function SignUp() {
  const navigate = useNavigate()
  const toast = useToast()
  const isAuthenticated = useAppSelector(selectIsAuthenticated)
  const [register, { isLoading }] = useRegisterMutation()

  const [fullName, setFullName] = useState('')
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [confirm, setConfirm] = useState('')
  const [error, setError] = useState<string | null>(null)

  if (isAuthenticated) {
    return <Navigate to="/" replace />
  }

  const handleSubmit = async (event: FormEvent) => {
    event.preventDefault()
    setError(null)

    if (fullName.trim().length < 2) {
      setError('Nama minimal 2 karakter.')
      return
    }

    if (password.length < 8) {
      setError('Password minimal 8 karakter.')
      return
    }

    if (password !== confirm) {
      setError('Konfirmasi password tidak sama.')
      return
    }

    try {
      const result = await register({
        full_name: fullName.trim(),
        email: email.trim(),
        password,
      }).unwrap()
      toast.success(result.message || 'Registrasi berhasil.')
      navigate('/', { replace: true })
    } catch (err) {
      setError(getApiErrorMessage(err, 'Registrasi gagal.'))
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
            Buat Akun Owner
          </h1>
          <p className="mt-1 text-sm text-slate-500">
            Akun pertama otomatis berrole OWNER.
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

          <Field label="Nama Lengkap" htmlFor="full_name" required>
            <Input
              id="full_name"
              autoComplete="name"
              placeholder="Nama lengkap"
              value={fullName}
              onChange={(event) => setFullName(event.target.value)}
            />
          </Field>

          <Field label="Email" htmlFor="email" required>
            <Input
              id="email"
              type="email"
              autoComplete="email"
              placeholder="nama@perusahaan.com"
              value={email}
              onChange={(event) => setEmail(event.target.value)}
            />
          </Field>

          <Field
            label="Password"
            htmlFor="password"
            hint="Minimal 8 karakter."
            required
          >
            <Input
              id="password"
              type="password"
              autoComplete="new-password"
              value={password}
              onChange={(event) => setPassword(event.target.value)}
            />
          </Field>

          <Field label="Konfirmasi Password" htmlFor="confirm" required>
            <Input
              id="confirm"
              type="password"
              autoComplete="new-password"
              value={confirm}
              onChange={(event) => setConfirm(event.target.value)}
            />
          </Field>

          <Button type="submit" className="w-full" loading={isLoading}>
            <UserPlus className="size-4" />
            Daftar
          </Button>

          <p className="text-center text-xs text-slate-500">
            Sudah punya akun?{' '}
            <Link
              to="/signin"
              className="font-medium text-brand-600 hover:underline"
            >
              Masuk
            </Link>
          </p>
        </form>
      </div>
    </div>
  )
}
