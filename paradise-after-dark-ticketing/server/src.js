
import 'dotenv/config';
import express from 'express';
import cors from 'cors';
import helmet from 'helmet';
import rateLimit from 'express-rate-limit';
import Database from 'better-sqlite3';
import sgMail from '@sendgrid/mail';
import QRCode from 'qrcode';
import { SignJWT, jwtVerify } from 'jose';
import crypto from 'node:crypto';
import path from 'node:path';
import fs from 'node:fs';
import { fileURLToPath } from 'node:url';

const app = express();
<<<<<<< HEAD

// Render reverse proxy configuration
app.set('trust proxy', 1);

=======
// Render runs the app behind one trusted reverse proxy. Keep this before rateLimit().
app.set('trust proxy', 1);
>>>>>>> dbebf78 (Ticketing QR)
const PORT = Number(process.env.PORT || 4000);
const CLIENT_ORIGIN = process.env.CLIENT_ORIGIN || 'http://localhost:5173';

const EVENT_NAME = process.env.EVENT_NAME || 'PARADISE AFTER DARK 2027';
const EVENT_DATE = process.env.EVENT_DATE || '31 December 2026';
const EVENT_VENUE = process.env.EVENT_VENUE ||
  'Submarine Lawn 1, RK Beach Road, Visakhapatnam';

const secretText = process.env.TICKET_SECRET ||
  'development-only-change-this-secret-please';

const secret = new TextEncoder().encode(secretText);

const configuredMailer = Boolean(
  process.env.SENDGRID_API_KEY &&
  process.env.SENDGRID_FROM_EMAIL &&
  !process.env.SENDGRID_API_KEY.includes('replace-me')
);

if (configuredMailer) {
  sgMail.setApiKey(process.env.SENDGRID_API_KEY);
}

app.use(helmet({
  crossOriginResourcePolicy: { policy: 'cross-origin' }
}));

app.use(cors({
  origin: CLIENT_ORIGIN.split(',').map(x => x.trim()),
  methods: ['GET', 'POST'],
  allowedHeaders: ['Content-Type', 'Authorization']
}));

app.use(express.json({ limit: '100kb' }));

app.use('/api/bookings', rateLimit({
  windowMs: 15 * 60 * 1000,
  limit: 30,
  standardHeaders: 'draft-7',
  legacyHeaders: false
}));

app.use('/api/admin', rateLimit({
  windowMs: 15 * 60 * 1000,
  limit: 100,
  standardHeaders: 'draft-7',
  legacyHeaders: false
}));

const __dirname = path.dirname(fileURLToPath(import.meta.url));

const databasePath = process.env.DATABASE_PATH ||
  path.join(__dirname, 'data.sqlite');

fs.mkdirSync(path.dirname(databasePath), { recursive: true });

const db = new Database(databasePath);

db.pragma('journal_mode = WAL');

db.exec(`
CREATE TABLE IF NOT EXISTS bookings (
  id TEXT PRIMARY KEY,
  customer_name TEXT NOT NULL,
  email TEXT NOT NULL,
  phone TEXT NOT NULL,
  quantity INTEGER NOT NULL,
  created_at TEXT NOT NULL,
  email_status TEXT NOT NULL DEFAULT 'pending'
);

CREATE TABLE IF NOT EXISTS tickets (
  id TEXT PRIMARY KEY,
  booking_id TEXT NOT NULL,
  status TEXT NOT NULL DEFAULT 'valid',
  checked_in_at TEXT,
  checked_in_by TEXT,
  FOREIGN KEY(booking_id) REFERENCES bookings(id)
);
`);

const newId = (prefix) =>
  `${prefix}-${crypto.randomBytes(5).toString('hex').toUpperCase()}`;

const safeEqual = (a, b) => {
  const aa = Buffer.from(String(a));
  const bb = Buffer.from(String(b));

  return aa.length === bb.length &&
    crypto.timingSafeEqual(aa, bb);
};
<<<<<<< HEAD

// Generate secure QR ticket token
async function makeTicketToken(ticketId) {
  const expiry = Math.floor(
    Date.parse('2027-02-01T00:00:00Z') / 1000
  );

  return new SignJWT({
    ticketId,
    purpose: 'venue-entry'
  })
    .setProtectedHeader({ alg: 'HS256' })
    .setIssuedAt()
    .setIssuer('paradise-after-dark')
    .setExpirationTime(expiry)
    .sign(secret);
=======
async function makeBookingToken(bookingId) {
  return new SignJWT({ bookingId, purpose: 'booking-entry' }).setProtectedHeader({ alg: 'HS256' }).setIssuedAt().setIssuer('paradise-after-dark').setExpirationTime(Math.floor(Date.parse('2027-02-01T00:00:00Z') / 1000)).sign(secret);
>>>>>>> dbebf78 (Ticketing QR)
}

function requireAdmin(req, res, next) {
  const token = (req.headers.authorization || '')
    .replace(/^Bearer\s+/i, '');

  if (
    !token ||
    !safeEqual(token, process.env.ADMIN_PASSWORD || '')
  ) {
    return res.status(401).json({
      error: 'Admin authentication required.'
    });
  }

  next();
}

<<<<<<< HEAD
function escapeHtml(value) {
  return String(value).replace(/[&<>"']/g, c => ({
    '&': '&amp;',
    '<': '&lt;',
    '>': '&gt;',
    '"': '&quot;',
    "'": '&#39;'
  })[c]);
}

// Send booking confirmation and individual QR tickets
async function sendTicketEmail(booking, ticketRows) {
  if (!configuredMailer) {
    throw new Error('SendGrid is not configured.');
  }

  const ticketCards = [];
  const attachments = [];

  for (const ticket of ticketRows) {
    const token = await makeTicketToken(ticket.id);
=======
async function sendTicketEmail(booking) {
  if (!configuredMailer) return { sent: false, reason: 'SendGrid is not configured yet.' };

  // Exactly ONE QR is generated for the complete booking, regardless of quantity.
  const token = await makeBookingToken(booking.id);
  const qrPng = await QRCode.toBuffer(token, { width: 420, margin: 2, errorCorrectionLevel: 'H' });
  const contentId = `booking-qr-${booking.id}`;
  const attachments = [{
    content: qrPng.toString('base64'),
    filename: `${booking.id}-entry-qr.png`,
    type: 'image/png',
    disposition: 'inline',
    content_id: contentId
  }];

  const html = `<div style="font-family:Arial,sans-serif;max-width:680px;margin:auto;color:#172033">
    <div style="background:#10172a;padding:30px;border-radius:16px;color:white;text-align:center">
      <p style="letter-spacing:4px;color:#65e6d0">ANJANI ENTERTAINMENTS</p>
      <h1 style="margin:8px 0">${escapeHtml(EVENT_NAME)}</h1>
      <p>Your booking is confirmed</p>
    </div>
    <p>Hi ${escapeHtml(booking.customer_name)},</p>
    <p>Your booking includes <b>${booking.quantity} ${booking.quantity === 1 ? 'ticket' : 'tickets'}</b>. Show this single QR code at the entrance. It admits the complete group in this booking together.</p>
    <p><b>Event:</b> ${escapeHtml(EVENT_NAME)}<br/>
    <b>Date:</b> ${escapeHtml(EVENT_DATE)}<br/>
    <b>Venue:</b> ${escapeHtml(EVENT_VENUE)}<br/>
    <b>Booking ID:</b> ${escapeHtml(booking.id)}<br/>
    <b>Total tickets:</b> ${booking.quantity}</p>
    <div style="text-align:center;margin:26px auto;padding:18px;border:1px solid #d7dce5;border-radius:14px;max-width:330px">
      <h2 style="margin:0 0 12px">${booking.quantity} ${booking.quantity === 1 ? 'TICKET' : 'TICKETS'}</h2>
      <img alt="Single booking entry QR code" width="280" height="280" src="cid:${contentId}" style="display:block;margin:auto;max-width:100%"/>
      <p style="font-size:12px;color:#555;margin-bottom:0">One QR for the complete booking · One-time entry</p>
    </div>
    <p style="color:#687386;font-size:12px">Keep this email ready at the entrance. This QR can be used only once. All guests in this booking should enter together.</p>
  </div>`;

  await sgMail.send({ to: booking.email, from: process.env.SENDGRID_FROM_EMAIL, subject: `Your ${EVENT_NAME} entry QR – ${booking.id}`, html, attachments });
  return { sent: true };
}
function escapeHtml(value) { return String(value).replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c])); }
>>>>>>> dbebf78 (Ticketing QR)

    const qrPng = await QRCode.toBuffer(token, {
      width: 320,
      margin: 2,
      errorCorrectionLevel: 'H'
    });

    const contentId = `qr-${ticket.id}`;

    attachments.push({
      content: qrPng.toString('base64'),
      filename: `${ticket.id}.png`,
      type: 'image/png',
      disposition: 'inline',
      content_id: contentId
    });

    ticketCards.push(`
      <div style="
        display:inline-block;
        margin:12px;
        padding:16px;
        border:1px solid #d7dce5;
        border-radius:14px;
        text-align:center;
      ">
        <h3>${escapeHtml(ticket.id)}</h3>
        <img
          alt="Entry QR code"
          width="220"
          height="220"
          src="cid:${contentId}"
        />
        <p>One-time entry ticket</p>
      </div>
    `);
  }

  const html = `
    <div style="
      font-family:Arial,sans-serif;
      max-width:680px;
      margin:auto;
      color:#172033;
    ">
      <div style="
        background:#10172a;
        padding:30px;
        border-radius:16px;
        color:white;
        text-align:center;
      ">
        <p style="letter-spacing:4px;color:#65e6d0">
          ANJANI ENTERTAINMENTS
        </p>

        <h1>${escapeHtml(EVENT_NAME)}</h1>
        <p>Your booking is confirmed!</p>
      </div>

      <p>Hi ${escapeHtml(booking.customer_name)},</p>

      <p>
        Thank you for booking.
        Show each QR ticket to the event team at the entrance.
        Every QR code allows one entry only.
      </p>

      <p>
        <b>Event:</b> ${escapeHtml(EVENT_NAME)}<br/>
        <b>Date:</b> ${escapeHtml(EVENT_DATE)}<br/>
        <b>Venue:</b> ${escapeHtml(EVENT_VENUE)}<br/>
        <b>Booking ID:</b> ${escapeHtml(booking.id)}<br/>
        <b>Tickets:</b> ${booking.quantity}
      </p>

      <div>${ticketCards.join('')}</div>

      <p style="color:#687386;font-size:12px">
        Keep this email ready at the entrance.
        Do not share your QR codes.
      </p>
    </div>
  `;

  const message = {
    to: booking.email,
    from: process.env.SENDGRID_FROM_EMAIL,
    subject: `Your ${EVENT_NAME} tickets - ${booking.id}`,
    html,
    attachments
  };

  try {
    await sgMail.send(message);
    console.log(`Ticket email accepted for booking ${booking.id}`);
    return { sent: true };
  } catch (error) {
    console.error(
      'SendGrid API error:',
      JSON.stringify(error?.response?.body || error.message)
    );
    throw error;
  }
}

// Health check
app.get('/api/health', (_req, res) => {
  res.json({
    ok: true,
    event: EVENT_NAME,
    emailConfigured: configuredMailer
  });
});

// Customer booking
app.post('/api/bookings', async (req, res) => {
  try {
    const { name, email, phone, quantity } = req.body || {};

    const qty = Number(quantity);

    if (
      !name ||
      String(name).trim().length < 2 ||
      String(name).length > 100
    ) {
      return res.status(400).json({
        error: 'Enter a valid full name.'
      });
    }

    if (
      !/^\S+@\S+\.\S+$/.test(String(email || '')) ||
      String(email).length > 254
    ) {
      return res.status(400).json({
        error: 'Enter a valid email address.'
      });
    }

    if (!/^[+\d][\d\s-]{7,17}$/.test(String(phone || ''))) {
      return res.status(400).json({
        error: 'Enter a valid phone number.'
      });
    }

    if (!Number.isInteger(qty) || qty < 1 || qty > 10) {
      return res.status(400).json({
        error: 'Ticket quantity must be between 1 and 10.'
      });
    }

    const booking = {
      id: newId('PAD'),
      customer_name: String(name).trim(),
      email: String(email).trim().toLowerCase(),
      phone: String(phone).trim(),
      quantity: qty,
      created_at: new Date().toISOString()
    };

    const ticketRows = Array.from(
      { length: qty },
      () => ({
        id: newId('TKT'),
        booking_id: booking.id
      })
    );

    const insertBooking = db.prepare(`
      INSERT INTO bookings
      (id, customer_name, email, phone, quantity, created_at)
      VALUES
      (@id, @customer_name, @email, @phone, @quantity, @created_at)
    `);

    const insertTicket = db.prepare(`
      INSERT INTO tickets (id, booking_id)
      VALUES (@id, @booking_id)
    `);

    const transaction = db.transaction(() => {
      insertBooking.run(booking);

      for (const ticket of ticketRows) {
        insertTicket.run(ticket);
      }
    });

    transaction();
<<<<<<< HEAD

    let emailSent = false;

    try {
      await sendTicketEmail(booking, ticketRows);
      emailSent = true;

      db.prepare(
        'UPDATE bookings SET email_status=? WHERE id=?'
      ).run('sent', booking.id);

    } catch (error) {
      console.error(
        `Email failed for ${booking.id}:`,
        error?.response?.body || error.message
      );

      db.prepare(
        'UPDATE bookings SET email_status=? WHERE id=?'
      ).run('failed', booking.id);
    }

    res.status(201).json({
      bookingId: booking.id,
      quantity: qty,
      tickets: ticketRows.map(t => t.id),
      emailSent,
      emailMessage: emailSent
        ? 'Ticket email sent.'
        : 'Booking saved, but email delivery failed. Contact the organiser with your booking ID.'
    });

  } catch (error) {
    console.error('Booking error:', error);

    res.status(500).json({
      error: 'Could not complete booking. Please try again.'
    });
  }
=======
    let emailResult;
    try { emailResult = await sendTicketEmail(booking); db.prepare('UPDATE bookings SET email_status=? WHERE id=?').run(emailResult.sent ? 'sent' : 'not_configured', booking.id); }
    catch (e) { console.error('Ticket email error:', e?.response?.body || e.message); emailResult = { sent: false, reason: 'Booking saved, but email delivery failed. Contact the organiser with your booking ID.' }; db.prepare('UPDATE bookings SET email_status=? WHERE id=?').run('failed', booking.id); }
    res.status(201).json({ bookingId: booking.id, quantity: qty, emailSent: emailResult.sent, emailMessage: emailResult.sent ? 'Your single booking QR has been emailed.' : emailResult.reason });
  } catch (e) { console.error(e); res.status(500).json({ error: 'Could not complete booking. Please try again.' }); }
>>>>>>> dbebf78 (Ticketing QR)
});

// Admin login
app.post('/api/admin/login', (req, res) => {
  const { username, password } = req.body || {};

  if (
    !process.env.ADMIN_USERNAME ||
    !process.env.ADMIN_PASSWORD ||
    !safeEqual(username || '', process.env.ADMIN_USERNAME) ||
    !safeEqual(password || '', process.env.ADMIN_PASSWORD)
  ) {
    return res.status(401).json({
      error: 'Incorrect admin username or password.'
    });
  }

  res.json({
    token: process.env.ADMIN_PASSWORD
  });
});

// Admin summary
app.get('/api/admin/summary', requireAdmin, (_req, res) => {
  const total = db.prepare(
    'SELECT COUNT(*) AS n FROM tickets'
  ).get().n;

  const checked = db.prepare(
    "SELECT COUNT(*) AS n FROM tickets WHERE status='used'"
  ).get().n;

  const bookings = db.prepare(
    'SELECT COUNT(*) AS n FROM bookings'
  ).get().n;

  res.json({
    totalTickets: total,
    checkedIn: checked,
    remaining: total - checked,
    bookings
  });
});

// Admin bookings
app.get('/api/admin/bookings', requireAdmin, (_req, res) => {
  const rows = db.prepare(`
    SELECT
      b.id,
      b.customer_name,
      b.email,
      b.phone,
      b.quantity,
      b.created_at,
      b.email_status,
      SUM(
        CASE WHEN t.status='used' THEN 1 ELSE 0 END
      ) AS checked_in
    FROM bookings b
    JOIN tickets t ON t.booking_id=b.id
    GROUP BY b.id
    ORDER BY b.created_at DESC
    LIMIT 200
  `).all();

  res.json(rows);
});

// QR ticket verification
app.post('/api/admin/verify', requireAdmin, async (req, res) => {
  try {
    const { qr } = req.body || {};
<<<<<<< HEAD

    if (
      !qr ||
      typeof qr !== 'string' ||
      qr.length > 5000
    ) {
      return res.status(400).json({
        error: 'QR data is missing or invalid.'
      });
    }

    let payload;

    try {
      ({ payload } = await jwtVerify(qr, secret, {
        issuer: 'paradise-after-dark'
      }));
    } catch {
      return res.status(400).json({
        valid: false,
        result: 'INVALID',
        message: 'This QR code is not valid for this event.'
      });
    }

    if (
      payload.purpose !== 'venue-entry' ||
      !payload.ticketId
    ) {
      return res.status(400).json({
        valid: false,
        result: 'INVALID',
        message: 'This QR code is not a valid entry ticket.'
      });
    }

    const ticket = db.prepare(`
      SELECT
        t.id,
        t.status,
        t.checked_in_at,
        b.customer_name,
        b.email,
        b.id AS booking_id
      FROM tickets t
      JOIN bookings b ON b.id=t.booking_id
      WHERE t.id=?
    `).get(payload.ticketId);

    if (!ticket) {
      return res.status(404).json({
        valid: false,
        result: 'INVALID',
        message: 'Ticket not found.'
      });
    }

    if (ticket.status === 'used') {
      return res.status(409).json({
        valid: false,
        result: 'ALREADY_USED',
        message: 'This ticket has already been scanned.',
        ticket: {
          ticketId: ticket.id,
          customerName: ticket.customer_name,
          checkedInAt: ticket.checked_in_at
        }
      });
    }

    const update = db.prepare(`
      UPDATE tickets
      SET status='used',
          checked_in_at=?,
          checked_in_by=?
      WHERE id=? AND status='valid'
    `);

    const result = update.run(
      new Date().toISOString(),
      String(req.headers['x-admin-name'] || 'Venue team').slice(0, 80),
      ticket.id
    );

    if (result.changes !== 1) {
      return res.status(409).json({
        valid: false,
        result: 'ALREADY_USED',
        message: 'This ticket has already been scanned.'
      });
    }

    res.json({
      valid: true,
      result: 'ACCEPTED',
      message: 'Valid ticket. Entry approved.',
      ticket: {
        ticketId: ticket.id,
        customerName: ticket.customer_name,
        bookingId: ticket.booking_id
      }
    });

  } catch (error) {
    console.error('Ticket verification error:', error);

    res.status(500).json({
      error: 'Could not verify ticket.'
    });
=======
    if (!qr || typeof qr !== 'string' || qr.length > 5000) {
      return res.status(400).json({ valid: false, result: 'INVALID', message: 'QR data is missing or invalid.' });
    }

    let payload;
    try {
      ({ payload } = await jwtVerify(qr, secret, { issuer: 'paradise-after-dark' }));
    } catch {
      return res.status(400).json({ valid: false, result: 'INVALID', message: 'This QR code is not valid for this event.' });
    }

    // New format: one QR represents the entire booking and all its tickets.
    if (payload.purpose === 'booking-entry' && payload.bookingId) {
      const booking = db.prepare(`SELECT id, customer_name, email, quantity FROM bookings WHERE id=?`).get(payload.bookingId);
      if (!booking) return res.status(404).json({ valid: false, result: 'INVALID', message: 'Booking not found.' });

      const counts = db.prepare(`SELECT
        COUNT(*) AS total,
        SUM(CASE WHEN status='used' THEN 1 ELSE 0 END) AS checkedIn
        FROM tickets WHERE booking_id=?`).get(booking.id);
      const checkedIn = Number(counts.checkedIn || 0);
      const total = Number(counts.total || 0);
      const ticketInfo = {
        bookingId: booking.id,
        customerName: booking.customer_name,
        quantity: booking.quantity,
        checkedInCount: checkedIn,
        totalTickets: total
      };

      if (total !== Number(booking.quantity)) {
        return res.status(409).json({ valid: false, result: 'INVALID', message: 'Booking ticket records do not match. Please contact the event organiser.', ticket: ticketInfo });
      }
      if (checkedIn > 0) {
        return res.status(409).json({ valid: false, result: 'ALREADY_USED', message: checkedIn === total ? 'This booking QR has already been scanned. Entry was already recorded for this group.' : `This booking has already had ${checkedIn} of ${total} tickets checked in. Do not admit the group again using this QR.`, ticket: ticketInfo });
      }

      const checkInBooking = db.transaction(() => {
        const now = new Date().toISOString();
        const staff = String(req.headers['x-admin-name'] || 'Venue team').slice(0, 80);
        const result = db.prepare("UPDATE tickets SET status='used', checked_in_at=?, checked_in_by=? WHERE booking_id=? AND status='valid'").run(now, staff, booking.id);
        return { changes: result.changes, checkedInAt: now };
      });
      const result = checkInBooking();
      if (result.changes !== total) {
        const latest = db.prepare("SELECT COUNT(*) AS n FROM tickets WHERE booking_id=? AND status='used'").get(booking.id).n;
        return res.status(409).json({ valid: false, result: 'ALREADY_USED', message: 'This booking has already been checked in or is being checked in by another staff member.', ticket: { ...ticketInfo, checkedInCount: latest } });
      }

      return res.json({ valid: true, result: 'ACCEPTED', message: `Entry approved for all ${booking.quantity} tickets in this booking.`, ticket: { ...ticketInfo, checkedInCount: total, checkedInAt: result.checkedInAt } });
    }

    // Backward compatibility: previously issued individual-ticket QR codes still work.
    if (payload.purpose === 'venue-entry' && payload.ticketId) {
      const ticket = db.prepare(`SELECT t.id,t.status,t.checked_in_at,b.customer_name,b.email,b.id AS booking_id,b.quantity
        FROM tickets t JOIN bookings b ON b.id=t.booking_id WHERE t.id=?`).get(payload.ticketId);
      if (!ticket) return res.status(404).json({ valid: false, result: 'INVALID', message: 'Ticket not found.' });
      const ticketInfo = { ticketId: ticket.id, customerName: ticket.customer_name, bookingId: ticket.booking_id, quantity: ticket.quantity, checkedInCount: ticket.status === 'used' ? 1 : 0 };
      if (ticket.status === 'used') return res.status(409).json({ valid: false, result: 'ALREADY_USED', message: 'This individual ticket has already been scanned.', ticket: { ...ticketInfo, checkedInAt: ticket.checked_in_at } });
      const update = db.prepare("UPDATE tickets SET status='used', checked_in_at=?, checked_in_by=? WHERE id=? AND status='valid'");
      const result = update.run(new Date().toISOString(), String(req.headers['x-admin-name'] || 'Venue team').slice(0,80), ticket.id);
      if (result.changes !== 1) return res.status(409).json({ valid: false, result: 'ALREADY_USED', message: 'This individual ticket has already been scanned.', ticket: ticketInfo });
      return res.json({ valid: true, result: 'ACCEPTED', message: 'Valid individual ticket. Entry approved.', ticket: ticketInfo });
    }

    return res.status(400).json({ valid: false, result: 'INVALID', message: 'This QR code is not a valid booking entry QR.' });
  } catch (e) {
    console.error(e);
    res.status(500).json({ valid: false, result: 'ERROR', message: 'Could not verify ticket.' });
>>>>>>> dbebf78 (Ticketing QR)
  }
});

// Serve React frontend
const clientDist = path.resolve(__dirname, '../client/dist');

app.use(express.static(clientDist));

app.get('*', (req, res, next) => {
  if (req.path.startsWith('/api/')) {
    return next();
  }

  res.sendFile(
    path.join(clientDist, 'index.html'),
    error => {
      if (error) {
        res.status(404).send(
          'Frontend not built. Run npm run build from project root.'
        );
      }
    }
  );
});

app.listen(PORT, '0.0.0.0', () => {
  console.log(
    `PARADISE AFTER DARK API running on port ${PORT}`
  );
});
