export type Role = 'OWNER' | 'SUPER_ADMIN' | 'MANAGER' | 'STAFF' | 'UNKNOWN'

export function parseRole(value: string | null | undefined): Role {
  const normalized = (value ?? '').trim().toUpperCase()
  switch (normalized) {
    case 'OWNER':
    case 'SUPER_ADMIN':
    case 'MANAGER':
    case 'STAFF':
      return normalized
    default:
      return 'UNKNOWN'
  }
}

export function isOwner(role: Role | null): boolean {
  return role === 'OWNER'
}

export function isSuperAdmin(role: Role | null): boolean {
  return role === 'SUPER_ADMIN'
}

/**
 * Semua route RAG di backend dilindungi `role_guard([OWNER, SUPER_ADMIN])`.
 * SUPER_ADMIN selalu lolos; role lain akan ditolak 403.
 */
export function canManageRag(role: Role | null): boolean {
  return isOwner(role) || isSuperAdmin(role)
}

export function roleLabel(role: Role | null): string {
  switch (role) {
    case 'OWNER':
      return 'Owner'
    case 'SUPER_ADMIN':
      return 'Super Admin'
    case 'MANAGER':
      return 'Manager'
    case 'STAFF':
      return 'Staff'
    default:
      return 'Tidak dikenal'
  }
}
