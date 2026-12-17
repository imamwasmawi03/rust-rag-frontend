import { createApi } from '@reduxjs/toolkit/query/react'
import type { RagChatOutput, RagChatRequest } from '../../types/dto_rag'
import { baseQueryWithReauth } from '../refresh/refreshTokenApi'

/** POST `/api/web/rag/chat` (non-stream). */
export const chatApi = createApi({
  reducerPath: 'chatApi',
  baseQuery: baseQueryWithReauth,
  tagTypes: ['Conversation'],
  endpoints: (builder) => ({
    chat: builder.mutation<RagChatOutput, RagChatRequest>({
      query: (body) => ({
        url: 'rag/chat',
        method: 'POST',
        body,
      }),
      invalidatesTags: [{ type: 'Conversation', id: 'LIST' }],
    }),
  }),
})

export const { useChatMutation } = chatApi
