import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import { RouterProvider } from 'react-router'
import './index.css'
import { AppProviders } from './Providers'
import AuthBootstrap from './AuthBootstrap'
import { router } from './routes'

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <AppProviders>
      <AuthBootstrap>
        <RouterProvider router={router} />
      </AuthBootstrap>
    </AppProviders>
  </StrictMode>,
)
