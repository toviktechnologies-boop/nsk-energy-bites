# NSK Energy Bites — Full-stack project

This project uses the newly supplied NSK Energy Bites HTML as the active customer homepage. Its original layout, content, product presentation, cart, checkout and WhatsApp handoff are retained. The palette is normalized to **Royal Purple `#2B0A4A`** and **Premium Gold `#D9B83F`** across the customer site and admin dashboard.

## Project structure
- `client/index.html` — active original customer website
- `client/admin.html` — single-admin order dashboard
- `client/vite.config.js` — proxies `/api` to Express on port 5000
- `server/src/index.js` — Express REST API, order validation, Supabase persistence and admin endpoints
- `server/supabase-schema.sql` — orders table

## 1. Run the customer website
Open a terminal in the `client` folder:

```powershell
npm install
npm run dev
```

Open `http://localhost:5173`. Admin dashboard: `http://localhost:5173/admin.html`.

## 2. Run the backend
Open a second terminal in the `server` folder:

```powershell
npm install
copy .env.example .env
npm run dev
```

Backend health check: `http://localhost:5000/api/health`. Keep both terminals running.

## 3. Configure Supabase
1. Open your Supabase project → SQL Editor.
2. Paste and run `server/supabase-schema.sql`.
3. In Supabase Project Settings → API, copy the Project URL and `service_role` key.
4. Put them in `server/.env` as `SUPABASE_URL` and `SUPABASE_SERVICE_ROLE_KEY`. Keep the service-role key on the server only.

## 4. Configure the single admin account
Set these values in `server/.env` and restart the server:

```env
PORT=5000
SUPABASE_URL=https://YOUR_PROJECT.supabase.co
SUPABASE_SERVICE_ROLE_KEY=YOUR_SERVICE_ROLE_KEY
ADMIN_EMAIL=admin@example.com
ADMIN_PASSWORD=replace-with-a-long-unique-password
JWT_SECRET=replace-with-a-long-random-secret
```

Then sign in at `http://localhost:5173/admin.html`.

## Order flow
The customer selects a quantity and submits checkout. The website keeps its original WhatsApp handoff and also sends the order and customer details to `POST /api/orders`. Express validates the request and stores it in Supabase. The admin can view orders and update their status. The customer still needs to tap the WhatsApp button to send the message, as in the supplied design.

## Notes
- Database saving and admin order viewing require valid Supabase settings.
- Do not put the Supabase service-role key in the client or publish `.env` files.
- Change the example admin credentials before deployment.
- Frontend and backend run in separate terminals during local development.
