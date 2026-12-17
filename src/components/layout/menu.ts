import type { LucideIcon } from 'lucide-react'
import {
  BarChart3,
  Boxes,
  FileText,
  HeartPulse,
  LayoutDashboard,
  Library,
  MessagesSquare,
  Plug,
  Search,
} from 'lucide-react'

export interface NavItem {
  to: string
  label: string
  icon: LucideIcon
  /** `true` untuk route index (`/`). */
  end?: boolean
}

export const NAV_ITEMS: NavItem[] = [
  { to: '/', label: 'Dashboard', icon: LayoutDashboard, end: true },
  { to: '/chat', label: 'Chat RAG', icon: MessagesSquare },
  { to: '/search', label: 'Pencarian', icon: Search },
  { to: '/collections', label: 'Collections', icon: Library },
  { to: '/documents', label: 'Dokumen', icon: FileText },
  { to: '/providers', label: 'Providers', icon: Plug },
  { to: '/embedding-spaces', label: 'Embedding Spaces', icon: Boxes },
  { to: '/usage', label: 'Usage', icon: BarChart3 },
  { to: '/health', label: 'Kesehatan Sistem', icon: HeartPulse },
]
