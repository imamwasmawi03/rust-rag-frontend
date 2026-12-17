export type Tone = 'slate' | 'brand' | 'success' | 'warning' | 'danger' | 'info'

/** Warna badge berdasarkan status dokumen / provider. */
export function statusTone(status: string | null | undefined): Tone {
  switch ((status ?? '').toLowerCase()) {
    case 'ready':
    case 'indexed':
    case 'success':
    case 'active':
    case 'completed':
    case 'ok':
      return 'success'
    case 'processing':
    case 'pending':
    case 'queued':
    case 'running':
    case 'indexing':
      return 'warning'
    case 'failed':
    case 'error':
    case 'inactive':
      return 'danger'
    default:
      return 'slate'
  }
}
