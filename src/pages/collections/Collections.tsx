import { useState, type FormEvent } from 'react'
import { Pencil, Plus, Search, Trash2 } from 'lucide-react'
import { PageHeader } from '../../components/ui/PageHeader'
import { Card, CardHeader } from '../../components/ui/Card'
import { Button } from '../../components/ui/Button'
import { Field, Input, Select, Textarea } from '../../components/ui/Field'
import { Badge } from '../../components/ui/Badge'
import { statusTone } from '../../utils/statusTone'
import { Modal } from '../../components/ui/Modal'
import { Pagination } from '../../components/ui/Pagination'
import { EmptyState } from '../../components/ui/EmptyState'
import { Spinner } from '../../components/ui/Spinner'
import {
  useCreateCollectionMutation,
  useDeleteCollectionMutation,
  useGetCollectionsQuery,
  useUpdateCollectionMutation,
} from '../../features/rag/collectionApi'
import { useGetEmbeddingSpacesQuery } from '../../features/rag/embeddingSpaceApi'
import { useGetProvidersQuery } from '../../features/rag/providerApi'
import type {
  CreateRagCollectionRequest,
  RagCollectionOutput,
  UpdateRagCollectionRequest,
} from '../../types/dto_rag'
import { getApiErrorMessage } from '../../utils/apiError'
import { formatDate, formatNumber } from '../../utils/format'
import { useToast } from '../../hooks/useToast'

interface FormState {
  name: string
  description: string
  embedding_space_id: string
  llm_provider_config_id: string
  chunk_size: string
  chunk_overlap: string
  chunk_strategy: string
  top_k: string
  similarity_threshold: string
  semantic_weight: string
  keyword_weight: string
  status: string
}

const EMPTY_FORM: FormState = {
  name: '',
  description: '',
  embedding_space_id: '',
  llm_provider_config_id: '',
  chunk_size: '',
  chunk_overlap: '',
  chunk_strategy: '',
  top_k: '',
  similarity_threshold: '',
  semantic_weight: '',
  keyword_weight: '',
  status: '',
}

function toNumber(value: string): number | undefined {
  if (!value.trim()) return undefined
  const parsed = Number(value)
  return Number.isNaN(parsed) ? undefined : parsed
}

export default function CollectionsPage() {
  const toast = useToast()
  const [page, setPage] = useState(1)
  const [searchInput, setSearchInput] = useState('')
  const [search, setSearch] = useState('')
  const [statusFilter, setStatusFilter] = useState('')

  const collections = useGetCollectionsQuery({
    page,
    page_size: 10,
    search: search || undefined,
    status: statusFilter || undefined,
  })
  const embeddingSpaces = useGetEmbeddingSpacesQuery()
  const providers = useGetProvidersQuery()

  const [createCollection, createState] = useCreateCollectionMutation()
  const [updateCollection, updateState] = useUpdateCollectionMutation()
  const [deleteCollection] = useDeleteCollectionMutation()

  const [modalOpen, setModalOpen] = useState(false)
  const [editing, setEditing] = useState<RagCollectionOutput | null>(null)
  const [form, setForm] = useState<FormState>(EMPTY_FORM)
  const [formError, setFormError] = useState<string | null>(null)
  const [actionError, setActionError] = useState<string | null>(null)

  const openCreate = () => {
    setEditing(null)
    setForm(EMPTY_FORM)
    setFormError(null)
    setModalOpen(true)
  }

  const openEdit = (collection: RagCollectionOutput) => {
    setEditing(collection)
    setFormError(null)
    setForm({
      name: collection.name,
      description: collection.description ?? '',
      embedding_space_id: collection.embedding_space_id,
      llm_provider_config_id: collection.llm_provider_config_id ?? '',
      chunk_size: String(collection.chunk_size),
      chunk_overlap: String(collection.chunk_overlap),
      chunk_strategy: collection.chunk_strategy,
      top_k: String(collection.top_k),
      similarity_threshold: String(collection.similarity_threshold),
      semantic_weight: String(collection.semantic_weight),
      keyword_weight: String(collection.keyword_weight),
      status: collection.status,
    })
    setModalOpen(true)
  }

  const handleSearch = (event: FormEvent) => {
    event.preventDefault()
    setPage(1)
    setSearch(searchInput.trim())
  }

  const handleSubmit = async (event: FormEvent) => {
    event.preventDefault()
    setFormError(null)

    if (form.name.trim().length < 2) {
      setFormError('Nama collection minimal 2 karakter.')
      return
    }

    const base = {
      name: form.name.trim(),
      description: form.description.trim() || null,
      llm_provider_config_id: form.llm_provider_config_id || null,
      chunk_size: toNumber(form.chunk_size),
      chunk_overlap: toNumber(form.chunk_overlap),
      chunk_strategy: form.chunk_strategy.trim() || undefined,
      top_k: toNumber(form.top_k),
      similarity_threshold: toNumber(form.similarity_threshold),
      semantic_weight: toNumber(form.semantic_weight),
      keyword_weight: toNumber(form.keyword_weight),
    }

    try {
      if (editing) {
        const payload: UpdateRagCollectionRequest = { ...base }
        if (form.status) payload.status = form.status
        const result = await updateCollection({
          id: editing.id,
          data: payload,
        }).unwrap()
        toast.success(result.message)
      } else {
        if (!form.embedding_space_id) {
          setFormError('Embedding space wajib dipilih.')
          return
        }
        const payload: CreateRagCollectionRequest = {
          ...base,
          embedding_space_id: form.embedding_space_id,
        }
        const result = await createCollection(payload).unwrap()
        toast.success(result.message)
      }
      setModalOpen(false)
    } catch (err) {
      setFormError(getApiErrorMessage(err, 'Gagal menyimpan collection.'))
    }
  }

  const handleDelete = async (collection: RagCollectionOutput) => {
    if (
      !window.confirm(
        `Hapus collection "${collection.name}"? Dokumen di dalamnya ikut terhapus.`,
      )
    ) {
      return
    }

    setActionError(null)
    try {
      const result = await deleteCollection(collection.id).unwrap()
      toast.success(result.message)
      if (collections.data && collections.data.data.length === 1 && page > 1) {
        setPage(page - 1)
      }
    } catch (err) {
      setActionError(getApiErrorMessage(err, 'Gagal menghapus collection.'))
    }
  }

  const llmProviders =
    providers.data?.data.filter((provider) => provider.kind === 'llm') ?? []

  return (
    <div className="space-y-5">
      <PageHeader
        title="Collections"
        description="Kelompokkan dokumen per knowledge base beserta konfigurasi retrieval."
        action={
          <Button onClick={openCreate}>
            <Plus className="size-4" />
            Collection Baru
          </Button>
        }
      />

      {actionError ? (
        <div className="rounded-lg border border-rose-200 bg-rose-50 px-3 py-2 text-xs text-rose-700">
          {actionError}
        </div>
      ) : null}

      <Card>
        <CardHeader
          title="Daftar collection"
          description="GET /api/web/rag/collections"
          action={
            <form onSubmit={handleSearch} className="flex items-center gap-2">
              <div className="relative">
                <Search className="pointer-events-none absolute left-2.5 top-1/2 size-3.5 -translate-y-1/2 text-slate-400" />
                <Input
                  value={searchInput}
                  onChange={(event) => setSearchInput(event.target.value)}
                  placeholder="Cari nama…"
                  className="h-8 w-44 pl-8 text-xs"
                />
              </div>
              <Select
                value={statusFilter}
                onChange={(event) => {
                  setPage(1)
                  setStatusFilter(event.target.value)
                }}
                className="h-8 w-32 text-xs"
                aria-label="Filter status"
              >
                <option value="">Semua status</option>
                <option value="active">Active</option>
                <option value="inactive">Inactive</option>
              </Select>
            </form>
          }
        />

        {collections.isLoading ? (
          <div className="p-5">
            <Spinner label="Memuat collection…" />
          </div>
        ) : collections.isError ? (
          <div className="p-5 text-xs text-rose-600">
            {getApiErrorMessage(collections.error)}
          </div>
        ) : !collections.data?.data.length ? (
          <EmptyState
            title="Belum ada collection"
            description="Buat collection pertama lalu unggah dokumen ke dalamnya."
            action={
              <Button size="sm" onClick={openCreate}>
                <Plus className="size-3.5" /> Buat collection
              </Button>
            }
          />
        ) : (
          <>
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead className="bg-slate-50 text-slate-500">
                  <tr>
                    <th className="px-5 py-2.5 font-medium">Nama</th>
                    <th className="px-5 py-2.5 font-medium">Status</th>
                    <th className="px-5 py-2.5 font-medium">Embedding</th>
                    <th className="px-5 py-2.5 font-medium">Chunk</th>
                    <th className="px-5 py-2.5 font-medium">Dokumen</th>
                    <th className="px-5 py-2.5 font-medium">Dibuat</th>
                    <th className="px-5 py-2.5 text-right font-medium">Aksi</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {collections.data.data.map((collection) => (
                    <tr key={collection.id} className="hover:bg-slate-50/70">
                      <td className="px-5 py-3">
                        <p className="font-medium text-slate-800">
                          {collection.name}
                        </p>
                        <p className="font-mono text-[10px] text-slate-400">
                          {collection.slug}
                        </p>
                      </td>
                      <td className="px-5 py-3">
                        <Badge tone={statusTone(collection.status)}>
                          {collection.status}
                        </Badge>
                      </td>
                      <td className="px-5 py-3 text-slate-500">
                        {collection.embedding_model ?? '—'}
                        {collection.embedding_dimensions
                          ? ` · ${collection.embedding_dimensions}d`
                          : ''}
                      </td>
                      <td className="px-5 py-3 text-slate-500">
                        {collection.chunk_size}/{collection.chunk_overlap}
                      </td>
                      <td className="px-5 py-3 text-slate-500">
                        {formatNumber(collection.document_count)}
                      </td>
                      <td className="px-5 py-3 text-slate-500">
                        {formatDate(collection.created_at)}
                      </td>
                      <td className="px-5 py-3">
                        <div className="flex items-center justify-end gap-1">
                          <button
                            type="button"
                            onClick={() => openEdit(collection)}
                            className="rounded p-1.5 text-slate-400 hover:bg-slate-100 hover:text-slate-700"
                            aria-label="Edit"
                          >
                            <Pencil className="size-3.5" />
                          </button>
                          <button
                            type="button"
                            onClick={() => void handleDelete(collection)}
                            className="rounded p-1.5 text-slate-400 hover:bg-rose-50 hover:text-rose-600"
                            aria-label="Hapus"
                          >
                            <Trash2 className="size-3.5" />
                          </button>
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
            <Pagination
              pagination={collections.data.pagination}
              onPageChange={setPage}
              disabled={collections.isFetching}
            />
          </>
        )}
      </Card>

      <Modal
        open={modalOpen}
        onClose={() => setModalOpen(false)}
        title={editing ? 'Edit Collection' : 'Collection Baru'}
        description={
          editing
            ? 'PATCH /api/web/rag/collections/{id}'
            : 'POST /api/web/rag/collections'
        }
        size="lg"
        footer={
          <>
            <Button variant="secondary" onClick={() => setModalOpen(false)}>
              Batal
            </Button>
            <Button
              type="submit"
              form="collection-form"
              loading={createState.isLoading || updateState.isLoading}
            >
              Simpan
            </Button>
          </>
        }
      >
        <form
          id="collection-form"
          onSubmit={handleSubmit}
          className="space-y-3"
        >
          {formError ? (
            <div className="rounded-lg border border-rose-200 bg-rose-50 px-3 py-2 text-xs text-rose-700">
              {formError}
            </div>
          ) : null}

          <div className="grid gap-3 sm:grid-cols-2">
            <Field label="Nama" htmlFor="name" required>
              <Input
                id="name"
                value={form.name}
                onChange={(event) =>
                  setForm({ ...form, name: event.target.value })
                }
                placeholder="Dokumen Produk"
              />
            </Field>

            {editing ? (
              <Field label="Status" htmlFor="status">
                <Select
                  id="status"
                  value={form.status}
                  onChange={(event) =>
                    setForm({ ...form, status: event.target.value })
                  }
                >
                  <option value="active">active</option>
                  <option value="inactive">inactive</option>
                </Select>
              </Field>
            ) : (
              <Field label="Embedding Space" htmlFor="space" required>
                <Select
                  id="space"
                  value={form.embedding_space_id}
                  onChange={(event) =>
                    setForm({ ...form, embedding_space_id: event.target.value })
                  }
                >
                  <option value="">Pilih embedding space…</option>
                  {embeddingSpaces.data?.data.map((space) => (
                    <option key={space.id} value={space.id}>
                      {space.provider} · {space.model} ({space.dimensions}d)
                    </option>
                  ))}
                </Select>
              </Field>
            )}

            <Field label="LLM Provider (opsional)" htmlFor="llm">
              <Select
                id="llm"
                value={form.llm_provider_config_id}
                onChange={(event) =>
                  setForm({
                    ...form,
                    llm_provider_config_id: event.target.value,
                  })
                }
              >
                <option value="">Default tenant</option>
                {llmProviders.map((provider) => (
                  <option key={provider.id} value={provider.id}>
                    {provider.label ?? provider.model}
                  </option>
                ))}
              </Select>
            </Field>

            <Field label="Strategi chunk" htmlFor="strategy">
              <Input
                id="strategy"
                value={form.chunk_strategy}
                onChange={(event) =>
                  setForm({ ...form, chunk_strategy: event.target.value })
                }
                placeholder="fixed"
              />
            </Field>
          </div>

          <Field label="Deskripsi" htmlFor="description">
            <Textarea
              id="description"
              rows={2}
              value={form.description}
              onChange={(event) =>
                setForm({ ...form, description: event.target.value })
              }
            />
          </Field>

          <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-5">
            <Field label="Chunk size" htmlFor="chunk_size">
              <Input
                id="chunk_size"
                type="number"
                min={100}
                max={8000}
                value={form.chunk_size}
                onChange={(event) =>
                  setForm({ ...form, chunk_size: event.target.value })
                }
                placeholder="700"
              />
            </Field>
            <Field label="Overlap" htmlFor="chunk_overlap">
              <Input
                id="chunk_overlap"
                type="number"
                min={0}
                max={7999}
                value={form.chunk_overlap}
                onChange={(event) =>
                  setForm({ ...form, chunk_overlap: event.target.value })
                }
                placeholder="100"
              />
            </Field>
            <Field label="Top K" htmlFor="top_k">
              <Input
                id="top_k"
                type="number"
                min={1}
                max={50}
                value={form.top_k}
                onChange={(event) =>
                  setForm({ ...form, top_k: event.target.value })
                }
                placeholder="5"
              />
            </Field>
            <Field label="Threshold" htmlFor="threshold">
              <Input
                id="threshold"
                type="number"
                step="0.01"
                min={0}
                max={1}
                value={form.similarity_threshold}
                onChange={(event) =>
                  setForm({
                    ...form,
                    similarity_threshold: event.target.value,
                  })
                }
                placeholder="0.25"
              />
            </Field>
            <Field label="Semantic w." htmlFor="semantic">
              <Input
                id="semantic"
                type="number"
                step="0.01"
                min={0}
                max={1}
                value={form.semantic_weight}
                onChange={(event) =>
                  setForm({ ...form, semantic_weight: event.target.value })
                }
                placeholder="0.5"
              />
            </Field>
            <Field label="Keyword w." htmlFor="keyword">
              <Input
                id="keyword"
                type="number"
                step="0.01"
                min={0}
                max={1}
                value={form.keyword_weight}
                onChange={(event) =>
                  setForm({ ...form, keyword_weight: event.target.value })
                }
                placeholder="0.5"
              />
            </Field>
          </div>
        </form>
      </Modal>
    </div>
  )
}
