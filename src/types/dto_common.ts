// =====================================================================
// DTO UMUM — cerminan `src/dtos/dto_common.rs`
// =====================================================================

export interface ResponseOutput {
  status: string;
  message: string;
}

export interface PaginationMeta {
  current_page: number;
  page_size: number;
  total_items: number;
  total_pages: number;
}

export interface PaginatedOutput<T> {
  status: string;
  data: T[];
  pagination: PaginationMeta;
}

/** Query pagination standar (`page` mulai 1, `page_size` 1..100). */
export interface PageQuery {
  page?: number;
  page_size?: number;
  search?: string;
  status?: string;
}

/** Bentuk body error standar dari `APIError` (Rust). */
export interface ApiErrorBody {
  status?: string;
  message?: string;
  error_code?: number | null;
}
