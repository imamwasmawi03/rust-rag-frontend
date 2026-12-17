import { configureStore } from '@reduxjs/toolkit'
import { authApi } from '../features/auth/authApi'
import authReducer from '../features/auth/authSlice'
import { chatApi } from '../features/rag/chatApi'
import { collectionApi } from '../features/rag/collectionApi'
import { conversationApi } from '../features/rag/conversationApi'
import { documentApi } from '../features/rag/documentApi'
import { embeddingSpaceApi } from '../features/rag/embeddingSpaceApi'
import { providerApi } from '../features/rag/providerApi'
import { searchApi } from '../features/rag/searchApi'
import { usageApi } from '../features/rag/usageApi'
import { healthApi } from '../features/system/healthApi'

export const store = configureStore({
  reducer: {
    auth: authReducer,
    [authApi.reducerPath]: authApi.reducer,
    [collectionApi.reducerPath]: collectionApi.reducer,
    [documentApi.reducerPath]: documentApi.reducer,
    [searchApi.reducerPath]: searchApi.reducer,
    [chatApi.reducerPath]: chatApi.reducer,
    [conversationApi.reducerPath]: conversationApi.reducer,
    [providerApi.reducerPath]: providerApi.reducer,
    [embeddingSpaceApi.reducerPath]: embeddingSpaceApi.reducer,
    [usageApi.reducerPath]: usageApi.reducer,
    [healthApi.reducerPath]: healthApi.reducer,
  },
  middleware: (getDefaultMiddleware) =>
    getDefaultMiddleware().concat(
      authApi.middleware,
      collectionApi.middleware,
      documentApi.middleware,
      searchApi.middleware,
      chatApi.middleware,
      conversationApi.middleware,
      providerApi.middleware,
      embeddingSpaceApi.middleware,
      usageApi.middleware,
      healthApi.middleware,
    ),
})

export type RootState = ReturnType<typeof store.getState>
export type AppDispatch = typeof store.dispatch
