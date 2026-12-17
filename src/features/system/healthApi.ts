import { createApi, fetchBaseQuery } from '@reduxjs/toolkit/query/react'
import type { HealthOutput } from '../../types/dto_system'
import { API_ORIGIN } from '../../utils/api'

/**
 * Health check berada di root origin (`/health`), di luar prefix
 * `/api/web`, sehingga memakai base query tersendiri.
 */
export const healthApi = createApi({
  reducerPath: 'healthApi',
  baseQuery: fetchBaseQuery({ baseUrl: API_ORIGIN }),
  tagTypes: ['Health'],
  endpoints: (builder) => ({
    getHealth: builder.query<HealthOutput, void>({
      query: () => 'health',
      keepUnusedDataFor: 10,
    }),
  }),
})

export const { useGetHealthQuery } = healthApi
