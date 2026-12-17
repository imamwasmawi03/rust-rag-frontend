import { useState, type FormEvent } from 'react'
import { Activity, Lightbulb, Pencil, Plus, Plug, Trash2, Zap } from 'lucide-react'
import { PageHeader } from '../../components/ui/PageHeader'
import { Card, CardHeader } from '../../components/ui/Card'
import { Button } from '../../components/ui/Button'
import { Field, Input, Select } from '../../components/ui/Field'
import { Badge } from '../../components/ui/Badge'
import { Modal } from '../../components/ui/Modal'
import { EmptyState } from '../../components/ui/EmptyState'
import { Spinner } from '../../components/ui/Spinner'
import {
  useCreateProviderMutation,
  useDeleteProviderMutation,
  useGetProvidersHealthQuery,
  useGetProvidersQuery,
  useTestProviderMutation,
  useUpdateProviderMutation,
} from '../../features/rag/providerApi'
import type {
  RagProviderConfigOutput,
  RagProviderConfigRequest,
} from '../../types/dto_rag'
import { getApiErrorMessage } from '../../utils/apiError'
import { formatLatency } from '../../utils/format'
import { cn } from '../../utils/cn'
import {
  DEFAULT_PROVIDER_BASE_URL,
  HOST_OLLAMA_BASE_URL,
  LOCAL_OLLAMA_BASE_URL,
  SUPPORTED_DIMENSIONS,
  isSupportedDimension,
  loopbackHint,
  presetsFor,
} from '../../utils/modelPresets'
import { useToast } from '../../hooks/useToast'

const EMPTY_FORM: RagProviderConfigRequest = {
  kind: 'llm',
  provider: 'ollama',
  label: '',
  base_url: LOCAL_OLLAMA_BASE_URL,
  api_key: '',
  model: 'llama3.1',
  dimensions: null,
  timeout_secs: 120,
  max_retries: 2,
  is_default: false,
  is_active: true,
}

export default function ProvidersPage() {
  const toast = useToast()
  const providers = useGetProvidersQuery()
  const health = useGetProvidersHealthQuery()
  const [createProvider, createState] = useCreateProviderMutation()
  const [updateProvider, updateState] = useUpdateProviderMutation()
  const [deleteProvider] = useDeleteProviderMutation()
  const [testProvider, testState] = useTestProviderMutation()

  const [modalOpen, setModalOpen] = useState(false)
  const [editingId, setEditingId] = useState<string | null>(null)
  const [form, setForm] = useState<RagProviderConfigRequest>(EMPTY_FORM)
  const [formError, setFormError] = useState<string | null>(null)
  const [actionError, setActionError] = useState<string | null>(null)
  const [testingId, setTestingId] = useState<string | null>(null)

  const healthById = new Map(
    (health.data?.data ?? []).map((item) => [item.provider_config_id, item]),
  )

  const presets = presetsFor(form.kind, form.provider)
  const selectedPreset = presets.find(
    (preset) => preset.model === form.model.trim(),
  )

  const openCreate = () => {
    setEditingId(null)
    setForm(EMPTY_FORM)
    setFormError(null)
    setModalOpen(true)
  }

  const openEdit = (provider: RagProviderConfigOutput) => {
    setEditingId(provider.id)
    setForm({
      kind: provider.kind,
      provider: provider.provider,
      label: provider.label ?? '',
      base_url: provider.base_url,
      api_key: '',
      model: provider.model,
      dimensions: provider.dimensions,
      timeout_secs: provider.timeout_secs,
      max_retries: provider.max_retries,
      is_default: provider.is_default,
      is_active: provider.is_active,
    })
    setFormError(null)
    setModalOpen(true)
  }

  const handleKindChange = (kind: string) => {
    const first = presetsFor(kind, form.provider)[0]
    setForm({
      ...form,
      kind,
      model: first?.model ?? '',
      dimensions: first?.dimensions ?? null,
    })
  }

  const handleProviderChange = (provider: string) => {
    const first = presetsFor(form.kind, provider)[0]
    setForm({
      ...form,
      provider,
      base_url: DEFAULT_PROVIDER_BASE_URL[provider] ?? form.base_url,
      model: first?.model ?? form.model,
      dimensions: first?.dimensions ?? null,
    })
  }

  const handleModelChange = (model: string) => {
    const preset = presetsFor(form.kind, form.provider).find(
      (item) => item.model === model.trim(),
    )
    setForm({
      ...form,
      model,
      dimensions: preset ? preset.dimensions : form.dimensions,
    })
  }

  const handleSubmit = async (event: FormEvent) => {
    event.preventDefault()
    setFormError(null)

    const baseUrl = form.base_url.trim()
    if (!/^https?:\/\//.test(baseUrl)) {
      setFormError('Base URL harus diawali http:// atau https://')
      return
    }
    if (baseUrl.length > 500) {
      setFormError('Base URL maksimal 500 karakter.')
      return
    }

    const model = form.model.trim()
    if (!model) {
      setFormError('Model wajib diisi.')
      return
    }

    if (form.kind === 'embedding') {
      const dimensions = form.dimensions
      if (!dimensions) {
        setFormError('Dimensi wajib diisi untuk provider embedding.')
        return
      }
      if (!isSupportedDimension(dimensions)) {
        setFormError(
          'Dimensi tidak didukung. Pilih 384, 768, 1024, atau 1536.',
        )
        return
      }
      if (selectedPreset?.dimensions && selectedPreset.dimensions !== dimensions) {
        setFormError(
          `Model ${selectedPreset.model} menghasilkan ${selectedPreset.dimensions} dimensi, bukan ${dimensions}.`,
        )
        return
      }
    }

    try {
      const payload: RagProviderConfigRequest = {
        ...form,
        base_url: baseUrl,
        model,
        label: form.label?.trim() || null,
        api_key: form.api_key?.trim() || null,
        dimensions: form.kind === 'embedding' ? form.dimensions : null,
      }
      const result = editingId
        ? await updateProvider({ id: editingId, body: payload }).unwrap()
        : await createProvider(payload).unwrap()
      toast.success(result.message)
      setModalOpen(false)
      void health.refetch()
    } catch (err) {
      setFormError(getApiErrorMessage(err, 'Gagal menyimpan provider.'))
    }
  }

  const handleTest = async (provider: RagProviderConfigOutput) => {
    setTestingId(provider.id)
    setActionError(null)
    try {
      const result = await testProvider({
        provider_config_id: provider.id,
      }).unwrap()
      if (result.healthy) {
        toast.success(
          `Koneksi sehat (${formatLatency(result.latency_ms)}).`,
          'Provider OK',
        )
      } else {
        toast.warning(
          result.message ?? 'Provider tidak sehat.',
          'Provider bermasalah',
        )
      }
      void health.refetch()
    } catch (err) {
      setActionError(getApiErrorMessage(err, 'Uji koneksi gagal.'))
    } finally {
      setTestingId(null)
    }
  }

  const handleDelete = async (provider: RagProviderConfigOutput) => {
    const impact = provider.is_default
      ? provider.kind === 'embedding'
        ? '\n\nProvider ini default embedding: embedding space yang merujuknya akan kehilangan referensi dan indexing/pencarian bisa gagal sampai default baru dibuat.'
        : provider.kind === 'llm'
          ? '\n\nProvider ini default LLM: chat tanpa provider eksplisit akan memakai fallback environment (API key global), bukan provider tenant.'
          : '\n\nProvider default ini akan dihapus; operasi terkait bisa memakai fallback environment.'
      : ''
    if (
      !window.confirm(
        `Hapus provider "${provider.label ?? provider.model}"?${impact}`,
      )
    ) {
      return
    }

    setActionError(null)
    try {
      const result = await deleteProvider(provider.id).unwrap()
      toast.success(result.message)
    } catch (err) {
      setActionError(getApiErrorMessage(err, 'Gagal menghapus provider.'))
    }
  }

  return (
    <div className="space-y-5">
      <PageHeader
        title="Provider AI"
        description="Konfigurasi LLM, embedding, dan reranker (API key disimpan terenkripsi)."
        action={
          <Button onClick={openCreate}>
            <Plus className="size-4" />
            Provider Baru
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
          title="Daftar provider"
          description={`${providers.data?.data.length ?? 0} konfigurasi tenant`}
          action={
            <Button
              variant="secondary"
              size="sm"
              loading={health.isFetching}
              onClick={() => void health.refetch()}
            >
              <Activity className="size-3.5" />
              Cek kesehatan
            </Button>
          }
        />

        {providers.isLoading ? (
          <div className="p-5">
            <Spinner label="Memuat provider…" />
          </div>
        ) : !providers.data?.data.length ? (
          <EmptyState
            icon={<Plug className="size-5" />}
            title="Belum ada provider"
            description="Tambahkan provider Ollama atau OpenAI-compatible untuk memakai RAG."
            action={
              <Button size="sm" onClick={openCreate}>
                <Plus className="size-3.5" /> Tambah provider
              </Button>
            }
          />
        ) : (
          <ul className="divide-y divide-slate-100">
            {providers.data.data.map((provider) => {
              const status = healthById.get(provider.id)
              const hint =
                status && !status.healthy
                  ? loopbackHint(provider.base_url)
                  : null
              return (
                <li
                  key={provider.id}
                  className="flex flex-wrap items-start gap-3 px-5 py-4"
                >
                  <div className="min-w-0 flex-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <p className="text-sm font-medium text-slate-800">
                        {provider.label ?? provider.model}
                      </p>
                      <Badge tone="brand">{provider.kind}</Badge>
                      <Badge tone="slate">{provider.provider}</Badge>
                      {provider.is_default ? (
                        <Badge tone="success">default</Badge>
                      ) : null}
                      <Badge tone={provider.is_active ? 'success' : 'danger'}>
                        {provider.is_active ? 'active' : 'inactive'}
                      </Badge>
                      {status ? (
                        <Badge tone={status.healthy ? 'success' : 'danger'}>
                          {status.healthy ? 'sehat' : 'gagal'} ·{' '}
                          {formatLatency(status.latency_ms)}
                        </Badge>
                      ) : null}
                    </div>

                    <p className="mt-1 font-mono text-[11px] text-slate-500">
                      {provider.base_url} · {provider.model}
                      {provider.dimensions
                        ? ` · ${provider.dimensions}d`
                        : ''}
                    </p>
                    <p className="mt-0.5 text-[11px] text-slate-400">
                      timeout {provider.timeout_secs}s · retry{' '}
                      {provider.max_retries} · API key{' '}
                      {provider.has_api_key ? 'tersimpan' : 'tidak ada'}
                    </p>
                    {status?.message ? (
                      <p className="mt-0.5 text-[11px] text-amber-600">
                        {status.message}
                      </p>
                    ) : null}
                    {hint ? (
                      <p className="mt-1 flex items-start gap-1.5 rounded-md bg-slate-50 px-2 py-1.5 text-[11px] text-slate-600">
                        <Lightbulb className="mt-0.5 size-3 shrink-0 text-amber-500" />
                        <span>
                          {hint} Hapus lalu buat ulang provider bila perlu.
                        </span>
                      </p>
                    ) : null}
                  </div>

                  <div className="flex items-center gap-1">
                    <Button
                      variant="secondary"
                      size="sm"
                      onClick={() => openEdit(provider)}
                    >
                      <Pencil className="size-3.5" />
                      Edit
                    </Button>
                    <Button
                      variant="secondary"
                      size="sm"
                      loading={testState.isLoading && testingId === provider.id}
                      onClick={() => void handleTest(provider)}
                    >
                      <Zap className="size-3.5" />
                      Test
                    </Button>
                    <button
                      type="button"
                      onClick={() => void handleDelete(provider)}
                      className="rounded p-1.5 text-slate-400 hover:bg-rose-50 hover:text-rose-600"
                      aria-label="Hapus provider"
                    >
                      <Trash2 className="size-4" />
                    </button>
                  </div>
                </li>
              )
            })}
          </ul>
        )}
      </Card>

      <Modal
        open={modalOpen}
        onClose={() => setModalOpen(false)}
        title={editingId ? 'Edit Provider' : 'Provider Baru'}
        description={
          editingId
            ? `PUT /api/web/rag/providers/${editingId}`
            : 'POST /api/web/rag/providers'
        }
        size="lg"
        footer={
          <>
            <Button variant="secondary" onClick={() => setModalOpen(false)}>
              Batal
            </Button>
            <Button
              type="submit"
              form="provider-form"
              loading={createState.isLoading || updateState.isLoading}
            >
              Simpan
            </Button>
          </>
        }
      >
        <form id="provider-form" onSubmit={handleSubmit} className="space-y-3">
          {formError ? (
            <div className="rounded-lg border border-rose-200 bg-rose-50 px-3 py-2 text-xs text-rose-700">
              {formError}
            </div>
          ) : null}

          <div className="grid gap-3 sm:grid-cols-2">
            <Field label="Jenis" htmlFor="kind" required>
              <Select
                id="kind"
                value={form.kind}
                disabled={editingId !== null}
                onChange={(event) => handleKindChange(event.target.value)}
              >
                <option value="llm">llm</option>
                <option value="embedding">embedding</option>
                <option value="reranker">reranker</option>
              </Select>
            </Field>

            <Field label="Provider" htmlFor="provider" required>
              <Select
                id="provider"
                value={form.provider}
                disabled={editingId !== null}
                onChange={(event) => handleProviderChange(event.target.value)}
              >
                <option value="ollama">ollama</option>
                <option value="openai_compatible">openai_compatible</option>
              </Select>
            </Field>

            <Field label="Label" htmlFor="label">
              <Input
                id="label"
                value={form.label ?? ''}
                onChange={(event) =>
                  setForm({ ...form, label: event.target.value })
                }
                placeholder="Contoh: Ollama Lokal"
              />
            </Field>

            <Field
              label="Model"
              htmlFor="model"
              hint={
                selectedPreset?.dimensions
                  ? `Output ${selectedPreset.dimensions} dimensi.`
                  : 'Ketik bebas atau pilih dari daftar.'
              }
              required
            >
              <Input
                id="model"
                list="provider-models"
                value={form.model}
                onChange={(event) => handleModelChange(event.target.value)}
                placeholder="llama3.1"
              />
              <datalist id="provider-models">
                {presets.map((preset) => (
                  <option key={preset.model} value={preset.model} />
                ))}
              </datalist>
            </Field>
          </div>

          <Field
            label="Base URL"
            htmlFor="base_url"
            hint="URL diakses dari backend, bukan dari browser."
            required
          >
            <Input
              id="base_url"
              type="url"
              value={form.base_url}
              onChange={(event) =>
                setForm({ ...form, base_url: event.target.value })
              }
            />
            {form.provider === 'ollama' ? (
              <div className="mt-1.5 flex flex-wrap items-center gap-1.5">
                <span className="text-[11px] text-slate-400">Cepat isi:</span>
                {[
                  { label: 'Docker (host.docker.internal)', value: LOCAL_OLLAMA_BASE_URL },
                  { label: 'Native (127.0.0.1)', value: HOST_OLLAMA_BASE_URL },
                ].map((option) => (
                  <button
                    key={option.value}
                    type="button"
                    onClick={() => setForm({ ...form, base_url: option.value })}
                    className={cn(
                      'rounded-full border px-2 py-0.5 text-[11px] font-medium transition-colors',
                      form.base_url === option.value
                        ? 'border-brand-200 bg-brand-50 text-brand-700'
                        : 'border-slate-200 text-slate-600 hover:bg-slate-50',
                    )}
                  >
                    {option.label}
                  </button>
                ))}
              </div>
            ) : null}
          </Field>

          <Field
            label="API Key"
            htmlFor="api_key"
            hint={
              editingId
                ? 'Kosongkan untuk mempertahankan API key tersimpan. Isi nilai baru untuk menggantinya.'
                : 'Disimpan terenkripsi dan tidak pernah dikembalikan ke client.'
            }
          >
            <Input
              id="api_key"
              type="password"
              autoComplete="off"
              value={form.api_key ?? ''}
              onChange={(event) =>
                setForm({ ...form, api_key: event.target.value })
              }
              placeholder="sk-…"
            />
          </Field>

          <div className="grid gap-3 sm:grid-cols-3">
            <Field
              label="Dimensi"
              htmlFor="dimensions"
              hint={
                form.kind === 'embedding'
                  ? 'Wajib: 384/768/1024/1536.'
                  : 'Hanya untuk embedding.'
              }
            >
              <Input
                id="dimensions"
                type="number"
                list="embedding-dimensions"
                min={1}
                max={4096}
                disabled={form.kind !== 'embedding'}
                value={form.dimensions ?? ''}
                onChange={(event) =>
                  setForm({
                    ...form,
                    dimensions: event.target.value
                      ? Number(event.target.value)
                      : null,
                  })
                }
              />
              <datalist id="embedding-dimensions">
                {SUPPORTED_DIMENSIONS.map((value) => (
                  <option key={value} value={value} />
                ))}
              </datalist>
            </Field>

            <Field label="Timeout (detik)" htmlFor="timeout">
              <Input
                id="timeout"
                type="number"
                min={5}
                max={600}
                value={form.timeout_secs ?? ''}
                onChange={(event) =>
                  setForm({
                    ...form,
                    timeout_secs: event.target.value
                      ? Number(event.target.value)
                      : null,
                  })
                }
              />
            </Field>

            <Field label="Max retry" htmlFor="retries">
              <Input
                id="retries"
                type="number"
                min={0}
                max={10}
                value={form.max_retries ?? ''}
                onChange={(event) =>
                  setForm({
                    ...form,
                    max_retries: event.target.value
                      ? Number(event.target.value)
                      : null,
                  })
                }
              />
            </Field>
          </div>

          <div className="flex flex-wrap gap-4">
            <label className="flex items-center gap-2 text-xs text-slate-600">
              <input
                type="checkbox"
                className="size-4 rounded border-slate-300"
                checked={Boolean(form.is_default)}
                onChange={(event) =>
                  setForm({ ...form, is_default: event.target.checked })
                }
              />
              Jadikan default
            </label>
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
          </div>
        </form>
      </Modal>
    </div>
  )
}
