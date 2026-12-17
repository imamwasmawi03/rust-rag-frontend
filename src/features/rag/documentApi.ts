import { createApi } from '@reduxjs/toolkit/query/react'
import type { ResponseOutput } from '../../types/dto_common'
import type {
  IngestRagUrlRequest,
  PaginatedDocumentOutput,
  RagDocumentListQuery,
  RagDocumentResponse,
  UploadRagDocumentRequest,
} from '../../types/dto_rag'
import { baseQueryWithReauth } from '../refresh/refreshTokenApi'

/** GET/POST/DELETE `/api/web/rag/documents` */
export const documentApi = createApi({
  reducerPath: 'documentApi',
  baseQuery: baseQueryWithReauth,
  // 'Collection' dipakai untuk invalidasi silang (document_count).
  tagTypes: ['Document', 'Collection'],
  keepUnusedDataFor: 120,
  refetchOnReconnect: true,
  endpoints: (builder) => ({
    getDocuments: builder.query<
      PaginatedDocumentOutput,
      RagDocumentListQuery | void
    >({
      query: (params) => ({
        url: 'rag/documents',
        params: params ?? undefined,
      }),
      providesTags: (result) =>
        result?.data
          ? [
              ...result.data.map(({ id }) => ({
                type: 'Document' as const,
                id,
              })),
              { type: 'Document', id: 'LIST' },
            ]
          : [{ type: 'Document', id: 'LIST' }],
    }),

    getDocumentById: builder.query<RagDocumentResponse, string>({
      query: (id) => `rag/documents/${id}`,
      providesTags: (_result, _error, id) => [{ type: 'Document', id }],
    }),

    // multipart/form-data: `collection_id`, `title` (opsional), `file`.
    uploadDocument: builder.mutation<
      RagDocumentResponse,
      UploadRagDocumentRequest
    >({
      query: ({ collection_id, title, file }) => {
        const formData = new FormData()
        formData.append('collection_id', collection_id)
        if (title?.trim()) formData.append('title', title.trim())
        formData.append('file', file)
        return {
          url: 'rag/documents/upload',
          method: 'POST',
          body: formData,
        }
      },
      invalidatesTags: [
        { type: 'Document', id: 'LIST' },
        { type: 'Collection', id: 'LIST' },
      ],
    }),

    // URL diantrekan; dokumen diproses worker di backend.
    ingestUrl: builder.mutation<RagDocumentResponse, IngestRagUrlRequest>({
      query: (body) => ({
        url: 'rag/documents/ingest-url',
        method: 'POST',
        body,
      }),
      invalidatesTags: [
        { type: 'Document', id: 'LIST' },
        { type: 'Collection', id: 'LIST' },
      ],
    }),

    // Alias lama `POST /api/web/rag/documents/url` (handler sama).
    ingestUrlLegacy: builder.mutation<RagDocumentResponse, IngestRagUrlRequest>({
      query: (body) => ({
        url: 'rag/documents/url',
        method: 'POST',
        body,
      }),
      invalidatesTags: [
        { type: 'Document', id: 'LIST' },
        { type: 'Collection', id: 'LIST' },
      ],
    }),

    reindexDocument: builder.mutation<RagDocumentResponse, string>({
      query: (id) => ({
        url: `rag/documents/${id}/reindex`,
        method: 'POST',
      }),
      invalidatesTags: (_result, _error, id) => [
        { type: 'Document', id },
        { type: 'Document', id: 'LIST' },
      ],
    }),

    deleteDocument: builder.mutation<ResponseOutput, string>({
      query: (id) => ({
        url: `rag/documents/${id}`,
        method: 'DELETE',
      }),
      invalidatesTags: (_result, _error, id) => [
        { type: 'Document', id },
        { type: 'Document', id: 'LIST' },
        { type: 'Collection', id: 'LIST' },
      ],
    }),
  }),
})

export const {
  useGetDocumentsQuery,
  useLazyGetDocumentsQuery,
  useGetDocumentByIdQuery,
  useUploadDocumentMutation,
  useIngestUrlMutation,
  useIngestUrlLegacyMutation,
  useReindexDocumentMutation,
  useDeleteDocumentMutation,
} = documentApi
