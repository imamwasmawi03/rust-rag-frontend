import { createApi } from '@reduxjs/toolkit/query/react'
import type {
  RagEmbeddingSpaceListOutput,
  RagEmbeddingSpaceRequest,
  RagEmbeddingSpaceResponse,
} from '../../types/dto_rag'
import type { ResponseOutput } from '../../types/dto_common'
import { baseQueryWithReauth } from '../refresh/refreshTokenApi'

/** GET/POST `/api/web/rag/embedding-spaces` */
export const embeddingSpaceApi = createApi({
  reducerPath: 'embeddingSpaceApi',
  baseQuery: baseQueryWithReauth,
  tagTypes: ['EmbeddingSpace'],
  keepUnusedDataFor: 60,
  endpoints: (builder) => ({
    getEmbeddingSpaces: builder.query<RagEmbeddingSpaceListOutput, void>({
      query: () => 'rag/embedding-spaces',
      providesTags: (result) =>
        result?.data
          ? [
              ...result.data.map(({ id }) => ({
                type: 'EmbeddingSpace' as const,
                id,
              })),
              { type: 'EmbeddingSpace', id: 'LIST' },
            ]
          : [{ type: 'EmbeddingSpace', id: 'LIST' }],
    }),

    createEmbeddingSpace: builder.mutation<
      RagEmbeddingSpaceResponse,
      RagEmbeddingSpaceRequest
    >({
      query: (body) => ({
        url: 'rag/embedding-spaces',
        method: 'POST',
        body,
      }),
      invalidatesTags: [{ type: 'EmbeddingSpace', id: 'LIST' }],
    }),

    deleteEmbeddingSpace: builder.mutation<ResponseOutput, string>({
      query: (id) => ({
        url: `rag/embedding-spaces/${id}`,
        method: 'DELETE',
      }),
      invalidatesTags: [{ type: 'EmbeddingSpace', id: 'LIST' }],
    }),
  }),
})

export const {
  useGetEmbeddingSpacesQuery,
  useCreateEmbeddingSpaceMutation,
  useDeleteEmbeddingSpaceMutation,
} = embeddingSpaceApi
