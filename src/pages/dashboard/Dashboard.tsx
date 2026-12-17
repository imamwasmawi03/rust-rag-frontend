import type { ReactNode } from 'react'
import {
  Activity,
  Database,
  FileText,
  Gauge,
  Library,
  MessagesSquare,
} from 'lucide-react'
import { Card, CardBody, CardHeader } from '../../components/ui/Card'
import { PageHeader } from '../../components/ui/PageHeader'
import { Badge } from '../../components/ui/Badge'
import { statusTone } from '../../utils/statusTone'
import { Spinner } from '../../components/ui/Spinner'
import { EmptyState } from '../../components/ui/EmptyState'
import { useGetHealthQuery } from '../../features/system/healthApi'
import { useGetUsageSummaryQuery, useGetUsageQuery } from '../../features/rag/usageApi'
import { useGetCollectionsQuery } from '../../features/rag/collectionApi'
import { useGetDocumentsQuery } from '../../features/rag/documentApi'
import { formatDateTime, formatLatency, formatNumber } from '../../utils/format'

function StatCard({
  label,
  value,
  hint,
  icon,
}: {
  label: string
  value: ReactNode
  hint?: ReactNode
  icon: ReactNode
}) {
  return (
    <Card>
      <CardBody className="flex items-start justify-between gap-3">
        <div>
          <p className="text-xs font-medium text-slate-500">{label}</p>
          <p className="mt-1 text-2xl font-semibold text-slate-900">{value}</p>
          {hint ? <p className="mt-1 text-[11px] text-slate-400">{hint}</p> : null}
        </div>
        <span className="flex size-10 items-center justify-center rounded-lg bg-brand-50 text-brand-600">
          {icon}
        </span>
      </CardBody>
    </Card>
  )
}

export default function Dashboard() {
  const health = useGetHealthQuery(undefined, { pollingInterval: 30_000 })
  const summary = useGetUsageSummaryQuery({ days: 30 })
  const collections = useGetCollectionsQuery({ page: 1, page_size: 1 })
  const documents = useGetDocumentsQuery({ page: 1, page_size: 1 })
  const usage = useGetUsageQuery({ page: 1, page_size: 6 })

  const isHealthy = health.data?.status === 'ok'

  return (
    <div className="space-y-6">
      <PageHeader
        title="Dashboard"
        description="Ringkasan knowledge base, pemakaian model, dan kesehatan layanan."
        action={
          <Badge tone={isHealthy ? 'success' : health.isError ? 'danger' : 'warning'}>
            {health.isLoading
              ? 'Memeriksa layanan…'
              : isHealthy
                ? 'Layanan sehat'
                : health.isError
                  ? 'Layanan tidak terjangkau'
                  : 'Layanan degradasi'}
          </Badge>
        }
      />

      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <StatCard
          label="Collections"
          value={
            collections.isLoading
              ? '…'
              : formatNumber(collections.data?.pagination.total_items)
          }
          hint="Knowledge base aktif"
          icon={<Library className="size-5" />}
        />
        <StatCard
          label="Dokumen"
          value={
            documents.isLoading
              ? '…'
              : formatNumber(documents.data?.pagination.total_items)
          }
          hint="Terindeks & antrean"
          icon={<FileText className="size-5" />}
        />
        <StatCard
          label="Request 30 hari"
          value={
            summary.isLoading
              ? '…'
              : formatNumber(summary.data?.data.total_requests)
          }
          hint="Chat + embedding + search"
          icon={<MessagesSquare className="size-5" />}
        />
        <StatCard
          label="Rata-rata latency"
          value={
            summary.isLoading
              ? '…'
              : formatLatency(summary.data?.data.avg_latency_ms)
          }
          hint="Seluruh operasi"
          icon={<Gauge className="size-5" />}
        />
      </div>

      <div className="grid gap-4 lg:grid-cols-3">
        <Card className="lg:col-span-1">
          <CardHeader title="Kesehatan sistem" description="GET /health" />
          <CardBody className="space-y-3 text-sm">
            {health.isLoading ? (
              <Spinner label="Memuat status…" />
            ) : health.isError ? (
              <p className="text-xs text-rose-600">
                Backend tidak dapat dihubungi.
              </p>
            ) : (
              <>
                <div className="flex items-center justify-between">
                  <span className="text-slate-500">Database</span>
                  <Badge tone={statusTone(health.data?.database)}>
                    {health.data?.database ?? '—'}
                  </Badge>
                </div>
                <div className="flex items-center justify-between">
                  <span className="text-slate-500">Versi</span>
                  <span className="font-mono text-xs text-slate-700">
                    {health.data?.version ?? '—'}
                  </span>
                </div>
                <div className="flex items-center justify-between">
                  <span className="text-slate-500">Uptime</span>
                  <span className="text-xs text-slate-700">
                    {formatNumber(health.data?.uptime_secs)} detik
                  </span>
                </div>
              </>
            )}
          </CardBody>
        </Card>

        <Card className="lg:col-span-2">
          <CardHeader
            title="Token & vektor"
            description="Akumulasi 30 hari terakhir"
          />
          <CardBody className="grid gap-3 sm:grid-cols-2">
            <div className="rounded-lg bg-slate-50 p-3">
              <p className="flex items-center gap-1.5 text-xs text-slate-500">
                <Database className="size-3.5" /> Prompt tokens
              </p>
              <p className="mt-1 text-lg font-semibold text-slate-900">
                {formatNumber(summary.data?.data.total_prompt_tokens)}
              </p>
            </div>
            <div className="rounded-lg bg-slate-50 p-3">
              <p className="flex items-center gap-1.5 text-xs text-slate-500">
                <Activity className="size-3.5" /> Completion tokens
              </p>
              <p className="mt-1 text-lg font-semibold text-slate-900">
                {formatNumber(summary.data?.data.total_completion_tokens)}
              </p>
            </div>
            <div className="rounded-lg bg-slate-50 p-3">
              <p className="text-xs text-slate-500">Embedding tokens</p>
              <p className="mt-1 text-lg font-semibold text-slate-900">
                {formatNumber(summary.data?.data.total_embedding_tokens)}
              </p>
            </div>
            <div className="rounded-lg bg-slate-50 p-3">
              <p className="text-xs text-slate-500">Vektor tersimpan</p>
              <p className="mt-1 text-lg font-semibold text-slate-900">
                {formatNumber(summary.data?.data.total_vector_count)}
              </p>
            </div>
          </CardBody>
        </Card>
      </div>

      <Card>
        <CardHeader
          title="Aktivitas terakhir"
          description="Log pemakaian RAG terbaru"
        />
        {usage.isLoading ? (
          <CardBody>
            <Spinner label="Memuat aktivitas…" />
          </CardBody>
        ) : !usage.data?.data.length ? (
          <EmptyState
            title="Belum ada aktivitas"
            description="Aktivitas muncul setelah Anda melakukan chat atau pencarian."
          />
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="bg-slate-50 text-slate-500">
                <tr>
                  <th className="px-5 py-2.5 font-medium">Operasi</th>
                  <th className="px-5 py-2.5 font-medium">Model</th>
                  <th className="px-5 py-2.5 font-medium">Token</th>
                  <th className="px-5 py-2.5 font-medium">Latency</th>
                  <th className="px-5 py-2.5 font-medium">Waktu</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {usage.data.data.map((row) => (
                  <tr key={row.id} className="hover:bg-slate-50/70">
                    <td className="px-5 py-2.5 font-medium text-slate-700">
                      {row.operation}
                    </td>
                    <td className="px-5 py-2.5 text-slate-500">{row.model}</td>
                    <td className="px-5 py-2.5 text-slate-500">
                      {formatNumber(
                        row.prompt_tokens +
                          row.completion_tokens +
                          row.embedding_tokens,
                      )}
                    </td>
                    <td className="px-5 py-2.5 text-slate-500">
                      {formatLatency(row.latency_ms)}
                    </td>
                    <td className="px-5 py-2.5 text-slate-500">
                      {formatDateTime(row.created_at)}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </Card>
    </div>
  )
}
