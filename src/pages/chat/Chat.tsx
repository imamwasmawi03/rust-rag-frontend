import { useEffect, useMemo, useRef, useState, type FormEvent, type MouseEvent } from 'react'
import {
  ArrowUp,
  Check,
  ChevronDown,
  Copy,
  Database,
  History,
  MessageSquarePlus,
  Plus,
  Sparkles,
  Square,
  Trash2,
} from 'lucide-react'
import { useRagChat, type ChatMessage } from '../../hooks/useRagChat'
import {
  useDeleteConversationMutation,
  useGetConversationsQuery,
} from '../../features/rag/conversationApi'
import { useGetCollectionsQuery } from '../../features/rag/collectionApi'
import { getApiErrorMessage } from '../../utils/apiError'
import { formatDateTime, truncate } from '../../utils/format'
import { cn } from '../../utils/cn'
import { useToast } from '../../hooks/useToast'
import type { RagConversationOutput } from '../../types/dto_rag'

const SUGGESTIONS = [
  'Ringkas dokumen terbaru di knowledge base',
  'Apa saja poin penting dari SOP yang tersedia?',
  'Cari kebijakan tentang cuti dan absensi',
]

interface ConversationGroup {
  label: string
  items: RagConversationOutput[]
}

function startOfDay(date: Date): number {
  return new Date(date.getFullYear(), date.getMonth(), date.getDate()).getTime()
}

function groupConversations(
  items: RagConversationOutput[],
): ConversationGroup[] {
  const now = startOfDay(new Date())
  const buckets: ConversationGroup[] = [
    { label: 'Hari ini', items: [] },
    { label: 'Kemarin', items: [] },
    { label: '7 hari terakhir', items: [] },
    { label: 'Lebih lama', items: [] },
  ]

  for (const item of items) {
    const diff = Math.round(
      (now - startOfDay(new Date(item.updated_at))) / 86_400_000,
    )
    const index = diff <= 0 ? 0 : diff === 1 ? 1 : diff <= 7 ? 2 : 3
    buckets[index].items.push(item)
  }

  return buckets.filter((bucket) => bucket.items.length > 0)
}

function TypingDots() {
  return (
    <span className="inline-flex items-center gap-1 py-2" aria-label="Sedang menulis">
      {[0, 1, 2].map((index) => (
        <span
          key={index}
          className="size-1.5 animate-bounce rounded-full bg-slate-400"
          style={{ animationDelay: `${index * 120}ms` }}
        />
      ))}
    </span>
  )
}

export default function ChatPage() {
  const toast = useToast()
  const conversations = useGetConversationsQuery({ page: 1, page_size: 50 })
  const collections = useGetCollectionsQuery({ page: 1, page_size: 100 })
  const [deleteConversation] = useDeleteConversationMutation()

  const {
    messages,
    conversationId,
    isStreaming,
    isLoading,
    error,
    send,
    reset,
    stop,
    loadConversation,
  } = useRagChat({ onFinished: () => void conversations.refetch() })

  const [input, setInput] = useState('')
  const [collectionId, setCollectionId] = useState('')
  const [historyOpen, setHistoryOpen] = useState(false)
  const [copiedId, setCopiedId] = useState<string | null>(null)
  const [showJump, setShowJump] = useState(false)

  const scrollRef = useRef<HTMLDivElement | null>(null)
  const textareaRef = useRef<HTMLTextAreaElement | null>(null)
  const stickToBottom = useRef(true)

  const groups = useMemo(
    () => groupConversations(conversations.data?.data ?? []),
    [conversations.data?.data],
  )

  const selectedCollection =
    collections.data?.data.find((collection) => collection.id === collectionId) ??
    null

  useEffect(() => {
    const element = textareaRef.current
    if (!element) return
    element.style.height = 'auto'
    element.style.height = `${Math.min(element.scrollHeight, 208)}px`
  }, [input])

  useEffect(() => {
    if (!stickToBottom.current) return
    const element = scrollRef.current
    if (element) element.scrollTop = element.scrollHeight
  }, [messages, isStreaming])

  const handleScroll = () => {
    const element = scrollRef.current
    if (!element) return
    const distance = element.scrollHeight - element.scrollTop - element.clientHeight
    stickToBottom.current = distance < 96
    setShowJump(distance > 200)
  }

  const jumpToBottom = () => {
    const element = scrollRef.current
    if (element) element.scrollTop = element.scrollHeight
  }

  const submitMessage = async () => {
    const text = input.trim()
    if (!text || isStreaming) return

    setInput('')
    stickToBottom.current = true
    await send({ message: text, collectionId: collectionId || null })
  }

  const handleSubmit = (event: FormEvent) => {
    event.preventDefault()
    void submitMessage()
  }

  const handleNewChat = () => {
    reset()
    setInput('')
    setHistoryOpen(false)
    stickToBottom.current = true
    textareaRef.current?.focus()
  }

  const handleSelect = (id: string) => {
    stickToBottom.current = true
    setHistoryOpen(false)
    void loadConversation(id)
  }

  const handleDelete = async (
    event: MouseEvent<HTMLButtonElement>,
    id: string,
  ) => {
    event.stopPropagation()
    if (!window.confirm('Hapus percakapan ini beserta pesannya?')) return

    try {
      await deleteConversation(id).unwrap()
      if (conversationId === id) reset()
      toast.success('Percakapan dihapus.')
    } catch (err) {
      toast.error(getApiErrorMessage(err, 'Gagal menghapus percakapan.'))
    }
  }

  const handleCopy = async (message: ChatMessage) => {
    try {
      await navigator.clipboard.writeText(message.content)
      setCopiedId(message.id)
      window.setTimeout(() => setCopiedId(null), 1600)
    } catch {
      toast.error('Browser menolak akses clipboard.')
    }
  }

  const handleSuggestion = (text: string) => {
    setInput(text)
    textareaRef.current?.focus()
  }

  const renderConversationList = () => {
    if (conversations.isLoading) {
      return (
        <div className="space-y-2 px-2">
          {[0, 1, 2, 3].map((index) => (
            <div
              key={index}
              className="h-9 animate-pulse rounded-lg bg-slate-200/70"
            />
          ))}
        </div>
      )
    }

    if (!groups.length) {
      return (
        <p className="px-3 py-4 text-xs text-slate-400">
          Belum ada percakapan. Mulai dengan mengirim pesan.
        </p>
      )
    }

    return (
      <div className="space-y-4">
        {groups.map((group) => (
          <div key={group.label}>
            <p className="px-3 pb-1 text-[11px] font-medium text-slate-400">
              {group.label}
            </p>
            <ul className="space-y-0.5">
              {group.items.map((conversation) => (
                <li key={conversation.id}>
                  <div
                    className={cn(
                      'group/item flex items-center gap-1 rounded-lg pr-1 transition-colors',
                      conversationId === conversation.id
                        ? 'bg-slate-200/70'
                        : 'hover:bg-slate-200/50',
                    )}
                  >
                    <button
                      type="button"
                      onClick={() => handleSelect(conversation.id)}
                      title={formatDateTime(conversation.updated_at)}
                      className="min-w-0 flex-1 truncate rounded-lg px-3 py-2 text-left text-[13px] text-slate-700"
                    >
                      {conversation.title ?? 'Percakapan tanpa judul'}
                    </button>
                    <button
                      type="button"
                      onClick={(event) => void handleDelete(event, conversation.id)}
                      aria-label="Hapus percakapan"
                      className="rounded-md p-1.5 text-slate-400 opacity-0 transition-opacity hover:bg-white hover:text-rose-500 focus-visible:opacity-100 group-hover/item:opacity-100"
                    >
                      <Trash2 className="size-3.5" />
                    </button>
                  </div>
                </li>
              ))}
            </ul>
          </div>
        ))}
      </div>
    )
  }

  return (
    <div className="relative flex h-[calc(100dvh-7rem)] min-h-[520px] overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm">
      {/* Sidebar riwayat (desktop) */}
      <aside className="hidden w-64 shrink-0 flex-col border-r border-slate-100 bg-[#f7f8fa] md:flex">
        <div className="p-3">
          <button
            type="button"
            onClick={handleNewChat}
            className="flex w-full items-center gap-2 rounded-full border border-slate-200 bg-white px-4 py-2.5 text-[13px] font-medium text-slate-700 shadow-sm transition-colors hover:border-slate-300 hover:bg-slate-50"
          >
            <MessageSquarePlus className="size-4 text-brand-600" />
            Percakapan baru
          </button>
        </div>

        <div className="scrollbar-thin flex-1 overflow-y-auto px-2 pb-3">
          {renderConversationList()}
        </div>

        <div className="border-t border-slate-200/70 px-3 py-2.5">
          <p className="text-[11px] text-slate-400">
            {conversations.data?.pagination.total_items ?? 0} percakapan
            tersimpan
          </p>
        </div>
      </aside>

      {/* Sidebar riwayat (mobile) */}
      {historyOpen ? (
        <div className="absolute inset-0 z-30 md:hidden">
          <button
            type="button"
            aria-label="Tutup riwayat"
            onClick={() => setHistoryOpen(false)}
            className="absolute inset-0 bg-slate-900/20 backdrop-blur-sm"
          />
          <aside className="absolute inset-y-0 left-0 flex w-72 max-w-[85%] flex-col border-r border-slate-200 bg-[#f7f8fa] shadow-xl">
            <div className="flex items-center justify-between px-3 py-3">
              <p className="text-sm font-semibold text-slate-700">Riwayat</p>
              <button
                type="button"
                onClick={handleNewChat}
                className="inline-flex items-center gap-1 rounded-full bg-brand-600 px-2.5 py-1 text-[11px] font-medium text-white"
              >
                <Plus className="size-3" /> Baru
              </button>
            </div>
            <div className="scrollbar-thin flex-1 overflow-y-auto px-2 pb-3">
              {renderConversationList()}
            </div>
          </aside>
        </div>
      ) : null}

      {/* Panel percakapan */}
      <section className="flex min-w-0 flex-1 flex-col">
        <header className="flex h-12 shrink-0 items-center gap-2 border-b border-slate-100 px-3 sm:px-4">
          <button
            type="button"
            onClick={() => setHistoryOpen(true)}
            className="rounded-lg p-1.5 text-slate-500 hover:bg-slate-100 md:hidden"
            aria-label="Buka riwayat"
          >
            <History className="size-4" />
          </button>

          <span className="text-sm font-semibold text-slate-800">
            RAG Assistant
          </span>
          <span className="rounded-full bg-brand-50 px-2 py-0.5 text-[10px] font-semibold uppercase tracking-wide text-brand-600">
            beta
          </span>
          {selectedCollection ? (
            <span className="hidden items-center gap-1 truncate rounded-full bg-slate-100 px-2 py-0.5 text-[11px] text-slate-500 sm:inline-flex">
              <Database className="size-3" />
              {selectedCollection.name}
            </span>
          ) : null}

          <button
            type="button"
            onClick={handleNewChat}
            className="ml-auto inline-flex items-center gap-1.5 rounded-full border border-slate-200 px-2.5 py-1 text-[11px] font-medium text-slate-600 transition-colors hover:bg-slate-50"
          >
            <MessageSquarePlus className="size-3.5" />
            <span className="hidden sm:inline">Baru</span>
          </button>
        </header>

        <div className="relative min-h-0 flex-1">
          <div
            ref={scrollRef}
            onScroll={handleScroll}
            role="log"
            aria-live="polite"
            className="scrollbar-thin h-full overflow-y-auto"
          >
            {isLoading ? (
              <div className="mx-auto max-w-3xl space-y-4 px-4 py-6">
                <div className="ml-auto h-10 w-2/3 animate-pulse rounded-2xl bg-slate-100" />
                <div className="h-24 w-full animate-pulse rounded-2xl bg-slate-100" />
              </div>
            ) : messages.length === 0 ? (
              <div className="flex h-full flex-col items-center justify-center px-6 py-10 text-center">
                <span className="mb-4 flex size-12 items-center justify-center rounded-2xl bg-brand-600 text-white shadow-lg shadow-brand-600/25">
                  <Sparkles className="size-6" />
                </span>
                <h1 className="text-xl font-semibold text-slate-800 sm:text-2xl">
                  Halo, ada yang bisa saya bantu?
                </h1>
                <p className="mt-2 max-w-md text-sm leading-relaxed text-slate-500">
                  Tanyakan apa pun tentang dokumen di knowledge base Anda.
                  Setiap jawaban menyertakan sitasi sumbernya.
                </p>
                <div className="mt-6 flex w-full max-w-xl flex-wrap justify-center gap-2">
                  {SUGGESTIONS.map((suggestion) => (
                    <button
                      key={suggestion}
                      type="button"
                      onClick={() => handleSuggestion(suggestion)}
                      className="rounded-full border border-slate-200 bg-white px-3 py-1.5 text-xs text-slate-600 transition-colors hover:border-brand-200 hover:bg-brand-50 hover:text-brand-700"
                    >
                      {suggestion}
                    </button>
                  ))}
                </div>
              </div>
            ) : (
              <div className="mx-auto max-w-3xl space-y-7 px-4 py-6">
                {messages.map((message, index) => {
                  const isLast = index === messages.length - 1
                  const waiting =
                    isStreaming && isLast && message.role === 'assistant'

                  if (message.role === 'user') {
                    return (
                      <div key={message.id} className="flex justify-end">
                        <div className="max-w-[85%] whitespace-pre-wrap break-words rounded-3xl rounded-tr-md bg-[#eff2f6] px-4 py-2.5 text-[15px] leading-7 text-slate-800">
                          {message.content}
                        </div>
                      </div>
                    )
                  }

                  return (
                    <div key={message.id} className="group flex gap-3">
                      <span className="mt-0.5 flex size-8 shrink-0 items-center justify-center rounded-full bg-brand-600 text-white">
                        <Sparkles className="size-4" />
                      </span>

                      <div className="min-w-0 flex-1 space-y-2">
                        {message.content ? (
                          <p className="whitespace-pre-wrap break-words text-[15px] leading-7 text-slate-800">
                            {message.content}
                            {waiting ? (
                              <span className="ml-0.5 inline-block h-4 w-1.5 translate-y-0.5 animate-pulse rounded-sm bg-brand-500 align-baseline" />
                            ) : null}
                          </p>
                        ) : (
                          <TypingDots />
                        )}

                        {message.citations.length > 0 ? (
                          <details className="group/cite overflow-hidden rounded-xl border border-slate-200 bg-slate-50/60">
                            <summary className="flex cursor-pointer items-center gap-1.5 px-3 py-2 text-[11px] font-medium text-slate-500 hover:text-slate-700">
                              <Database className="size-3.5" />
                              Sumber ({message.citations.length})
                              <ChevronDown className="ml-auto size-3.5 transition-transform group-open/cite:rotate-180" />
                            </summary>
                            <ol className="space-y-2 border-t border-slate-200/70 px-3 py-2.5">
                              {message.citations.map((citation) => (
                                <li
                                  key={`${message.id}-${citation.index}`}
                                  className="flex gap-2 text-[11px] leading-relaxed text-slate-500"
                                >
                                  <span className="mt-0.5 flex size-4 shrink-0 items-center justify-center rounded bg-white text-[10px] font-semibold text-brand-600 ring-1 ring-slate-200">
                                    {citation.index}
                                  </span>
                                  <span className="min-w-0">
                                    <span className="font-medium text-slate-700">
                                      {citation.document_title}
                                    </span>
                                    {citation.page_number
                                      ? ` · hal. ${citation.page_number}`
                                      : ''}
                                    {' — '}
                                    {truncate(citation.excerpt, 180)}
                                  </span>
                                </li>
                              ))}
                            </ol>
                          </details>
                        ) : null}

                        {message.content ? (
                          <div className="flex items-center gap-1 opacity-0 transition-opacity group-hover:opacity-100">
                            <button
                              type="button"
                              onClick={() => void handleCopy(message)}
                              className="inline-flex items-center gap-1 rounded-md px-1.5 py-1 text-[11px] text-slate-400 transition-colors hover:bg-slate-100 hover:text-slate-600"
                            >
                              {copiedId === message.id ? (
                                <Check className="size-3.5 text-emerald-500" />
                              ) : (
                                <Copy className="size-3.5" />
                              )}
                              {copiedId === message.id ? 'Tersalin' : 'Salin'}
                            </button>
                          </div>
                        ) : null}
                      </div>
                    </div>
                  )
                })}
              </div>
            )}
          </div>

          {showJump ? (
            <button
              type="button"
              onClick={jumpToBottom}
              aria-label="Ke pesan terbaru"
              className="absolute bottom-3 left-1/2 flex size-8 -translate-x-1/2 items-center justify-center rounded-full border border-slate-200 bg-white text-slate-500 shadow-md transition-colors hover:text-slate-800"
            >
              <ChevronDown className="size-4" />
            </button>
          ) : null}
        </div>

        <div className="shrink-0 bg-gradient-to-t from-white via-white to-white/0 px-3 pb-3 pt-2 sm:px-4">
          {error ? (
            <div className="mx-auto mb-2 w-full max-w-3xl rounded-lg border border-rose-200 bg-rose-50 px-3 py-2 text-xs text-rose-700">
              {error}
            </div>
          ) : null}

          <form onSubmit={handleSubmit} className="mx-auto w-full max-w-3xl">
            <div className="rounded-[26px] border border-slate-200 bg-white shadow-sm transition focus-within:border-brand-300 focus-within:shadow-md">
              <textarea
                ref={textareaRef}
                rows={1}
                value={input}
                onChange={(event) => setInput(event.target.value)}
                onKeyDown={(event) => {
                  if (event.key === 'Enter' && !event.shiftKey) {
                    event.preventDefault()
                    void submitMessage()
                  }
                }}
                placeholder="Kirim pesan ke RAG Assistant…"
                className="max-h-52 w-full resize-none bg-transparent px-4 pb-1 pt-3.5 text-[15px] leading-7 text-slate-800 placeholder:text-slate-400 focus:outline-none"
              />

              <div className="flex items-center justify-between gap-2 px-2.5 pb-2.5">
                <label className="relative inline-flex items-center gap-1.5 rounded-full border border-slate-200 px-2.5 py-1.5 text-[11px] font-medium text-slate-600 transition-colors hover:border-slate-300 hover:bg-slate-50">
                  <Database className="size-3.5 text-slate-400" />
                  <span className="max-w-[130px] truncate sm:max-w-[180px]">
                    {selectedCollection?.name ?? 'Semua collection'}
                  </span>
                  <ChevronDown className="size-3 text-slate-400" />
                  <select
                    value={collectionId}
                    onChange={(event) => setCollectionId(event.target.value)}
                    aria-label="Pilih collection"
                    className="absolute inset-0 cursor-pointer opacity-0"
                  >
                    <option value="">Semua collection</option>
                    {collections.data?.data.map((collection) => (
                      <option key={collection.id} value={collection.id}>
                        {collection.name}
                      </option>
                    ))}
                  </select>
                </label>

                {isStreaming ? (
                  <button
                    type="button"
                    onClick={stop}
                    aria-label="Hentikan jawaban"
                    className="flex size-9 items-center justify-center rounded-full bg-slate-800 text-white transition-colors hover:bg-slate-900"
                  >
                    <Square className="size-3.5" />
                  </button>
                ) : (
                  <button
                    type="submit"
                    disabled={!input.trim()}
                    aria-label="Kirim pesan"
                    className="flex size-9 items-center justify-center rounded-full bg-brand-600 text-white transition-colors hover:bg-brand-700 disabled:cursor-not-allowed disabled:bg-slate-200 disabled:text-slate-400"
                  >
                    <ArrowUp className="size-4" />
                  </button>
                )}
              </div>
            </div>

            <p className="mt-2 text-center text-[11px] text-slate-400">
              RAG Assistant dapat membuat kesalahan. Periksa sitasi dokumen.
            </p>
          </form>
        </div>
      </section>
    </div>
  )
}
