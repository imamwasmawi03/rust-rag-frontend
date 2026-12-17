// =====================================================================
// DTO AUTH — cerminan `src/dtos/dto_auth.rs`
// =====================================================================

export interface RegisterRequest {
  full_name: string;
  email: string;
  password: string;
}

export interface LoginRequest {
  email: string;
  password: string;
}

export interface UserOutput {
  id: string;
  full_name: string;
  email: string;
  /** OWNER | SUPER_ADMIN | ... (dibandingkan case-insensitive di backend). */
  role: string;
  status: string;
}

export interface AuthOutput {
  status: string;
  message: string;
  token: string;
  token_type: string;
  expires_in: number;
  user: UserOutput;
}

export interface MeOutput {
  status: string;
  data: UserOutput;
}
