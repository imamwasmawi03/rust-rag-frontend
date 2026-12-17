import { createApi } from '@reduxjs/toolkit/query/react'
import type { RagSearchOutput, RagSearchRequest } from '../../types/dto_rag'
import { baseQueryWithReauth } from '../refresh/refreshTokenApi'

/**
 * POST `/api/web/rag/search` dan alias
 * POST `/api/web/rag/search/hybrid` (pipeline sama: semantic + keyword RRF).
 */
export const searchApi = createApi({
  reducerPath: 'searchApi',
  baseQuery: baseQueryWithReauth,
  endpoints: (builder) => ({
    search: builder.mutation<RagSearchOutput, RagSearchRequest>({
      query: (body) => ({
        url: 'rag/search',
        method: 'POST',
        body,
      }),
    }),

    searchHybrid: builder.mutation<RagSearchOutput, RagSearchRequest>({
      query: (body) => ({
        url: 'rag/search/hybrid',
        method: 'POST',
        body,
      }),
    }),
  }),
})

export const { useSearchMutation, useSearchHybridMutation } = searchApi
