import { createApi } from '@reduxjs/toolkit/query/react'
import type {
  AuthOutput,
  LoginRequest,
  MeOutput,
  RegisterRequest,
} from '../../types/dto_auth'
import { clearCredentials, setCredentials } from './authSlice'
import { baseQueryWithReauth } from '../refresh/refreshTokenApi'

export const authApi = createApi({
  reducerPath: 'authApi',
  baseQuery: baseQueryWithReauth,
  tagTypes: ['Auth'],
  endpoints: (builder) => ({
    // POST /auth/register — membuat akun OWNER + langsung mengembalikan token.
    register: builder.mutation<AuthOutput, RegisterRequest>({
      query: (body) => ({
        url: 'auth/register',
        method: 'POST',
        body,
      }),
      async onQueryStarted(_arg, { dispatch, queryFulfilled }) {
        const { data } = await queryFulfilled
        dispatch(setCredentials({ token: data.token, user: data.user }))
      },
    }),

    // POST /auth/login
    login: builder.mutation<AuthOutput, LoginRequest>({
      query: (body) => ({
        url: 'auth/login',
        method: 'POST',
        body,
      }),
      async onQueryStarted(_arg, { dispatch, queryFulfilled }) {
        const { data } = await queryFulfilled
        dispatch(setCredentials({ token: data.token, user: data.user }))
      },
    }),

    // GET /auth/me — validasi token + profil terbaru.
    me: builder.query<MeOutput, void>({
      query: () => 'auth/me',
      providesTags: ['Auth'],
    }),

    // Logout sisi klien: backend tidak menyediakan endpoint logout karena
    // token bersifat stateless.
    logout: builder.mutation<void, void>({
      queryFn: async () => ({ data: undefined }),
      async onQueryStarted(_arg, { dispatch }) {
        dispatch(clearCredentials())
        dispatch(authApi.util.resetApiState())
      },
    }),
  }),
})

export const {
  useRegisterMutation,
  useLoginMutation,
  useMeQuery,
  useLogoutMutation,
} = authApi
