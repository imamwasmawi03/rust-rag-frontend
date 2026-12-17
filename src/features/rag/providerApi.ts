import { createApi } from '@reduxjs/toolkit/query/react'
import type { ResponseOutput } from '../../types/dto_common'
import type {
  RagProviderConfigRequest,
  RagProviderHealthListOutput,
  RagProviderHealthOutput,
  RagProviderListOutput,
  RagProviderResponse,
  RagProviderTestRequest,
} from '../../types/dto_rag'
import { baseQueryWithReauth } from '../refresh/refreshTokenApi'

/** GET/POST/DELETE `/api/web/rag/providers` */
export const providerApi = createApi({
  reducerPath: 'providerApi',
  baseQuery: baseQueryWithReauth,
  tagTypes: ['Provider'],
  keepUnusedDataFor: 60,
  endpoints: (builder) => ({
    getProviders: builder.query<RagProviderListOutput, void>({
      query: () => 'rag/providers',
      providesTags: (result) =>
        result?.data
          ? [
              ...result.data.map(({ id }) => ({
                type: 'Provider' as const,
                id,
              })),
              { type: 'Provider', id: 'LIST' },
            ]
          : [{ type: 'Provider', id: 'LIST' }],
    }),

    createProvider: builder.mutation<
      RagProviderResponse,
      RagProviderConfigRequest
    >({
      query: (body) => ({
        url: 'rag/providers',
        method: 'POST',
        body,
      }),
      invalidatesTags: [{ type: 'Provider', id: 'LIST' }],
    }),

    updateProvider: builder.mutation<
      RagProviderResponse,
      { id: string; body: RagProviderConfigRequest }
    >({
      query: ({ id, body }) => ({
        url: `rag/providers/${id}`,
        method: 'PUT',
        body,
      }),
      invalidatesTags: (_result, _error, { id }) => [
        { type: 'Provider', id },
        { type: 'Provider', id: 'LIST' },
        { type: 'Provider', id: 'HEALTH' },
      ],
    }),

    deleteProvider: builder.mutation<ResponseOutput, string>({
      query: (id) => ({
        url: `rag/providers/${id}`,
        method: 'DELETE',
      }),
      invalidatesTags: (_result, _error, id) => [
        { type: 'Provider', id },
        { type: 'Provider', id: 'LIST' },
      ],
    }),

    getProvidersHealth: builder.query<RagProviderHealthListOutput, void>({
      query: () => 'rag/providers/health',
      providesTags: [{ type: 'Provider', id: 'HEALTH' }],
    }),

    testProvider: builder.mutation<
      RagProviderHealthOutput,
      RagProviderTestRequest
    >({
      query: (body) => ({
        url: 'rag/providers/test',
        method: 'POST',
        body,
      }),
    }),
  }),
})

export const {
  useGetProvidersQuery,
  useCreateProviderMutation,
  useUpdateProviderMutation,
  useDeleteProviderMutation,
  useGetProvidersHealthQuery,
  useTestProviderMutation,
} = providerApi
