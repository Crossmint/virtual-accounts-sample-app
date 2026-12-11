# Crossmint EUR Virtual Accounts Sample App

A sample app for the Crossmint Virtual Accounts API. A user logs in with
their email, gets a personal IBAN, and the euros they send to it by SEPA
transfer arrive in their wallet as stablecoins.

The app shows a mobile UI in a device frame on desktop, and full screen on a
phone. Use the code as a reference when you integrate virtual accounts.

## The flow

1. **Log in.** Crossmint Auth signs the user in with an email code. At login,
   the wallet SDK creates the user's wallet (Base Sepolia), or loads it.
2. **Accept the terms.** The user accepts the Crossmint Terms of Service (EU
   region) and the Privacy Policy:
   `PUT /2025-06-09/users/{userLocator}/legal-documents`.
3. **Verify the identity.** The server shares the user's KYC data
   (`PUT /2025-06-09/users/{userLocator}`) and documents, an ID and a selfie
   (`POST /2025-06-09/documents`), starts verification
   (`PUT .../identity-verification`), and polls until full onramp KYC is
   `verified` (`GET .../identity-verification`).
4. **Open the account.**
   `POST /2026-09-16/virtual-accounts` with the user, the source currency
   (`eur`) and the destination (wallet address and token). The call is
   idempotent: it returns the existing account if there is one.
5. **Show the IBAN.** The account is `pending` until the bank opens it, then
   `active` with deposit instructions (IBAN, BIC, account holder, bank).
   `GET /2026-09-16/virtual-accounts/{virtualAccountId}` reads it. When the
   user comes back, `GET /2026-09-16/virtual-accounts` finds their account.
6. **Receive deposits.** Each SEPA transfer to the IBAN becomes an onramp
   order, and the stablecoins arrive in the wallet. The home screen shows the
   wallet balance and transfers. With webhooks set up, the "Add money" sheet
   also lists the deposits.

> **Demo identity.** To keep the demo short, step 3 sends a fixed test
> identity (a resident of Madrid, Spain) and placeholder document images for
> every user, from `lib/server/kyc-fixture.ts`. In production, send the data your own KYC
> provider verified, or use Crossmint's hosted KYC. Never send dummy data.

## Code map

| What                                               | Where                                         |
| -------------------------------------------------- | --------------------------------------------- |
| Terms, KYC and verification (server actions)       | `app/actions/onboarding.ts`                   |
| Open and read the virtual account (server actions) | `app/actions/virtual-account.ts`              |
| Webhook receiver (Svix signature check)            | `app/api/webhooks/route.ts`                   |
| Server-key API calls, JWT check                    | `lib/server/crossmint.ts`                     |
| Test KYC identity                                  | `lib/server/kyc-fixture.ts`                   |
| Virtual account response parsing                   | `lib/virtual-account.ts`                      |
| Setup flow and polling (client)                    | `hooks/use-virtual-account.ts`                |
| IBAN screen                                        | `components/screens/bank-transfer-screen.tsx` |
| Auth and wallet providers                          | `app/providers.tsx`                           |

### Security notes

- The server key (`sk_`) stays on the server. The browser calls server
  actions, never the Crossmint API with the server key.
- Each server action gets the Crossmint Auth JWT, verifies it, and reads the
  user's email from Crossmint. It never trusts an email, user locator or
  wallet address sent by the browser.
- The user locator is `email:<email>`, the same user that Crossmint Auth signs
  in and that owns the wallet.
- The server reads the wallet address itself
  (`GET /2025-06-09/wallets/email:<email>:evm`) before it opens the account.
- Logs show outcomes only, never keys, KYC data or bank details.

## Set up

You need a Crossmint **staging** project with:

- **Virtual accounts** turned on (the `virtualAccounts` add-on). Without it,
  the API returns `ADDON_REQUIRED`. Ask your Crossmint contact to turn it on.
- **KYC data imports** as the KYC data collection method (project settings),
  so the server can share KYC data. Without it, the users KYC endpoints answer
  "This project is not configured to support the users KYC endpoints".
- **Crossmint Auth** turned on, with email login.
- A **client key** and a **server key** with the scopes in `.env.template`.

```bash
pnpm install
cp .env.template .env.local   # then fill in the keys
pnpm dev
```

Open [http://localhost:3000](http://localhost:3000).

### Webhooks (optional)

The app polls the account status, so it works without webhooks. To list bank
deposits, and to get status changes as they happen:

1. Expose the app on a public URL (deploy it, or run a tunnel such as
   `ngrok http 3000`).
2. In the Crossmint console, add a webhook endpoint for
   `<your URL>/api/webhooks` and subscribe it to
   `virtual_accounts.status.updated` and the `orders.*` events.
3. Copy the endpoint's signing secret (`whsec_...`) into
   `CROSSMINT_WEBHOOK_SECRET`.

The app keeps webhook events in a JSON file (`.data/` locally, `/tmp` on
Vercel). That is enough for a demo. In production, use a database.

## Staging notes

- You cannot simulate a SEPA deposit with the API. The staging IBAN comes from
  the bank partner's sandbox, so a real SEPA transfer does not reach it. To
  test a deposit on staging, ask Crossmint to send a sandbox payment to it.
- Crossmint only converts a deposit when the sender's name matches the KYC
  name of the account holder (Ana García in this demo). A deposit from anyone
  else is held and returned.
- The bank allows one account holder per email. Use a new email for each new
  test user.
- Sign in with an email that has never done KYC with Crossmint. Crossmint
  stores a user's country of residence once, and the API cannot change it. If
  the email already has a country other than Spain, the demo identity is
  refused with "The country of residence is already set".
- Deposits arrive as USDC on Base Sepolia (`base-sepolia:usdc` in
  `lib/crossmint.ts`). The destination token must be an onramp token of the
  environment.

## Stack

- Next.js (App Router), React, TypeScript
- Crossmint React SDK (`@crossmint/client-sdk-react-ui`) for auth and wallets
- Crossmint server SDK (`@crossmint/server-sdk`) to verify the JWT
- Tailwind CSS v4, shadcn/ui on Base UI, lucide icons
- Svix to verify webhook signatures

Contributor conventions are in [AGENTS.md](./AGENTS.md).

## License

[MIT](./LICENSE)
