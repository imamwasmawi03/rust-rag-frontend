import { useState, type FormEvent } from 'react'
import { ExternalLink, Search as SearchIcon, Sparkles } from 'lucide-react'
import { PageHeader } from '../../components/ui/PageHeader'
import { Card, CardBody, CardHeader } from '../../components/ui/Card'
import { Button } from '../../components/ui/Button'
import { Field, Input, Select, Textarea } from '../../components/ui/Field'
import { Badge } from '../../components/ui/Badge'
import { Spinner } from '../../components/ui/Spinner'
import { EmptyState } from '../../components/ui/EmptyState'
import { useGetCollectionsQuery } from '../../features/rag/collectionApi'
import {
  useSearchHybridMutation,
  useSearchMutation,
} from '../../features/rag/searchApi'
import type { RagSearchOutput } from '../../types/dto_rag'
import { getApiErrorMessage } from '../../utils/apiError'

export default function SearchPage() {
  const collections = useGetCollectionsQuery({ page: 1, page_size: 100 })
  const [runSearch, searchState] = useSearchMutation()
  const [runHybrid, hybridState] = useSearchHybridMutation()

  const [query, setQuery] = useState('')
  const [collectionId, setCollectionId] = useState('')
  const [topK, setTopK] = useState('5')
  const [rerank, setRerank] = useState(false)
  const [hybrid, setHybrid] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [result, setResult] = useState<RagSearchOutput | null>(null)

  const isLoading = searchState.isLoading || hybridState.isLoading

  const handleSubmit = async (event: FormEvent) => {
    event.preventDefault()
    setError(null)

    if (!query.trim()) {
      setError('Query wajib diisi.')
      return
    }

    const payload = {
      query: query.trim(),
      collection_id: collectionId || null,
      top_k: Number(topK) || undefined,
      rerank,
    }

    try {
      const data = hybrid
        ? await runHybrid(payload).unwrap()
        : await runSearch(payload).unwrap()
      setResult(data)
    } catch (err) {
      setResult(null)
      setError(getApiErrorMessage(err, 'Pencarian gagal.'))
    }
  }

  return (
    <div className="space-y-6">
      <PageHeader
        title="Pencarian RAG"
        description="Semantic (pgvector) + keyword (FTS) yang digabung dengan RRF."
      />

      <Card>
        <CardBody>
          <form onSubmit={handleSubmit} className="space-y-4">
            {error ? (
              <div className="rounded-lg border border-rose-200 bg-rose-50 px-3 py-2 text-xs text-rose-700">
                {error}
              </div>
            ) : null}

            <Field label="Query" htmlFor="query" required>
              <Textarea
                id="query"
                rows={3}
                placeholder="Contoh: apa kebijakan retur barang?"
                value={query}
                onChange={(event) => setQuery(event.target.value)}
              />
            </Field>

            <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
              <Field label="Collection" htmlFor="collection">
                <Select
                  id="collection"
                  value={collectionId}
                  onChange={(event) => setCollectionId(event.target.value)}
                >
                  <option value="">Semua collection aktif</option>
                  {collections.data?.data.map((collection) => (
                    <option key={collection.id} value={collection.id}>
                      {collection.name}
                    </option>
                  ))}
                </Select>
              </Field>

              <Field label="Top K" htmlFor="top_k">
                <Input
                  id="top_k"
                  type="number"
                  min={1}
                  max={50}
                  value={topK}
                  onChange={(event) => setTopK(event.target.value)}
                />
              </Field>

              <label className="flex items-end gap-2 pb-2 text-xs text-slate-600">
                <input
                  type="checkbox"
                  className="size-4 rounded border-slate-300"
                  checked={hybrid}
                  onChange={(event) => setHybrid(event.target.checked)}
                />
                Hybrid (semantic + keyword)
              </label>

              <label className="flex items-end gap-2 pb-2 text-xs text-slate-600">
                <input
                  type="checkbox"
                  className="size-4 rounded border-slate-300"
                  checked={rerank}
                  onChange={(event) => setRerank(event.target.checked)}
                />
                Rerank
              </label>
            </div>

            <div className="flex justify-end">
              <Button type="submit" loading={isLoading}>
                <SearchIcon className="size-4" />
                Cari
              </Button>
            </div>
          </form>
        </CardBody>
      </Card>

      {isLoading ? (
        <Card>
          <CardBody>
            <Spinner label="Mencari dokumen…" />
          </CardBody>
        </Card>
      ) : result ? (
        <Card>
          <CardHeader
            title={`${result.total} hasil`}
            description={`Mode: ${result.mode}`}
            action={<Badge tone="brand">{result.mode}</Badge>}
          />
          {result.data.length === 0 ? (
            <EmptyState
              title="Tidak ada hasil"
              description="Coba ubah query atau turunkan similarity threshold."
            />
          ) : (
            <ul className="divide-y divide-slate-100">
              {result.data.map((hit, index) => (
                <li key={hit.chunk_id} className="space-y-2 px-5 py-4">
                  <div className="flex flex-wrap items-center gap-2">
                    <Badge tone="brand">#{index + 1}</Badge>
                    <p className="text-sm font-medium text-slate-800">
                      {hit.source.document_title}
                    </p>
                    <span className="text-[11px] text-slate-400">
                      chunk {hit.chunk_index}
                      {hit.page_number ? ` · hal. ${hit.page_number}` : ''}
                    </span>
                    <span className="ml-auto font-mono text-[11px] text-emerald-600">
                      score {hit.score.toFixed(4)}
                    </span>
                  </div>

                  <p className="whitespace-pre-line text-xs leading-relaxed text-slate-600">
                    {hit.content}
                  </p>

                  <div className="flex flex-wrap items-center gap-3 text-[11px] text-slate-400">
                    {hit.semantic_score !== null ? (
                      <span className="inline-flex items-center gap-1">
                        <Sparkles className="size-3" /> semantic{' '}
                        {hit.semantic_score.toFixed(3)}
                      </span>
                    ) : null}
                    {hit.keyword_score !== null ? (
                      <span>keyword {hit.keyword_score.toFixed(3)}</span>
                    ) : null}
                    {hit.source.url ? (
                      <a
                        href={hit.source.url}
                        target="_blank"
                        rel="noreferrer"
                        className="inline-flex items-center gap-1 text-brand-600 hover:underline"
                      >
                        <ExternalLink className="size-3" /> sumber
                      </a>
                    ) : null}
                  </div>
                </li>
              ))}
            </ul>
          )}
        </Card>
      ) : null}
    </div>
  )
}
