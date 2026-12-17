import { useMemo, useState, type FormEvent } from 'react'
import {
  CloudUpload,
  Link2,
  RefreshCw,
  Search,
  Trash2,
  Upload,
} from 'lucide-react'
import { PageHeader } from '../../components/ui/PageHeader'
import { Card, CardHeader } from '../../components/ui/Card'
import { Button } from '../../components/ui/Button'
import { Field, Input, Select } from '../../components/ui/Field'
import { Badge } from '../../components/ui/Badge'
import { statusTone } from '../../utils/statusTone'
import { Modal } from '../../components/ui/Modal'
import { Pagination } from '../../components/ui/Pagination'
import { EmptyState } from '../../components/ui/EmptyState'
import { Spinner } from '../../components/ui/Spinner'
import {
  useDeleteDocumentMutation,
  useGetDocumentsQuery,
  useIngestUrlMutation,
  useReindexDocumentMutation,
  useUploadDocumentMutation,
} from '../../features/rag/documentApi'
import { useGetCollectionsQuery } from '../../features/rag/collectionApi'
import { getApiErrorMessage } from '../../utils/apiError'
import { formatBytes, formatDateTime } from '../../utils/format'
import { cn } from '../../utils/cn'
import { useToast } from '../../hooks/useToast'

type UploadMode = 'file' | 'url'

export default function DocumentsPage() {
  const toast = useToast()
  const [page, setPage] = useState(1)
  const [searchInput, setSearchInput] = useState('')
  const [search, setSearch] = useState('')
  const [statusFilter, setStatusFilter] = useState('')
  const [collectionFilter, setCollectionFilter] = useState('')

  const collections = useGetCollectionsQuery({ page: 1, page_size: 100 })
  const documents = useGetDocumentsQuery(
    {
      page,
      page_size: 10,
      search: search || undefined,
      status: statusFilter || undefined,
      collection_id: collectionFilter || undefined,
    },
    {
      pollingInterval: 8_000,
    },
  )

  const [uploadDocument, uploadState] = useUploadDocumentMutation()
  const [ingestUrl, ingestState] = useIngestUrlMutation()
  const [reindexDocument, reindexState] = useReindexDocumentMutation()
  const [deleteDocument] = useDeleteDocumentMutation()

  const [modalOpen, setModalOpen] = useState(false)
  const [mode, setMode] = useState<UploadMode>('file')
  const [collectionId, setCollectionId] = useState('')
  const [title, setTitle] = useState('')
  const [file, setFile] = useState<File | null>(null)
  const [url, setUrl] = useState('')
  const [formError, setFormError] = useState<string | null>(null)
  const [actionError, setActionError] = useState<string | null>(null)

  const collectionName = useMemo(() => {
    const map = new Map(
      (collections.data?.data ?? []).map((item) => [item.id, item.name]),
    )
    return (id: string) => map.get(id) ?? id.slice(0, 8)
  }, [collections.data?.data])

  const openUpload = () => {
    setMode('file')
    setCollectionId(collectionFilter || '')
    setTitle('')
    setFile(null)
    setUrl('')
    setFormError(null)
    setModalOpen(true)
  }

  const handleSearch = (event: FormEvent) => {
    event.preventDefault()
    setPage(1)
    setSearch(searchInput.trim())
  }

  const handleUpload = async (event: FormEvent) => {
    event.preventDefault()
    setFormError(null)

    if (!collectionId) {
      setFormError('Collection wajib dipilih.')
      return
    }

    try {
      if (mode === 'file') {
        if (!file) {
          setFormError('Pilih file dokumen terlebih dahulu.')
          return
        }
        const result = await uploadDocument({
          collection_id: collectionId,
          title: title.trim() || undefined,
          file,
        }).unwrap()
        toast.success(result.message)
      } else {
        if (!url.trim()) {
          setFormError('URL wajib diisi.')
          return
        }
        const result = await ingestUrl({
          collection_id: collectionId,
          url: url.trim(),
          title: title.trim() || undefined,
        }).unwrap()
        toast.success(result.message)
      }
      setModalOpen(false)
    } catch (err) {
      setFormError(getApiErrorMessage(err, 'Gagal mengirim dokumen.'))
    }
  }

  const handleReindex = async (id: string) => {
    setActionError(null)
    try {
      const result = await reindexDocument(id).unwrap()
      toast.success(result.message)
    } catch (err) {
      setActionError(getApiErrorMessage(err, 'Gagal re-index dokumen.'))
    }
  }

  const handleDelete = async (id: string, documentTitle: string) => {
    if (!window.confirm(`Hapus dokumen "${documentTitle}"?`)) return

    setActionError(null)
    try {
      const result = await deleteDocument(id).unwrap()
      toast.success(result.message)
      if (documents.data && documents.data.data.length === 1 && page > 1) {
        setPage(page - 1)
      }
    } catch (err) {
      setActionError(getApiErrorMessage(err, 'Gagal menghapus dokumen.'))
    }
  }

  const isBusy = uploadState.isLoading || ingestState.isLoading

  return (
    <div className="space-y-5">
      <PageHeader
        title="Dokumen"
        description="Unggah file atau URL; worker backend akan mengekstrak dan mengindeks chunk."
        action={
          <Button onClick={openUpload}>
            <Upload className="size-4" />
            Unggah Dokumen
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
          title="Daftar dokumen"
          description="Status diperbarui otomatis setiap 8 detik."
          action={
            <form
              onSubmit={handleSearch}
              className="flex flex-wrap items-center gap-2"
            >
              <div className="relative">
                <Search className="pointer-events-none absolute left-2.5 top-1/2 size-3.5 -translate-y-1/2 text-slate-400" />
                <Input
                  value={searchInput}
                  onChange={(event) => setSearchInput(event.target.value)}
                  placeholder="Cari judul…"
                  className="h-8 w-40 pl-8 text-xs"
                />
              </div>
              <Select
                value={collectionFilter}
                onChange={(event) => {
                  setPage(1)
                  setCollectionFilter(event.target.value)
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
                <option value="pending">pending</option>
                <option value="processing">processing</option>
                <option value="indexed">indexed</option>
                <option value="failed">failed</option>
              </Select>
            </form>
          }
        />

        {documents.isLoading ? (
          <div className="p-5">
            <Spinner label="Memuat dokumen…" />
          </div>
        ) : documents.isError ? (
          <div className="p-5 text-xs text-rose-600">
            {getApiErrorMessage(documents.error)}
          </div>
        ) : !documents.data?.data.length ? (
          <EmptyState
            title="Belum ada dokumen"
            description="Unggah PDF, DOCX, TXT, MD, HTML, CSV, atau JSON."
            action={
              <Button size="sm" onClick={openUpload}>
                <CloudUpload className="size-3.5" /> Unggah dokumen
              </Button>
            }
          />
        ) : (
          <>
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead className="bg-slate-50 text-slate-500">
                  <tr>
                    <th className="px-5 py-2.5 font-medium">Dokumen</th>
                    <th className="px-5 py-2.5 font-medium">Collection</th>
                    <th className="px-5 py-2.5 font-medium">Sumber</th>
                    <th className="px-5 py-2.5 font-medium">Status</th>
                    <th className="px-5 py-2.5 font-medium">Chunk</th>
                    <th className="px-5 py-2.5 font-medium">Ukuran</th>
                    <th className="px-5 py-2.5 font-medium">Diperbarui</th>
                    <th className="px-5 py-2.5 text-right font-medium">Aksi</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {documents.data.data.map((document) => (
                    <tr key={document.id} className="hover:bg-slate-50/70">
                      <td className="max-w-[240px] px-5 py-3">
                        <p className="truncate font-medium text-slate-800">
                          {document.title}
                        </p>
                        <p className="truncate text-[10px] text-slate-400">
                          {document.original_filename ?? document.id}
                        </p>
                        {document.error_message ? (
                          <p className="mt-0.5 truncate text-[10px] text-rose-500">
                            {document.error_message}
                          </p>
                        ) : null}
                      </td>
                      <td className="px-5 py-3 text-slate-500">
                        {collectionName(document.collection_id)}
                      </td>
                      <td className="px-5 py-3 text-slate-500">
                        <span className="inline-flex items-center gap-1">
                          {document.source_type === 'url' ? (
                            <Link2 className="size-3" />
                          ) : (
                            <CloudUpload className="size-3" />
                          )}
                          {document.source_type}
                        </span>
                        {document.page_count ? (
                          <span className="ml-1 text-[10px] text-slate-400">
                            · {document.page_count} hal.
                          </span>
                        ) : null}
                      </td>
                      <td className="px-5 py-3">
                        <Badge tone={statusTone(document.status)}>
                          {document.status}
                        </Badge>
                      </td>
                      <td className="px-5 py-3 text-slate-500">
                        {document.chunk_count}
                      </td>
                      <td className="px-5 py-3 text-slate-500">
                        {formatBytes(document.file_size)}
                      </td>
                      <td className="px-5 py-3 text-slate-500">
                        {formatDateTime(document.updated_at)}
                      </td>
                      <td className="px-5 py-3">
                        <div className="flex items-center justify-end gap-1">
                          <button
                            type="button"
                            disabled={reindexState.isLoading}
                            onClick={() => void handleReindex(document.id)}
                            className="rounded p-1.5 text-slate-400 hover:bg-slate-100 hover:text-slate-700 disabled:opacity-40"
                            aria-label="Re-index"
                          >
                            <RefreshCw className="size-3.5" />
                          </button>
                          <button
                            type="button"
                            onClick={() =>
                              void handleDelete(document.id, document.title)
                            }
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
              pagination={documents.data.pagination}
              onPageChange={setPage}
              disabled={documents.isFetching}
            />
          </>
        )}
      </Card>

      <Modal
        open={modalOpen}
        onClose={() => setModalOpen(false)}
        title="Unggah Dokumen"
        description="POST /api/web/rag/documents/upload atau /ingest-url"
        footer={
          <>
            <Button variant="secondary" onClick={() => setModalOpen(false)}>
              Batal
            </Button>
            <Button type="submit" form="upload-form" loading={isBusy}>
              Kirim
            </Button>
          </>
        }
      >
        <form id="upload-form" onSubmit={handleUpload} className="space-y-3">
          {formError ? (
            <div className="rounded-lg border border-rose-200 bg-rose-50 px-3 py-2 text-xs text-rose-700">
              {formError}
            </div>
          ) : null}

          <div className="flex gap-2">
            {(
              [
                { value: 'file', label: 'File', icon: CloudUpload },
                { value: 'url', label: 'URL', icon: Link2 },
              ] as const
            ).map(({ value, label, icon: Icon }) => (
              <button
                key={value}
                type="button"
                onClick={() => setMode(value)}
                className={cn(
                  'inline-flex items-center gap-1.5 rounded-lg border px-3 py-1.5 text-xs font-medium',
                  mode === value
                    ? 'border-brand-200 bg-brand-50 text-brand-700'
                    : 'border-slate-200 text-slate-600 hover:bg-slate-50',
                )}
              >
                <Icon className="size-3.5" />
                {label}
              </button>
            ))}
          </div>

          <Field label="Collection" htmlFor="collection_id" required>
            <Select
              id="collection_id"
              value={collectionId}
              onChange={(event) => setCollectionId(event.target.value)}
            >
              <option value="">Pilih collection…</option>
              {collections.data?.data.map((collection) => (
                <option key={collection.id} value={collection.id}>
                  {collection.name}
                </option>
              ))}
            </Select>
          </Field>

          <Field label="Judul (opsional)" htmlFor="title">
            <Input
              id="title"
              value={title}
              onChange={(event) => setTitle(event.target.value)}
              placeholder="Default: nama file"
            />
          </Field>

          {mode === 'file' ? (
            <Field
              label="File"
              htmlFor="file"
              hint="PDF, DOCX, TXT, MD, HTML, CSV, atau JSON (maks. 25 MB)."
              required
            >
              <input
                id="file"
                type="file"
                onChange={(event) => setFile(event.target.files?.[0] ?? null)}
                className="w-full rounded-lg border border-dashed border-slate-300 px-3 py-3 text-xs text-slate-600 file:mr-3 file:rounded-md file:border-0 file:bg-brand-50 file:px-3 file:py-1.5 file:text-xs file:font-medium file:text-brand-700"
              />
            </Field>
          ) : (
            <Field
              label="URL"
              htmlFor="url"
              hint="Host harus diizinkan backend (SSRF allowlist)."
              required
            >
              <Input
                id="url"
                type="url"
                value={url}
                onChange={(event) => setUrl(event.target.value)}
                placeholder="https://contoh.com/dokumen"
              />
            </Field>
          )}
        </form>
      </Modal>
    </div>
  )
}
