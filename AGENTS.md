<!-- BEGIN:nextjs-agent-rules -->

## This is NOT the Next.js you know

This version has breaking changes — APIs, conventions, and file structure may all differ from your training data. Read the relevant guide in `node_modules/next/dist/docs/` (resolved from this file's directory; in monorepos the `next` package may not be visible from the repo root) before writing any code. Heed deprecation notices.

This block is written and re-added by `next dev` — verify at `node_modules/next/dist/server/lib/generate-agent-files.js`. Removing it from a diff only re-creates the uncommitted change; committing it with your work keeps the tree clean.

<!-- END:nextjs-agent-rules -->

# Project conventions

This is an open-source sample app. Customers read the code to learn the
Virtual Accounts API, so keep it short, clear and commented where the API
needs explaining.

## Package manager

pnpm only. Never use npm/yarn; never commit a `package-lock.json`.

## Components

- UI primitives are shadcn built on **Base UI** (`@base-ui/react`), except the drawer, which is the **vaul** shadcn component.
- Add shadcn components only with the CLI: `pnpm dlx shadcn@latest add <component>`. Never hand-write files in `components/ui/`.
- Shared non-primitive components (e.g. `DeviceFrame`, `CopyButton`) live in `components/common/`.
- Screens rendered inside the device frame live in `components/screens/`.
- Shared React hooks live in `hooks/` (aliased `@/hooks`).
- Framework-free helpers live in `lib/` (aliased `@/lib`). Server-only code lives in `lib/server/` and imports `server-only`.

## Auth and identity

- Sign-in is **Crossmint Auth** (email code), from `CrossmintAuthProvider` in `app/providers.tsx`. `CrossmintWalletProvider` creates the wallet at login (`createOnLogin`).
- Client components read `useCrossmintAuth()` (`login`, `logout`, `jwt`, `user`, `status`) and `useWallet()`.
- Server actions take the JWT as their first argument and call `identityFromJwt` (`lib/server/crossmint.ts`). Never trust an email, user locator or wallet address from the client.
- The user locator is `email:<lowercase email>`. A `userId:` locator names a different, project-scoped user: do not use it.
- The dummy KYC identity is in `lib/server/kyc-fixture.ts`. It must stay an EU/EEA resident: EUR virtual accounts are only open to EU/EEA residents.

## Crossmint API

- Server-key calls go through `crossmintFetch` (`lib/server/crossmint.ts`), which never throws on an HTTP error.
- Virtual accounts: `POST /2026-09-16/virtual-accounts` (idempotent: returns the existing account), `GET /2026-09-16/virtual-accounts` (list, filtered on the server by `userLocator`) and `GET /2026-09-16/virtual-accounts/{virtualAccountId}`. The id field is `virtualAccountId`. Error codes look like `payments:virtual-account.not-found`.
- Staging is the source of truth for API shapes: check a response there before you rely on a field or an error code.
- Users: `/2025-06-09/users/{userLocator}`, `.../legal-documents`, `.../identity-verification`.
- Log outcomes only (`logStep`). Never log keys, KYC data or bank details.

## Fonts

- UI text uses the **system sans** stack (`--font-sans` in `globals.css`).
- **Mona Sans** is display-only (`font-display`), for the balance figure.

## Theme

- `app/globals.css` is the theme (brand primary **#4564FF**). Light mode only.
- **Never hardcode colors in components**: no hex/rgb/oklch literals and no raw Tailwind palette classes. Use theme tokens (`bg-primary`, `text-muted-foreground`, `bg-success`, …). Add new colors as tokens in `globals.css` first. Exceptions: black-alpha scrims and shadows, and unedited `components/ui/` files.

## Icons

- UI icons: `lucide-react`.
- Token marks are static SVGs in `public/icons/tokens/`, rendered with `next/image`.

## Formatting and linting

- **Prettier is the only formatter** (`prettier.config.mjs`, with Tailwind class sorting): `pnpm format` / `pnpm format:check`.
- ESLint (`pnpm lint`) is for correctness only.
- `pnpm typecheck` runs `tsc --noEmit`.
