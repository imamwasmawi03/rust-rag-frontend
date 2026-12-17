import { useState, type ReactNode } from 'react'
import { BarChart3, Cpu, Database, Gauge, Timer } from 'lucide-react'
import { PageHeader } from '../../components/ui/PageHeader'
import { Card, CardBody, CardHeader } from '../../components/ui/Card'
import { Select } from '../../components/ui/Field'
import { Badge } from '../../components/ui/Badge'
import { statusTone } from '../../utils/statusTone'
import { Pagination } from '../../components/ui/Pagination'
import { EmptyState } from '../../components/ui/EmptyState'
import { Spinner } from '../../components/ui/Spinner'
import {
  useGetUsageQuery,
  useGetUsageSummaryQuery,
} from '../../features/rag/usageApi'
import { useGetCollectionsQuery } from '../../features/rag/collectionApi'
import { getApiErrorMessage } from '../../utils/apiError'
import {
  formatDateTime,
  formatLatency,
  formatNumber,
} from '../../utils/format'

function SummaryTile({
  label,
  value,
  icon,
}: {
  label: string
  value: ReactNode
  icon: ReactNode
}) {
  return (
    <div className="rounded-lg border border-slate-200 bg-white p-4">
      <div className="flex items-center justify-between">
        <p className="text-xs text-slate-500">{label}</p>
        <span className="text-brand-500">{icon}</span>
      </div>
      <p className="mt-1 text-xl font-semibold text-slate-900">{value}</p>
    </div>
  )
}

export default function UsagePage() {
  const [days, setDays] = useState(30)
  const [page, setPage] = useState(1)
  const [operation, setOperation] = useState('')
  const [collectionId, setCollectionId] = useState('')

  const summary = useGetUsageSummaryQuery({ days })
  const collections = useGetCollectionsQuery({ page: 1, page_size: 100 })
  const usage = useGetUsageQuery({
    page,
    page_size: 20,
    operation: operation || undefined,
    collection_id: collectionId || undefined,
  })

  const operations = [
    'chat',
    'search',
    'indexing',
    'embedding',
    'rerank',
  ]

  const maxRequests = Math.max(
    1,
    ...(summary.data?.data.by_operation.map((item) => item.requests) ?? [0]),
  )

  const collectionName = (id: string | null) => {
    if (!id) return '—'
    return (
      collections.data?.data.find((item) => item.id === id)?.name ??
      `${id.slice(0, 8)}…`
    )
  }

  return (
    <div className="space-y-5">
      <PageHeader
        title="Usage"
        description="Log token, vektor, dan latency per operasi RAG."
        action={
          <Select
            value={String(days)}
            onChange={(event) => setDays(Number(event.target.value))}
            className="h-8 w-32 text-xs"
            aria-label="Rentang hari"
          >
            <option value="7">7 hari</option>
            <option value="30">30 hari</option>
            <option value="90">90 hari</option>
            <option value="365">365 hari</option>
          </Select>
        }
      />

      {summary.isError ? (
        <div className="rounded-lg border border-rose-200 bg-rose-50 px-3 py-2 text-xs text-rose-700">
          {getApiErrorMessage(summary.error)}
        </div>
      ) : null}

      <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-5">
        <SummaryTile
          label="Total request"
          value={
            summary.isLoading
              ? '…'
              : formatNumber(summary.data?.data.total_requests)
          }
          icon={<BarChart3 className="size-4" />}
        />
        <SummaryTile
          label="Prompt tokens"
          value={formatNumber(summary.data?.data.total_prompt_tokens)}
          icon={<Cpu className="size-4" />}
        />
        <SummaryTile
          label="Completion tokens"
          value={formatNumber(summary.data?.data.total_completion_tokens)}
          icon={<Cpu className="size-4" />}
        />
        <SummaryTile
          label="Embedding tokens"
          value={formatNumber(summary.data?.data.total_embedding_tokens)}
          icon={<Database className="size-4" />}
        />
        <SummaryTile
          label="Avg latency"
          value={formatLatency(summary.data?.data.avg_latency_ms)}
          icon={<Gauge className="size-4" />}
        />
      </div>

      <Card>
        <CardHeader
          title="Per operasi"
          description={
            summary.data
              ? `${new Date(summary.data.data.from).toLocaleDateString('id-ID')} — ${new Date(summary.data.data.to).toLocaleDateString('id-ID')}`
              : 'Ringkasan'
          }
        />
        <CardBody className="space-y-3">
          {summary.isLoading ? (
            <Spinner label="Memuat ringkasan…" />
          ) : !summary.data?.data.by_operation.length ? (
            <p className="text-xs text-slate-400">Belum ada data.</p>
          ) : (
            summary.data.data.by_operation.map((item) => (
              <div key={item.operation} className="space-y-1">
                <div className="flex items-center justify-between text-xs">
                  <span className="font-medium text-slate-700">
                    {item.operation}
                  </span>
                  <span className="text-slate-500">
                    {formatNumber(item.requests)} req ·{' '}
                    {formatNumber(
                      item.prompt_tokens +
                        item.completion_tokens +
                        item.embedding_tokens,
                    )}{' '}
                    token
                  </span>
                </div>
                <div className="h-1.5 w-full overflow-hidden rounded-full bg-slate-100">
                  <div
                    className="h-full rounded-full bg-brand-500"
                    style={{
                      width: `${Math.max(4, (item.requests / maxRequests) * 100)}%`,
                    }}
                  />
                </div>
              </div>
            ))
          )}
        </CardBody>
      </Card>

      <Card>
        <CardHeader
          title="Riwayat usage"
          description="GET /api/web/rag/usage"
          action={
            <div className="flex items-center gap-2">
              <Select
                value={operation}
                onChange={(event) => {
                  setPage(1)
                  setOperation(event.target.value)
                }}
                className="h-8 w-32 text-xs"
                aria-label="Filter operasi"
              >
                <option value="">Semua operasi</option>
                {operations.map((value) => (
                  <option key={value} value={value}>
                    {value}
                  </option>
                ))}
              </Select>
              <Select
                value={collectionId}
                onChange={(event) => {
                  setPage(1)
                  setCollectionId(event.target.value)
                }}
                className="h-8 w-40 text-xs"
                aria-label="Filter collection"
              >
                <option value="">Semua collection</option>
                {collections.data?.data.map((collection) => (
                  <option key={collection.id} value={collection.id}>
                    {collection.name}
                  </option>
                ))}
              </Select>
            </div>
          }
        />

        {usage.isLoading ? (
          <div className="p-5">
            <Spinner label="Memuat riwayat…" />
          </div>
        ) : !usage.data?.data.length ? (
          <EmptyState
            title="Belum ada riwayat"
            description="Log akan muncul setelah chat, pencarian, atau indexing berjalan."
          />
        ) : (
          <>
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead className="bg-slate-50 text-slate-500">
                  <tr>
                    <th className="px-5 py-2.5 font-medium">Operasi</th>
                    <th className="px-5 py-2.5 font-medium">Collection</th>
                    <th className="px-5 py-2.5 font-medium">Provider / Model</th>
                    <th className="px-5 py-2.5 font-medium">Token</th>
                    <th className="px-5 py-2.5 font-medium">Vektor</th>
                    <th className="px-5 py-2.5 font-medium">Latency</th>
                    <th className="px-5 py-2.5 font-medium">Status</th>
                    <th className="px-5 py-2.5 font-medium">Waktu</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {usage.data.data.map((row) => (
                    <tr key={row.id} className="hover:bg-slate-50/70">
                      <td className="px-5 py-2.5 font-medium text-slate-700">
                        {row.operation}
                      </td>
                      <td className="px-5 py-2.5 text-slate-500">
                        {collectionName(row.collection_id)}
                      </td>
                      <td className="px-5 py-2.5 text-slate-500">
                        {row.provider}
                        <span className="text-slate-400"> · {row.model}</span>
                      </td>
                      <td className="px-5 py-2.5 text-slate-500">
                        {formatNumber(
                          row.prompt_tokens +
                            row.completion_tokens +
                            row.embedding_tokens,
                        )}
                      </td>
                      <td className="px-5 py-2.5 text-slate-500">
                        {formatNumber(row.vector_count)}
                      </td>
                      <td className="px-5 py-2.5 text-slate-500">
                        <span className="inline-flex items-center gap-1">
                          <Timer className="size-3" />
                          {formatLatency(row.latency_ms)}
                        </span>
                      </td>
                      <td className="px-5 py-2.5">
                        <Badge tone={statusTone(row.status)}>{row.status}</Badge>
                      </td>
                      <td className="px-5 py-2.5 text-slate-500">
                        {formatDateTime(row.created_at)}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
            <Pagination
              pagination={usage.data.pagination}
              onPageChange={setPage}
              disabled={usage.isFetching}
            />
          </>
        )}
      </Card>
    </div>
  )
}
