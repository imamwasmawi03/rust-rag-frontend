# Frontend POS (React) — Stack & Struktur Project

## Tech Stack

| Area | Teknologi | Catatan |
| --- | --- | --- |
| Build tool | Vite 8 | `@vitejs/plugin-react` (Oxc) |
| UI | React 19 + TypeScript 6 | `jsx: react-jsx` |
| Styling | Tailwind CSS 4 | Tanpa `tailwind.config`, via `@tailwindcss/vite` |
| State global | Redux Toolkit 2 | Slice `auth` + puluhan RTK Query API |
| Data fetching | RTK Query | `createApi` dari `@reduxjs/toolkit/query/react` |
| Routing | React Router 8 | Import dari `react-router` |
| Ikon | lucide-react | |
| Grafik | recharts | Dashboard & laporan |
| Notifikasi | react-light-notifications | Dibungkus `utils/notification.ts` |
| QR | qrcode | QRIS & barcode |
| Query cache cadangan | `@tanstack/react-query` | Terpasang tapi belum dipakai |

Node yang disarankan: **Node 22 LTS**.

---

## Struktur Folder

```text
frontend_pos_react/
├── index.html
├── vite.config.ts
├── Dockerfile
├── compose.yml
├── nginx.conf
├── .env / .env.production
└── src/
    ├── main.tsx                 # entry: provider + router
    ├── App.tsx                  # landing page publik (/welcome)
    ├── Providers.tsx            # Redux, React Query, Session, Store, host dialog
    ├── AuthBootstrap.tsx        # memulihkan sesi dari cookie refresh
    ├── Guard.tsx                # guard login + guard role halaman
    ├── routes/index.tsx         # definisi seluruh route
    ├── features/                # lapisan API per domain (RTK Query)
    │   ├── auth/
    │   ├── product/productApi.ts
    │   ├── refresh/refreshTokenApi.ts
    │   └── ...
    ├── hooks/                   # custom hook per halaman (state + handler)
    ├── pages/                   # komponen halaman + layout
    │   ├── layout/              # header, sidebar, mobile menu, menu.ts
    │   ├── pos/pos.tsx
    │   └── ...
    ├── components/              # komponen reusable per domain
    │   ├── ui/                  # ConfirmHost, NotifyHost
    │   ├── stock/
    │   └── ...
    ├── context/
    │   ├── SessionContext.tsx   # role & sesi turunan
    │   └── StoreContext.tsx     # toko terpilih (localStorage)
    ├── store/
    │   ├── store.ts             # configureStore + semua reducer/middleware
    │   └── hooks.ts             # typed useAppDispatch/useAppSelector
    ├── types/                   # DTO request/response per domain
    ├── utils/                   # helper lintas fitur
    └── assets/
```

## Pola Lapisan

```text
pages/xxx.tsx
   └── hooks/xxx_hook.ts        (state UI, handler, validasi, gabung data)
          └── features/xxx/xxxApi.ts   (endpoint + cache tag)
                 └── types/dto_xxx.ts  (tipe request/response)
```

Tidak semua halaman memakai hook, tetapi pola ini standar untuk fitur seperti `product`, `stock`, `customer`, dan `pos`.
