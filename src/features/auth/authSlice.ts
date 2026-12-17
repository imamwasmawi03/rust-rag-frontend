import { createSlice, type PayloadAction } from '@reduxjs/toolkit'
import type { UserOutput } from '../../types/dto_auth'
import {
  clearSession,
  getStoredToken,
  getStoredUser,
  saveSession,
  saveUser,
} from '../../utils/authStorage'

export interface AuthState {
  user: UserOutput | null
  /** Access token (Bearer). Dipulihkan dari localStorage saat boot. */
  token: string | null
  /** `false` selama sesi tersimpan masih divalidasi ke `/auth/me`. */
  isInitialized: boolean
}

const initialState: AuthState = {
  user: getStoredUser(),
  token: getStoredToken(),
  isInitialized: false,
}

const authSlice = createSlice({
  name: 'auth',
  initialState,
  reducers: {
    setCredentials(
      state,
      action: PayloadAction<{ user: UserOutput; token: string }>,
    ) {
      state.user = action.payload.user
      state.token = action.payload.token
      state.isInitialized = true
      saveSession(action.payload.token, action.payload.user)
    },
    setUser(state, action: PayloadAction<UserOutput>) {
      state.user = action.payload
      saveUser(action.payload)
    },
    clearCredentials(state) {
      state.user = null
      state.token = null
      clearSession()
    },
    setInitialized(state) {
      state.isInitialized = true
    },
  },
})

export const { setCredentials, setUser, clearCredentials, setInitialized } =
  authSlice.actions
export default authSlice.reducer

type WithAuth = { auth: AuthState }

export const selectCurrentUser = (state: WithAuth) => state.auth.user
export const selectToken = (state: WithAuth) => state.auth.token
export const selectIsAuthInitialized = (state: WithAuth) =>
  state.auth.isInitialized
export const selectIsAuthenticated = (state: WithAuth) =>
  Boolean(state.auth.token && state.auth.user)
