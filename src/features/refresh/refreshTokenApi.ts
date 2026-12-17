import type { FetchArgs } from '@reduxjs/toolkit/query'
import {
  fetchBaseQuery,
  type BaseQueryFn,
  type FetchBaseQueryError,
} from '@reduxjs/toolkit/query/react'
import { API_BASE_URL } from '../../utils/api'
import { getStoredToken } from '../../utils/authStorage'
import { clearCredentials } from '../auth/authSlice'

const SIGNIN_PATH = '/signin'

const rawBaseQuery = fetchBaseQuery({
  baseUrl: API_BASE_URL,
  prepareHeaders: (headers) => {
    const token = getStoredToken()
    if (token) headers.set('Authorization', `Bearer ${token}`)
    headers.set('Accept', 'application/json')
    return headers
  },
})

function urlOf(args: string | FetchArgs): string {
  return (typeof args === 'string' ? args : args.url).replace(/^\/+/, '')
}

/**
 * Base query dengan Bearer token.
 *
 * Backend RAG tidak menyediakan endpoint refresh token, sehingga 401 pada
 * route non-auth berarti sesi tidak berlaku lagi: bersihkan kredensial lalu
 * arahkan ke halaman masuk.
 */
export const baseQueryWithReauth: BaseQueryFn<
  string | FetchArgs,
  unknown,
  FetchBaseQueryError
> = async (args, api, extra) => {
  const result = await rawBaseQuery(args, api, extra)

  if (result.error?.status === 401) {
    const isAuthRoute = urlOf(args).startsWith('auth/')
    if (!isAuthRoute) {
      api.dispatch(clearCredentials())
      if (window.location.pathname !== SIGNIN_PATH) {
        window.location.assign(SIGNIN_PATH)
      }
    }
  }

  return result
}
