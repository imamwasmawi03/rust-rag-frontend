import { createBrowserRouter } from 'react-router'
import AppLayout from '../components/layout/AppLayout'
import Guard from '../Guard'
import NotFound from '../pages/404/NotFound'
import ChatPage from '../pages/chat/Chat'
import CollectionsPage from '../pages/collections/Collections'
import Dashboard from '../pages/dashboard/Dashboard'
import DocumentsPage from '../pages/documents/Documents'
import EmbeddingSpacesPage from '../pages/embedding-spaces/EmbeddingSpaces'
import HealthPage from '../pages/health/Health'
import ProvidersPage from '../pages/providers/Providers'
import SearchPage from '../pages/search/Search'
import SignIn from '../pages/signin/SignIn'
import SignUp from '../pages/signup/SignUp'
import UsagePage from '../pages/usage/Usage'

export const router = createBrowserRouter([
  { path: '/signin', element: <SignIn /> },
  { path: '/signup', element: <SignUp /> },
  {
    element: <Guard requireManage />,
    children: [
      {
        path: '/',
        element: <AppLayout />,
        children: [
          { index: true, element: <Dashboard /> },
          { path: 'chat', element: <ChatPage /> },
          { path: 'search', element: <SearchPage /> },
          { path: 'collections', element: <CollectionsPage /> },
          { path: 'documents', element: <DocumentsPage /> },
          { path: 'providers', element: <ProvidersPage /> },
          { path: 'embedding-spaces', element: <EmbeddingSpacesPage /> },
          { path: 'usage', element: <UsagePage /> },
          { path: 'health', element: <HealthPage /> },
        ],
      },
    ],
  },
  { path: '*', element: <NotFound /> },
])
