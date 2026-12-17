import { useState, type FormEvent } from 'react'
import { Boxes, Plus, Trash2 } from 'lucide-react'
import { PageHeader } from '../../components/ui/PageHeader'
import { Card, CardHeader } from '../../components/ui/Card'
import { Button } from '../../components/ui/Button'
import { Field, Input, Select } from '../../components/ui/Field'
import { Badge } from '../../components/ui/Badge'
import { Modal } from '../../components/ui/Modal'
import { EmptyState } from '../../components/ui/EmptyState'
import { Spinner } from '../../components/ui/Spinner'
import { useGetProvidersQuery } from '../../features/rag/providerApi'
import {
  useCreateEmbeddingSpaceMutation,
  useDeleteEmbeddingSpaceMutation,
  useGetEmbeddingSpacesQuery,
} from '../../features/rag/embeddingSpaceApi'
import type {
  RagEmbeddingSpaceOutput,
  RagEmbeddingSpaceRequest,
} from '../../types/dto_rag'
import { getApiErrorMessage } from '../../utils/apiError'
import { formatDate } from '../../utils/format'
import {
  SUPPORTED_DIMENSIONS,
  embeddingDimensionsFor,
  embeddingPresets,
  isSupportedDimension,
} from '../../utils/modelPresets'
import { useToast } from '../../hooks/useToast'

const EMPTY_FORM: RagEmbeddingSpaceRequest = {
  provider: 'openai_compatible',
  model: 'text-embedding-3-small',
  dimensions: 1536,
  distance_metric: 'cosine',
  version: 'v1',
  provider_config_id: null,
  is_active: true,
}

export default function EmbeddingSpacesPage() {
  const toast = useToast()
  const spaces = useGetEmbeddingSpacesQuery()
  const providers = useGetProvidersQuery()
  const [createSpace, createState] = useCreateEmbeddingSpaceMutation()
  const [deleteSpace] = useDeleteEmbeddingSpaceMutation()

  const [modalOpen, setModalOpen] = useState(false)
  const [form, setForm] = useState<RagEmbeddingSpaceRequest>(EMPTY_FORM)
  const [formError, setFormError] = useState<string | null>(null)
  const [actionError, setActionError] = useState<string | null>(null)

  const embeddingProviders =
    providers.data?.data.filter((provider) => provider.kind === 'embedding') ??
    []

  const openCreate = () => {
    setForm(EMPTY_FORM)
    setFormError(null)
    setModalOpen(true)
  }

  const modelPresets = embeddingPresets(form.provider)
  const expectedDimensions = embeddingDimensionsFor(form.model)

  const handleProviderChange = (provider: string) => {
    const first = embeddingPresets(provider)[0]
    setForm({
      ...form,
      provider,
      model: first?.model ?? form.model,
      dimensions: first?.dimensions ?? form.dimensions,
    })
  }

  const handleModelChange = (model: string) => {
    const dimensions = embeddingDimensionsFor(model)
    setForm({ ...form, model, dimensions: dimensions ?? form.dimensions })
  }

  const handleSubmit = async (event: FormEvent) => {
    event.preventDefault()
    setFormError(null)

    if (!form.provider.trim() || !form.model.trim() || !form.dimensions) {
      setFormError('Provider, model, dan dimensi wajib diisi.')
      return
    }

    if (!isSupportedDimension(form.dimensions)) {
      setFormError('Dimensi tidak didukung. Pilih 384, 768, 1024, atau 1536.')
      return
    }

    if (expectedDimensions && expectedDimensions !== form.dimensions) {
      setFormError(
        `Model ${form.model} menghasilkan ${expectedDimensions} dimensi, bukan ${form.dimensions}.`,
      )
      return
    }

    try {
      await createSpace({
        ...form,
        distance_metric: form.distance_metric?.trim() || null,
        version: form.version?.trim() || null,
        provider_config_id: form.provider_config_id || null,
      }).unwrap()
      toast.success('Embedding space berhasil dibuat.')
      setModalOpen(false)
    } catch (err) {
      setFormError(getApiErrorMessage(err, 'Gagal membuat embedding space.'))
    }
  }

  const handleDelete = async (space: RagEmbeddingSpaceOutput) => {
    if (
      !window.confirm(
        `Hapus embedding space ${space.provider} · ${space.model} (${space.dimensions}d)?` +
          '\n\nSpace yang masih dipakai collection tidak dapat dihapus.',
      )
    ) {
      return
    }

    setActionError(null)
    try {
      const result = await deleteSpace(space.id).unwrap()
      toast.success(result.message)
    } catch (err) {
      setActionError(
        getApiErrorMessage(err, 'Gagal menghapus embedding space.'),
      )
    }
  }

  return (
    <div className="space-y-5">
      <PageHeader
        title="Embedding Spaces"
        description="Ruang vektor per model. Collection harus memakai space yang konsisten."
        action={
          <Button onClick={openCreate}>
            <Plus className="size-4" />
            Embedding Space Baru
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
          title="Daftar embedding space"
          description="GET /api/web/rag/embedding-spaces"
        />

        {spaces.isLoading ? (
          <div className="p-5">
            <Spinner label="Memuat embedding space…" />
          </div>
        ) : !spaces.data?.data.length ? (
          <EmptyState
            icon={<Boxes className="size-5" />}
            title="Belum ada embedding space"
            description="Buat space sesuai model embedding yang dipakai provider."
            action={
              <Button size="sm" onClick={openCreate}>
                <Plus className="size-3.5" /> Buat space
              </Button>
            }
          />
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="bg-slate-50 text-slate-500">
                <tr>
                  <th className="px-5 py-2.5 font-medium">Provider</th>
                  <th className="px-5 py-2.5 font-medium">Model</th>
                  <th className="px-5 py-2.5 font-medium">Dimensi</th>
                  <th className="px-5 py-2.5 font-medium">Metrik</th>
                  <th className="px-5 py-2.5 font-medium">Versi</th>
                  <th className="px-5 py-2.5 font-medium">Provider Config</th>
                  <th className="px-5 py-2.5 font-medium">Status</th>
                  <th className="px-5 py-2.5 font-medium">Dibuat</th>
                  <th className="px-5 py-2.5 text-right font-medium">Aksi</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {spaces.data.data.map((space) => (
                  <tr key={space.id} className="hover:bg-slate-50/70">
                    <td className="px-5 py-3 font-medium text-slate-800">
                      {space.provider}
                    </td>
                    <td className="px-5 py-3 font-mono text-[11px] text-slate-600">
                      {space.model}
                    </td>
                    <td className="px-5 py-3 text-slate-500">
                      {space.dimensions}
                    </td>
                    <td className="px-5 py-3 text-slate-500">
                      {space.distance_metric}
                    </td>
                    <td className="px-5 py-3 text-slate-500">
                      {space.version}
                    </td>
                    <td className="px-5 py-3 font-mono text-[10px] text-slate-400">
                      {space.provider_config_id ?? '—'}
                    </td>
                    <td className="px-5 py-3">
                      <Badge tone={space.is_active ? 'success' : 'danger'}>
                        {space.is_active ? 'active' : 'inactive'}
                      </Badge>
                    </td>
                    <td className="px-5 py-3 text-slate-500">
                      {formatDate(space.created_at)}
                    </td>
                    <td className="px-5 py-3">
                      <div className="flex items-center justify-end">
                        <button
                          type="button"
                          onClick={() => void handleDelete(space)}
                          className="rounded p-1.5 text-slate-400 hover:bg-rose-50 hover:text-rose-600"
                          aria-label="Hapus embedding space"
                          title="Hapus embedding space"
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
        )}
      </Card>

      <Modal
        open={modalOpen}
        onClose={() => setModalOpen(false)}
        title="Embedding Space Baru"
        description="POST /api/web/rag/embedding-spaces"
        footer={
          <>
            <Button variant="secondary" onClick={() => setModalOpen(false)}>
              Batal
            </Button>
            <Button type="submit" form="space-form" loading={createState.isLoading}>
              Simpan
            </Button>
          </>
        }
      >
        <form id="space-form" onSubmit={handleSubmit} className="space-y-3">
          {formError ? (
            <div className="rounded-lg border border-rose-200 bg-rose-50 px-3 py-2 text-xs text-rose-700">
              {formError}
            </div>
          ) : null}

          <div className="grid gap-3 sm:grid-cols-2">
            <Field
              label="Provider"
              htmlFor="provider"
              hint="Harus sama dengan jenis provider yang dipakai."
              required
            >
              <Input
                id="provider"
                list="embedding-providers"
                value={form.provider}
                onChange={(event) => handleProviderChange(event.target.value)}
                placeholder="openai_compatible | ollama"
              />
              <datalist id="embedding-providers">
                <option value="openai_compatible" />
                <option value="ollama" />
              </datalist>
            </Field>

            <Field
              label="Model"
              htmlFor="model"
              hint={
                expectedDimensions
                  ? `Output ${expectedDimensions} dimensi.`
                  : 'Ketik bebas atau pilih dari daftar.'
              }
              required
            >
              <Input
                id="model"
                list="embedding-models"
                value={form.model}
                onChange={(event) => handleModelChange(event.target.value)}
              />
              <datalist id="embedding-models">
                {modelPresets.map((preset) => (
                  <option key={preset.model} value={preset.model} />
                ))}
              </datalist>
            </Field>

            <Field
              label="Dimensi"
              htmlFor="dimensions"
              hint="Wajib salah satu: 384, 768, 1024, atau 1536."
              required
            >
              <Input
                id="dimensions"
                type="number"
                list="embedding-dimensions"
                min={1}
                max={4096}
                value={form.dimensions || ''}
                onChange={(event) =>
                  setForm({
                    ...form,
                    dimensions: Number(event.target.value) || 0,
                  })
                }
              />
              <datalist id="embedding-dimensions">
                {SUPPORTED_DIMENSIONS.map((value) => (
                  <option key={value} value={value} />
                ))}
              </datalist>
            </Field>

            <Field label="Distance Metric" htmlFor="metric">
              <Select
                id="metric"
                value={form.distance_metric ?? 'cosine'}
                onChange={(event) =>
                  setForm({ ...form, distance_metric: event.target.value })
                }
              >
                <option value="cosine">cosine</option>
                <option value="l2">l2</option>
                <option value="inner_product">inner_product</option>
              </Select>
            </Field>

            <Field label="Versi" htmlFor="version">
              <Input
                id="version"
                value={form.version ?? ''}
                onChange={(event) =>
                  setForm({ ...form, version: event.target.value })
                }
              />
            </Field>

            <Field label="Provider Config" htmlFor="provider_config">
              <Select
                id="provider_config"
                value={form.provider_config_id ?? ''}
                onChange={(event) =>
                  setForm({
                    ...form,
                    provider_config_id: event.target.value || null,
                  })
                }
              >
                <option value="">Tidak terhubung</option>
                {embeddingProviders.map((provider) => (
                  <option key={provider.id} value={provider.id}>
                    {provider.label ?? provider.model}
                  </option>
                ))}
              </Select>
            </Field>
          </div>

          <label className="flex items-center gap-2 text-xs text-slate-600">
            <input
              type="checkbox"
              className="size-4 rounded border-slate-300"
              checked={form.is_active !== false}
              onChange={(event) =>
                setForm({ ...form, is_active: event.target.checked })
              }
            />
            Aktif
          </label>
        </form>
      </Modal>
    </div>
  )
}
