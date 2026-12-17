import { createApi } from '@reduxjs/toolkit/query/react'
import type { ResponseOutput } from '../../types/dto_common'
import type {
  PaginatedConversationOutput,
  RagConversationListQuery,
  RagConversationMessagesOutput,
  RagConversationResponse,
} from '../../types/dto_rag'
import { baseQueryWithReauth } from '../refresh/refreshTokenApi'

/** GET/DELETE `/api/web/rag/conversations` */
export const conversationApi = createApi({
  reducerPath: 'conversationApi',
  baseQuery: baseQueryWithReauth,
  tagTypes: ['Conversation', 'Message'],
  keepUnusedDataFor: 120,
  endpoints: (builder) => ({
    getConversations: builder.query<
      PaginatedConversationOutput,
      RagConversationListQuery | void
    >({
      query: (params) => ({
        url: 'rag/conversations',
        params: params ?? undefined,
      }),
      providesTags: (result) =>
        result?.data
          ? [
              ...result.data.map(({ id }) => ({
                type: 'Conversation' as const,
                id,
              })),
              { type: 'Conversation', id: 'LIST' },
            ]
          : [{ type: 'Conversation', id: 'LIST' }],
    }),

    getConversationById: builder.query<RagConversationResponse, string>({
      query: (id) => `rag/conversations/${id}`,
      providesTags: (_result, _error, id) => [{ type: 'Conversation', id }],
    }),

    getConversationMessages: builder.query<
      RagConversationMessagesOutput,
      { id: string; page?: number; page_size?: number }
    >({
      query: ({ id, ...params }) => ({
        url: `rag/conversations/${id}/messages`,
        params,
      }),
      providesTags: (_result, _error, { id }) => [
        { type: 'Message', id },
      ],
    }),

    deleteConversation: builder.mutation<ResponseOutput, string>({
      query: (id) => ({
        url: `rag/conversations/${id}`,
        method: 'DELETE',
      }),
      invalidatesTags: (_result, _error, id) => [
        { type: 'Conversation', id },
        { type: 'Conversation', id: 'LIST' },
        { type: 'Message', id },
      ],
    }),
  }),
})

export const {
  useGetConversationsQuery,
  useGetConversationByIdQuery,
  useGetConversationMessagesQuery,
  useLazyGetConversationMessagesQuery,
  useDeleteConversationMutation,
} = conversationApi
