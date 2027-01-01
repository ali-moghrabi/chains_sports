# Chains Sports store

`apps/web` is the Next.js storefront. `apps/api` is the NestJS backend. Run both: the website passes every `/api` request on to the backend.

## Website (`apps/web`)

You need [Node.js](https://nodejs.org) 20.9 or newer (22.12 or newer for the backend). The first run needs internet access to fetch the Archivo font.

```sh
cd apps/web
npm install
npm run dev            # http://localhost:3000
npm run build          # production build
npm start              # run the production build
npm run build:preview  # static copy in apps/web/out
```

The website looks for the backend at `http://localhost:4000`. Set `API_URL` in `apps/web/.env.local` to change that.

- Pages with the navbar: `app/(root)`. Login and sign-up: `app/(auth)`. Dashboard: `app/(admin)`. Each has its own `layout.tsx`; `app/layout.tsx` holds only what both share.
- Signed-in user in any client component: `useAuth()` from `components/auth/auth-provider.tsx`
- Hero slides (photo, crop, headline, button): `components/hero-slides.ts`
- Nav links: `LINKS` in `components/navbar.tsx`
- Shop: `/shop`, `/shop/<category>` and `/shop/<category>/2`, in `app/(root)/shop`. Product page: `/product/<web address>`, in `app/(root)/product`. Their parts are in `components/store`.
- Product cards anywhere: `<ProductGrid products={...} />` from `components/store/product-grid.tsx`
- Text of the WhatsApp messages: `lib/whatsapp.ts`. The number comes from the settings page.
- Store settings in any client component of the store: `useStoreSettings()` from `components/store/settings-provider.tsx`
- Prices: `<Price>` and `<Money>` from `components/store/price.tsx`. They add LBP by themselves when the admin has set a rate.
- Cart: `lib/cart.ts` holds what is in it, `components/store/cart` shows it. See [Cart](#cart).
- Movement of products in the store: `<Rise>` from `components/store/motion.tsx` (Framer Motion). The dashboard doesn't get product animations.

### Skeletons

Everything that loads shows a skeleton in the shape of what is coming.

- Building blocks: `Skeleton`, `Bone` and `times` from `components/skeleton.tsx`. Store shapes: `components/store/skeletons.tsx`. Dashboard shapes: `components/admin/skeletons.tsx`.
- A new page: export its skeleton from `loading.tsx` and add its address in `components/store/store-area.tsx` or `components/admin/admin-area.tsx`. The second makes it show right after a click.
- A list that is fetched again (search, filter): `useSkeleton(waiting)` from `components/use-skeleton.ts`. Very fast answers then show no skeleton.
- Photos: `<Photo>` from `components/photo.tsx` shows one until the photo is there.
- Shared button with the pixel hover: `components/pixel-button.tsx`

### How the store stays fast

Shop and product pages are made at their first visit and then kept, so most visits never reach the backend (`lib/store-api.ts`). The dashboard clears them after every change to a product or category, through `refreshStore()` in `lib/refresh-store.ts`. Anything else that changes what shoppers see, such as orders lowering the stock, must clear the `CATALOG` tag too. Otherwise the store catches up within 5 minutes.

### Cart

The cart is kept in the shopper's browser (`localStorage`), so it needs no login and no request to add, change or remove something. It stays after closing the browser and is the same in every tab.

- Read it with `useCart()`, change it with `addToCart()`, `setQuantity()`, `removeLine()` and `emptyCart()`, and open it with `openDrawer("cart")`.
- When it opens, it compares prices and stock with the shop through `app/api/cart/route.ts`. That is the only `/api` address answered by the website itself. It reads the kept product data, so it rarely reaches the backend.
- The insides of the panels are separate files that load after the page (`components/preloadable.tsx`).
- "Checkout" orders the cart. "Order now" on a product page orders that product only, with the choice in the address: `/checkout?product=hand-grips&size=M&quantity=1`.

### Orders

Only signed-in customers can order. Guests are sent to log in or sign up and then return to their checkout.

1. **pending**: the customer placed the order. The delivery price shows as "Calculating".
2. **quoted**: the admin set the delivery price at `/admin/orders`, which also accepts the order and takes the products off the stock.
3. **confirmed**: the customer agreed to the total at `/orders/<number>`. Only now the order is final, and the price can't change any more.
4. **delivered**, or **cancelled**. The customer can cancel until they confirm, the store until it is delivered. Cancelling puts the products back into the stock.

How orders are protected (`apps/api/src/features/orders`):

- The browser only says which products and how many. Names, prices and weights come from the database, and a price that differs from what the shopper saw stops the order.
- Every query for a customer's order also asks for that customer. Someone else's order is "not found".
- Names, phones and addresses are encrypted (AES-256-GCM), and phone numbers can be searched through a keyed hash (HMAC-SHA-256).
- Every order carries a seal, a keyed hash of its contents. A price or status changed directly in the database is noticed, shown to the admin and can't be confirmed.
- Every answer names the version it answers, so a customer can never confirm a price they haven't seen, and of two answers at the same moment only the first counts.
- The same checkout sent twice makes one order. A customer can have 5 orders waiting for the store, and place 15 in 10 minutes.

All of it needs `ORDERS_SECRET` in the backend's `.env`. **Keep a copy and never change it**: without it, the addresses of earlier orders can't be read again.

### LBP

The admin sets the rate at `/admin/currency`. Prices then show in both currencies, with LBP rounded to 1,000. An order keeps the rate it had when its delivery price was sent.

### Settings

At `/admin/settings` the admin sets the WhatsApp number, which order emails to get, a minimum order, and can pause new orders with a message. The backend checks the pause and the minimum on every order, whatever the website shows. `GET /api/settings` gives the store only what everyone may know, so never add private ones to it.

### Order emails

One Gmail address, set in the server's `.env`, sends and receives everything:

- **The customer** gets "Your order is confirmed" from it once they agree to the delivery price.
- **The shop** gets an email at it when an order is placed, and, if switched on, when a customer confirms or cancels.

1. Make a Gmail account for the store and turn on [2-Step Verification](https://myaccount.google.com/signinoptions/two-step-verification).
2. Make an app password at https://myaccount.google.com/apppasswords. Google shows its 16 letters once.
3. Put the address in `GMAIL_USER` and the 16 letters in `GMAIL_APP_PASSWORD`, then restart the backend.
4. Press "Send a test" at `/admin/settings`.

A normal Gmail account sends up to 500 emails a day, and each address counts as one. Changing the Google password ends the app password, so make a new one then.

Render's free plan blocks the way Gmail sends (SMTP), so the server needs a paid plan there, or another host that allows it.

#### New emails

`src/features/email/email-html.ts` has the frame, colors and button that every email shares. `orders/order-confirmed-email.ts` shows how to build one on it, and `EmailService.sendLater` sends it. An email goes to one address, so customers never see each other's. Old Outlook for Windows doesn't show our WebP product photos, and leaves their square empty.

An email never holds up an order. A failed one is tried twice more when that can help, and a last failure shows on the settings page. Phone numbers and streets are left out on purpose, because orders keep them encrypted. `SITE_URL` is the website's address for the links in emails; set it when the store goes online.

## Backend (`apps/api`)

You need a MongoDB database, either a free [Atlas](https://www.mongodb.com/atlas) cluster or MongoDB installed on your computer.

1. Copy `.env.example` to `.env`, then fill in `MONGODB_URI`, `JWT_SECRET` and `ORDERS_SECRET`. The file explains them.
2. `npm install`
3. `npm run start:dev` starts it on http://localhost:4000. The collections are created by themselves.

`npm test` checks the login, admin, category, product and order rules against the database in `.env` and deletes what it makes.

Each feature has its own folder in `src/features`. To require a signed-in user on a route, import `AuthModule` in the feature's module, add `@UseGuards(AuthGuard)` and read `@CurrentUser() user: AuthUser`.

| Route | Does |
| --- | --- |
| `POST /api/auth/signup` | Creates an account and signs in |
| `POST /api/auth/login` | Signs in, for 30 days with `remember` |
| `POST /api/auth/logout` | Ends the session on the server |
| `GET /api/auth/me` | The signed-in user, or `null` |
| `GET /api/admin/access` | What an admin still has to do before the dashboard opens |
| `POST /api/admin/mfa/setup`, `/mfa/setup/finish` | Connects an authenticator app |
| `POST /api/admin/unlock`, `/lock` | Opens the dashboard with a code, and locks it |
| `GET /api/categories` | Visible categories with their subcategories, for the store |
| `GET /api/products?category=&page=` | One page of visible products, newest first, for the store. `category` is its web address |
| `GET /api/products/:slug` | One visible product with up to 4 similar ones |
| `GET /api/currency` | The LBP rate, or `null` |
| `GET /api/settings` | WhatsApp number, whether orders are open, and the minimum order |
| `POST /api/orders` | Places an order (signed-in customers) |
| `GET /api/orders`, `GET /api/orders/:number` | The customer's own orders |
| `GET /api/orders/waiting`, `/last-contact` | How many wait for the customer's yes, and the last delivery details |
| `POST /api/orders/:number/confirm`, `/cancel` | The customer's answer to the delivery price |
| `GET /api/admin/orders?status=&search=&page=`, `GET /api/admin/orders/:number` | Orders for the store. `search` is an order or phone number |
| `POST /api/admin/orders/:number/quote`, `/deliver`, `/cancel` | Sets the delivery price, marks as delivered, or cancels |
| `GET`, `PUT /api/admin/currency` | Reads or sets the LBP rate |
| `GET`, `PUT /api/admin/settings` | Reads or saves the settings |
| `POST /api/admin/settings/test-email` | Sends a test to the store's own address |
| `GET`, `POST /api/admin/categories` | Lists every category, or adds one |
| `PUT`, `DELETE /api/admin/categories/:id` | Saves or deletes one |
| `PUT /api/admin/categories/order` | Saves the order of the categories in one place |
| `GET /api/admin/products?search=&category=&page=` | One page of products, newest first |
| `POST /api/admin/products`, `GET`, `PUT /api/admin/products/:id` | Adds, reads or saves one |
| `POST /api/admin/products/delete` | Deletes the products in `ids`, with their photos |
| `POST /api/admin/photos` | Takes one photo, makes it a small WebP and gives back its address |

Prices are whole US cents (`2550` is $25.50). Every product has `variants`, one per size and color, and each holds its own stock and, if it differs, its own price. Stock `null` means it isn't counted.

Search matches the start of words in the name, code, colors and category. Those words are kept in `searchWords`, which has an index. If you add products outside the dashboard, fill it in too.

Photos are kept in a public [Vercel Blob](https://vercel.com/docs/vercel-blob) store, and browsers load them straight from there. The backend needs `BLOB_READ_WRITE_TOKEN` for it; `.env.example` says where to find it. Everything else works without it. Only `src/features/photos/photos.service.ts` knows where photos are kept.

## Admin dashboard

Admins log in like customers. Opening `/admin` then asks for a code from their authenticator app. The dashboard locks after 1 hour without use, after 8 hours in any case, and at logout.

Run these in `apps/api`, with the backend's `.env` in place. The account must already exist.

```sh
npm run make-admin name@example.com    # prints a setup code, valid once for 24 hours
npm run reset-admin name@example.com   # lost phone: prints a new setup code
npm run remove-admin name@example.com  # back to a customer
```

Adding a page:

- Backend: start the controller's path with `admin`, such as `@Controller('admin/products')`. `AdminGuard` protects every such route by itself.
- Website: add `app/(admin)/admin/(dashboard)/products/page.tsx` and start it with `await requireAdmin()`. Load its data with `adminFetch()` from `lib/admin-fetch.ts`. `proxy.ts` also checks every request under `/admin`.
- Messages: `const toast = useToast()` from `components/admin/toast.tsx`, then `toast.success(title, text)` or `toast.error(title, text)`.
- Form parts (switch, checkbox, choices, field styles): `components/admin/fields.tsx`
- Skeleton: see [Skeletons](#skeletons)
- Sidebar links: `components/admin/nav.ts`

## Photo credits

Free for commercial use under the [Pexels License](https://www.pexels.com/license/). Replace with the brand's own photos when they arrive.

| File | Photographer | Source | Change |
| --- | --- | --- | --- |
| `hero/1.jpg` | Andrea Piacquadio | https://www.pexels.com/photo/3763699/ | Mirrored |
| `hero/2.jpg` | Ivan S | https://www.pexels.com/photo/4164645/ | None |
| `hero/3.jpg` | Ivan S | https://www.pexels.com/photo/4164659/ | Right edge cropped |
| `auth/rings.jpg` | Ivan S | https://www.pexels.com/photo/4164643/ | None |
