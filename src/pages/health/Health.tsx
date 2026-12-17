import { Activity, Database, RefreshCw, Server, Timer } from 'lucide-react'
import { PageHeader } from '../../components/ui/PageHeader'
import { Card, CardBody, CardHeader } from '../../components/ui/Card'
import { Badge } from '../../components/ui/Badge'
import { statusTone } from '../../utils/statusTone'
import { Button } from '../../components/ui/Button'
import { Spinner } from '../../components/ui/Spinner'
import { useGetHealthQuery } from '../../features/system/healthApi'
import { getApiErrorMessage } from '../../utils/apiError'
import { formatNumber } from '../../utils/format'

function formatUptime(seconds: number | undefined): string {
  if (!seconds || seconds <= 0) return '—'
  const days = Math.floor(seconds / 86_400)
  const hours = Math.floor((seconds % 86_400) / 3_600)
  const minutes = Math.floor((seconds % 3_600) / 60)
  const parts = []
  if (days) parts.push(`${days}h`)
  if (hours) parts.push(`${hours}j`)
  parts.push(`${minutes}m`)
  return parts.join(' ')
}

export default function HealthPage() {
  const health = useGetHealthQuery(undefined, { pollingInterval: 15_000 })
  const isHealthy = health.data?.status === 'ok'

  return (
    <div className="space-y-5">
      <PageHeader
        title="Kesehatan Sistem"
        description="Status layanan, database, dan versi backend (polling 15 detik)."
        action={
          <Button
            variant="secondary"
            loading={health.isFetching}
            onClick={() => void health.refetch()}
          >
            <RefreshCw className="size-4" />
            Muat ulang
          </Button>
        }
      />

      <Card>
        <CardBody className="flex flex-wrap items-center gap-4">
          <span
            className={`flex size-14 items-center justify-center rounded-2xl ${
              health.isError
                ? 'bg-rose-50 text-rose-600'
                : isHealthy
                  ? 'bg-emerald-50 text-emerald-600'
                  : 'bg-amber-50 text-amber-600'
            }`}
          >
            <Activity className="size-7" />
          </span>
          <div>
            <p className="text-xs text-slate-500">Status layanan</p>
            <div className="mt-1 flex items-center gap-2">
              <h2 className="text-xl font-semibold text-slate-900">
                {health.isLoading
                  ? 'Memeriksa…'
                  : health.isError
                    ? 'Tidak terjangkau'
                    : (health.data?.status ?? '—')}
              </h2>
              {!health.isLoading ? (
                <Badge
                  tone={
                    health.isError
                      ? 'danger'
                      : isHealthy
                        ? 'success'
                        : 'warning'
                  }
                >
                  GET /health
                </Badge>
              ) : null}
            </div>
          </div>
        </CardBody>
      </Card>

      {health.isLoading ? (
        <Card>
          <CardBody>
            <Spinner label="Menghubungi backend…" />
          </CardBody>
        </Card>
      ) : health.isError ? (
        <Card>
          <CardBody className="text-sm text-rose-600">
            {getApiErrorMessage(
              health.error,
              'Backend tidak dapat dihubungi. Periksa APP_PORT dan CORS.',
            )}
          </CardBody>
        </Card>
      ) : (
        <div className="grid gap-4 sm:grid-cols-3">
          <Card>
            <CardHeader title="Database" />
            <CardBody className="flex items-center justify-between">
              <span className="inline-flex items-center gap-2 text-sm text-slate-600">
                <Database className="size-4 text-slate-400" />
                PostgreSQL
              </span>
              <Badge tone={statusTone(health.data?.database)}>
                {health.data?.database ?? '—'}
              </Badge>
            </CardBody>
          </Card>

          <Card>
            <CardHeader title="Versi" />
            <CardBody className="flex items-center justify-between">
              <span className="inline-flex items-center gap-2 text-sm text-slate-600">
                <Server className="size-4 text-slate-400" />
                Backend
              </span>
              <span className="font-mono text-xs text-slate-700">
                {health.data?.version ?? '—'}
              </span>
            </CardBody>
          </Card>

          <Card>
            <CardHeader title="Uptime" />
            <CardBody className="flex items-center justify-between">
              <span className="inline-flex items-center gap-2 text-sm text-slate-600">
                <Timer className="size-4 text-slate-400" />
                Berjalan
              </span>
              <span className="text-xs text-slate-700">
                {formatUptime(health.data?.uptime_secs)} (
                {formatNumber(health.data?.uptime_secs)}s)
              </span>
            </CardBody>
          </Card>
        </div>
      )}
    </div>
  )
}
