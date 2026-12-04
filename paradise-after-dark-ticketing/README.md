# PARADISE AFTER DARK 2027 — Booking & QR Entry System

A working starter application for Anjani Entertainments: customer bookings, SendGrid email delivery with individual QR tickets, and an authenticated admin scanner with one-time check-in.

## Requirements
- Windows 10/11, macOS or Linux
- Node.js 20 LTS or newer (https://nodejs.org/)
- A SendGrid account and a verified sender identity/domain

## 1. Configure the backend
1. Open the `server` folder.
2. Copy `.env.example` to `.env`.
3. Edit `server/.env` and set:
   - `TICKET_SECRET`: long random secret, 32+ characters.
   - `ADMIN_USERNAME` and `ADMIN_PASSWORD`: strong private admin credentials.
   - `SENDGRID_API_KEY`: your SendGrid API key (Mail Send permission).
   - `SENDGRID_FROM_EMAIL`: sender address verified in SendGrid.
4. Adjust event name, date and venue if required.

Never put the SendGrid API key in the client folder or commit `.env` to Git.

## 2. Install and run locally (Windows)
Open PowerShell in the project root:

```powershell
npm install
npm run install:all
npm run dev
```

Open the customer website at http://localhost:5173 and admin at http://localhost:5173/#admin.
The Vite development server proxies `/api` requests to the backend on port 4000.

## 3. SendGrid setup
- In SendGrid, complete Sender Authentication (prefer domain authentication).
- Create an API key with Mail Send permission.
- Put the key and verified sender email in `server/.env`.
- Restart the server after changing `.env`.
- Check the customer booking response and admin booking table for email status.

If SendGrid is not configured, bookings are still saved, but no email will be sent. The API response explicitly says so.

## 4. Test the full flow
1. Open the customer website and make a test booking using an email address you control.
2. Confirm the email arrives and contains one QR image per ticket.
3. Open `/#admin`, sign in using the credentials from `.env`.
4. Allow camera access and scan the QR from another phone or a printed copy.
5. First scan should show `ENTRY APPROVED`; a second scan should show `TICKET ALREADY USED`.
6. Dashboard counters update after successful check-in.

Use a real HTTPS origin for camera access on phones. Browsers generally require HTTPS for camera access, except localhost.

## 5. Build and deploy
```bash
npm run build
npm start
```
The Express server serves the built React app and API on the same origin. Set `CLIENT_ORIGIN` to your actual public origin. For a public deployment, use HTTPS, persistent disk/volume for `server/data.sqlite`, strong secrets, backups, and a production hosting provider. Do not rely on a laptop development server for event-day operations.

For a quick public preview while both dev processes are running, tunnel port 5173. Vite forwards `/api` to the backend on port 4000, so both website and API are reachable through the same HTTPS URL:
```bash
cloudflared tunnel --url http://localhost:5173
```
For production, build the client and run the Express server on port 4000; then tunnel/deploy port 4000. A production host with persistent storage and HTTPS is recommended for event day.

## API overview
- `GET /api/health` — service status.
- `POST /api/bookings` — create booking and send QR ticket email.
- `POST /api/admin/login` — admin login.
- `GET /api/admin/summary` — counts (admin auth required).
- `GET /api/admin/bookings` — recent bookings (admin auth required).
- `POST /api/admin/verify` — verify and atomically redeem a QR token (admin auth required).

## Important production notes
- This starter includes a single shared admin login for a small event team. Use separate staff accounts/roles and stronger session management if multiple operators need individual audit trails.
- No payment gateway is included. A booking currently creates tickets immediately; connect payment confirmation before issuing tickets if tickets are paid.
- Configure event ticket limits, pricing, refunds/cancellations and privacy/retention policy before public launch.
- QR tickets are signed and expire on 1 February 2027; update the expiry in `server/src.js` if the event date changes.


## 6. Deploy to Render (recommended)
This repository includes `render.yaml` for a Render Blueprint deployment. It creates one Node web service that serves both the built React app and API, plus a persistent 1 GB disk mounted at `/var/data` for SQLite. The persistent disk requires a paid Render service plan; do not deploy the live ticket database on an ephemeral filesystem.

1. Push the complete project folder to a **private GitHub repository**. Do not commit `server/.env`.
2. Sign in to https://render.com and choose **New + → Blueprint**. Connect the GitHub repository and select the branch.
3. Review the `render.yaml` settings and create the service.
4. In the Render service's **Environment** settings, enter `ADMIN_USERNAME`, `ADMIN_PASSWORD`, `SENDGRID_API_KEY`, and `SENDGRID_FROM_EMAIL`. Use a strong unique admin password and a verified SendGrid sender. `TICKET_SECRET` is generated by the Blueprint. Keep all secrets private.
5. Wait for the deployment to finish. Open the `onrender.com` URL shown by Render. Check `/api/health`, make a test booking, confirm the QR email, and test first-scan acceptance and second-scan rejection using a phone over mobile data.
6. Add a custom domain in Render if desired, then update DNS as Render instructs. HTTPS is provided by Render.

**Do not delete or recreate the persistent disk.** It contains customer bookings and check-in records. Back it up before event day. The included app does not process payments; connect and verify a payment provider before accepting paid bookings.
