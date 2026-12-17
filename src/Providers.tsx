import type { ReactNode } from 'react'
import { Provider } from 'react-redux'
import { ToastProvider } from './components/ui/ToastProvider'
import { SessionProvider } from './context/SessionProvider'
import { store } from './store/store'

export function AppProviders({ children }: { children: ReactNode }) {
  return (
    <Provider store={store}>
      <SessionProvider>
        <ToastProvider>{children}</ToastProvider>
      </SessionProvider>
    </Provider>
  )
}
