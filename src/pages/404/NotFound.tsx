import { Link } from 'react-router'
import { Compass } from 'lucide-react'
import { Button } from '../../components/ui/Button'

export default function NotFound() {
  return (
    <div className="flex min-h-screen flex-col items-center justify-center gap-3 bg-slate-50 px-4 text-center">
      <div className="flex size-14 items-center justify-center rounded-full bg-brand-50 text-brand-600">
        <Compass className="size-7" />
      </div>
      <h1 className="text-2xl font-semibold text-slate-900">
        Halaman tidak ditemukan
      </h1>
      <p className="max-w-sm text-sm text-slate-500">
        URL yang Anda tuju tidak tersedia. Kembali ke dashboard untuk melanjutkan.
      </p>
      <Link to="/">
        <Button>Ke Dashboard</Button>
      </Link>
    </div>
  )
}
