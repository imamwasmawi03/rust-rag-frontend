import { createApi } from '@reduxjs/toolkit/query/react'
import type { ResponseOutput } from '../../types/dto_common'
import type {
  CreateRagCollectionRequest,
  PaginatedCollectionOutput,
  RagCollectionListQuery,
  RagCollectionResponse,
  UpdateRagCollectionRequest,
} from '../../types/dto_rag'
import { baseQueryWithReauth } from '../refresh/refreshTokenApi'

/** GET/POST/PATCH/DELETE `/api/web/rag/collections` */
export const collectionApi = createApi({
  reducerPath: 'collectionApi',
  baseQuery: baseQueryWithReauth,
  // 'Document' dipakai untuk invalidasi silang saat collection dihapus.
  tagTypes: ['Collection', 'Document'],
  keepUnusedDataFor: 300,
  refetchOnReconnect: true,
  endpoints: (builder) => ({
    getCollections: builder.query<
      PaginatedCollectionOutput,
      RagCollectionListQuery | void
    >({
      query: (params) => ({
        url: 'rag/collections',
        params: params ?? undefined,
      }),
      providesTags: (result) =>
        result?.data
          ? [
              ...result.data.map(({ id }) => ({
                type: 'Collection' as const,
                id,
              })),
              { type: 'Collection', id: 'LIST' },
            ]
          : [{ type: 'Collection', id: 'LIST' }],
    }),

    getCollectionById: builder.query<RagCollectionResponse, string>({
      query: (id) => `rag/collections/${id}`,
      providesTags: (_result, _error, id) => [{ type: 'Collection', id }],
    }),

    createCollection: builder.mutation<
      RagCollectionResponse,
      CreateRagCollectionRequest
    >({
      query: (body) => ({
        url: 'rag/collections',
        method: 'POST',
        body,
      }),
      invalidatesTags: [{ type: 'Collection', id: 'LIST' }],
    }),

    updateCollection: builder.mutation<
      RagCollectionResponse,
      { id: string; data: UpdateRagCollectionRequest }
    >({
      query: ({ id, data }) => ({
        url: `rag/collections/${id}`,
        method: 'PATCH',
        body: data,
      }),
      invalidatesTags: (_result, _error, { id }) => [
        { type: 'Collection', id },
        { type: 'Collection', id: 'LIST' },
      ],
    }),

    deleteCollection: builder.mutation<ResponseOutput, string>({
      query: (id) => ({
        url: `rag/collections/${id}`,
        method: 'DELETE',
      }),
      invalidatesTags: (_result, _error, id) => [
        { type: 'Collection', id },
        { type: 'Collection', id: 'LIST' },
        { type: 'Document', id: 'LIST' },
      ],
    }),
  }),
})

export const {
  useGetCollectionsQuery,
  useLazyGetCollectionsQuery,
  useGetCollectionByIdQuery,
  useCreateCollectionMutation,
  useUpdateCollectionMutation,
  useDeleteCollectionMutation,
} = collectionApi
