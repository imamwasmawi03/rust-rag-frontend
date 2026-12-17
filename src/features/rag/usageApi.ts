import { createApi } from '@reduxjs/toolkit/query/react'
import type {
  PaginatedUsageOutput,
  RagUsageQuery,
  RagUsageSummaryQuery,
  RagUsageSummaryResponse,
} from '../../types/dto_rag'
import { baseQueryWithReauth } from '../refresh/refreshTokenApi'

/** GET `/api/web/rag/usage` & `/api/web/rag/usage/summary` */
export const usageApi = createApi({
  reducerPath: 'usageApi',
  baseQuery: baseQueryWithReauth,
  tagTypes: ['Usage'],
  keepUnusedDataFor: 30,
  endpoints: (builder) => ({
    getUsage: builder.query<PaginatedUsageOutput, RagUsageQuery | void>({
      query: (params) => ({
        url: 'rag/usage',
        params: params ?? undefined,
      }),
      providesTags: (result) =>
        result?.data
          ? [
              ...result.data.map(({ id }) => ({
                type: 'Usage' as const,
                id,
              })),
              { type: 'Usage', id: 'LIST' },
            ]
          : [{ type: 'Usage', id: 'LIST' }],
    }),

    getUsageSummary: builder.query<
      RagUsageSummaryResponse,
      RagUsageSummaryQuery | void
    >({
      query: (params) => ({
        url: 'rag/usage/summary',
        params: params ?? undefined,
      }),
      providesTags: [{ type: 'Usage', id: 'SUMMARY' }],
    }),
  }),
})

export const { useGetUsageQuery, useGetUsageSummaryQuery } = usageApi
