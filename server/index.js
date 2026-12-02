/**
 * BugTrack API — Cloudflare Worker edition.
 *
 * Mirrors the Flask REST API (backend/app) 1:1 so the same React frontend runs
 * on Freebuff Sites, which hosts Workers only (no Python runtime).
 * Storage: D1 (SQL) + R2 (screenshot evidence).
 */

const JWT_TTL_SECONDS = 24 * 60 * 60;
const PBKDF2_ITERATIONS = 10000;
const MAX_UPLOAD_BYTES = 16 * 1024 * 1024;
const ALLOWED_EXTENSIONS = ['png', 'jpg', 'jpeg', 'gif', 'webp'];

const SCHEMA = [
  `CREATE TABLE IF NOT EXISTS users (
    user_id INTEGER PRIMARY KEY AUTOINCREMENT,
    name TEXT NOT NULL,
    email TEXT NOT NULL UNIQUE,
    password_hash TEXT NOT NULL,
    role TEXT NOT NULL DEFAULT 'reporter',
    created_at TEXT NOT NULL
  )`,
  `CREATE TABLE IF NOT EXISTS bugs (
    bug_id INTEGER PRIMARY KEY AUTOINCREMENT,
    title TEXT NOT NULL,
    description TEXT NOT NULL,
    category TEXT NOT NULL,
    severity TEXT NOT NULL,
    status TEXT NOT NULL DEFAULT 'OPEN',
    reporter_id INTEGER NOT NULL,
    assigned_developer_id INTEGER,
    screenshot_path TEXT,
    created_at TEXT NOT NULL,
    updated_at TEXT NOT NULL
  )`,
  `CREATE TABLE IF NOT EXISTS bug_assignments (
    assignment_id INTEGER PRIMARY KEY AUTOINCREMENT,
    bug_id INTEGER NOT NULL,
    developer_id INTEGER NOT NULL,
    assigned_by INTEGER NOT NULL,
    assigned_at TEXT NOT NULL
  )`,
  `CREATE TABLE IF NOT EXISTS comments (
    comment_id INTEGER PRIMARY KEY AUTOINCREMENT,
    bug_id INTEGER NOT NULL,
    user_id INTEGER NOT NULL,
    comment_text TEXT NOT NULL,
    created_at TEXT NOT NULL
  )`,
  `CREATE TABLE IF NOT EXISTS activity_logs (
    log_id INTEGER PRIMARY KEY AUTOINCREMENT,
    bug_id INTEGER NOT NULL,
    user_id INTEGER NOT NULL,
    action TEXT NOT NULL,
    old_value TEXT,
    new_value TEXT,
    created_at TEXT NOT NULL
  )`,
  `CREATE TABLE IF NOT EXISTS app_meta (
    key TEXT PRIMARY KEY,
    value TEXT NOT NULL
  )`,
  `CREATE INDEX IF NOT EXISTS idx_bugs_reporter ON bugs (reporter_id)`,
  `CREATE INDEX IF NOT EXISTS idx_bugs_developer ON bugs (assigned_developer_id)`,
  `CREATE INDEX IF NOT EXISTS idx_comments_bug ON comments (bug_id)`,
  `CREATE INDEX IF NOT EXISTS idx_logs_bug ON activity_logs (bug_id)`,
];

const BUG_SELECT = `
  SELECT b.*, r.name AS reporter_name, r.email AS reporter_email,
         d.name AS assigned_developer_name
  FROM bugs b
  LEFT JOIN users r ON r.user_id = b.reporter_id
  LEFT JOIN users d ON d.user_id = b.assigned_developer_id
`;

let readyPromise = null;
let cachedSecret = null;

/* ------------------------------------------------------------------ helpers */

const json = (data, status = 200) =>
  new Response(JSON.stringify(data), {
    status,
    headers: {
      'Content-Type': 'application/json; charset=utf-8',
      'Cache-Control': 'no-store',
    },
  });

const nowIso = () => new Date().toISOString();

function bytesToB64(bytes) {
  let binary = '';
  for (const byte of bytes) binary += String.fromCharCode(byte);
  return btoa(binary);
}

function b64ToBytes(text) {
  const binary = atob(text);
  const bytes = new Uint8Array(binary.length);
  for (let i = 0; i < binary.length; i += 1) bytes[i] = binary.charCodeAt(i);
  return bytes;
}

function b64UrlFromObject(value) {
  return bytesToB64(new TextEncoder().encode(JSON.stringify(value)))
    .replace(/\+/g, '-')
    .replace(/\//g, '_')
    .replace(/=+$/g, '');
}

function objectFromB64Url(value) {
  const padded = value.replace(/-/g, '+').replace(/_/g, '/');
  const raw = atob(padded + '='.repeat((4 - (padded.length % 4)) % 4));
  const bytes = new Uint8Array(raw.length);
  for (let i = 0; i < raw.length; i += 1) bytes[i] = raw.charCodeAt(i);
  return JSON.parse(new TextDecoder().decode(bytes));
}

function safeEqual(a, b) {
  if (typeof a !== 'string' || typeof b !== 'string' || a.length !== b.length) return false;
  let diff = 0;
  for (let i = 0; i < a.length; i += 1) diff |= a.charCodeAt(i) ^ b.charCodeAt(i);
  return diff === 0;
}

/* --------------------------------------------------------------- passwords */

async function hashPassword(password) {
  const salt = crypto.getRandomValues(new Uint8Array(16));
  const key = await crypto.subtle.importKey('raw', new TextEncoder().encode(password), 'PBKDF2', false, ['deriveBits']);
  const bits = await crypto.subtle.deriveBits({ name: 'PBKDF2', salt, iterations: PBKDF2_ITERATIONS, hash: 'SHA-256' }, key, 256);
  return `pbkdf2$${PBKDF2_ITERATIONS}$${bytesToB64(salt)}$${bytesToB64(new Uint8Array(bits))}`;
}

async function verifyPassword(password, stored) {
  try {
    const [scheme, iterations, salt, digest] = String(stored).split('$');
    if (scheme !== 'pbkdf2') return false;
    const key = await crypto.subtle.importKey('raw', new TextEncoder().encode(password), 'PBKDF2', false, ['deriveBits']);
    const bits = await crypto.subtle.deriveBits(
      { name: 'PBKDF2', salt: b64ToBytes(salt), iterations: Number(iterations), hash: 'SHA-256' },
      key,
      256,
    );
    return safeEqual(bytesToB64(new Uint8Array(bits)), digest);
  } catch {
    return false;
  }
}

/* --------------------------------------------------------------------- jwt */

async function getSecret(env) {
  if (env.JWT_SECRET) return env.JWT_SECRET;
  if (cachedSecret) return cachedSecret;
  const existing = await env.DB.prepare('SELECT value FROM app_meta WHERE key = ?').bind('jwt_secret').first();
  if (existing) {
    cachedSecret = existing.value;
    return cachedSecret;
  }
  const generated = bytesToB64(crypto.getRandomValues(new Uint8Array(32)));
  await env.DB.prepare('INSERT OR IGNORE INTO app_meta (key, value) VALUES (?, ?)').bind('jwt_secret', generated).run();
  const stored = await env.DB.prepare('SELECT value FROM app_meta WHERE key = ?').bind('jwt_secret').first();
  cachedSecret = stored.value;
  return cachedSecret;
}

async function sign(secret, data) {
  const key = await crypto.subtle.importKey(
    'raw',
    new TextEncoder().encode(secret),
    { name: 'HMAC', hash: 'SHA-256' },
    false,
    ['sign'],
  );
  const signature = await crypto.subtle.sign('HMAC', key, new TextEncoder().encode(data));
  return bytesToB64(new Uint8Array(signature)).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/g, '');
}

async function generateToken(env, user) {
  const header = b64UrlFromObject({ alg: 'HS256', typ: 'JWT' });
  const payload = b64UrlFromObject({
    user_id: user.user_id,
    email: user.email,
    role: user.role,
    name: user.name,
    exp: Math.floor(Date.now() / 1000) + JWT_TTL_SECONDS,
  });
  return `${header}.${payload}.${await sign(await getSecret(env), `${header}.${payload}`)}`;
}

async function decodeToken(env, token) {
  const parts = String(token).split('.');
  if (parts.length !== 3) return null;
  const expected = await sign(await getSecret(env), `${parts[0]}.${parts[1]}`);
  if (!safeEqual(expected, parts[2])) return null;
  let payload;
  try {
    payload = objectFromB64Url(parts[1]);
  } catch {
    return null;
  }
  if (!payload?.exp || payload.exp < Math.floor(Date.now() / 1000)) return null;
  return payload;
}

/* ------------------------------------------------------------------ shaping */

const mapUser = (row) => ({
  user_id: row.user_id,
  name: row.name,
  email: row.email,
  role: row.role,
  created_at: row.created_at ?? null,
});

const mapBug = (row) => ({
  bug_id: row.bug_id,
  title: row.title,
  description: row.description,
  category: row.category,
  severity: row.severity,
  status: row.status,
  reporter_id: row.reporter_id,
  reporter_name: row.reporter_name ?? null,
  reporter_email: row.reporter_email ?? null,
  assigned_developer_id: row.assigned_developer_id ?? null,
  assigned_developer_name: row.assigned_developer_name ?? null,
  screenshot_path: row.screenshot_path ?? null,
  created_at: row.created_at ?? null,
  updated_at: row.updated_at ?? null,
});

const mapComment = (row) => ({
  comment_id: row.comment_id,
  bug_id: row.bug_id,
  user_id: row.user_id,
  user_name: row.user_name ?? null,
  user_role: row.user_role ?? null,
  comment_text: row.comment_text,
  created_at: row.created_at ?? null,
});

const mapLog = (row) => ({
  log_id: row.log_id,
  bug_id: row.bug_id,
  user_id: row.user_id,
  user_name: row.user_name ?? null,
  action: row.action,
  old_value: row.old_value ?? null,
  new_value: row.new_value ?? null,
  created_at: row.created_at ?? null,
});

const mapAssignment = (row) => ({
  assignment_id: row.assignment_id,
  bug_id: row.bug_id,
  developer_id: row.developer_id,
  developer_name: row.developer_name ?? null,
  assigned_by: row.assigned_by,
  assigned_by_name: row.assigned_by_name ?? null,
  assigned_at: row.assigned_at ?? null,
});

/* ---------------------------------------------------------------- bootstrap */

async function initDb(env) {
  await env.DB.batch(SCHEMA.map((statement) => env.DB.prepare(statement)));
  await seedDemoData(env);
}

async function seedDemoData(env) {
  const marker = await env.DB.prepare('SELECT value FROM app_meta WHERE key = ?').bind('seeded').first();
  if (marker) return;

  const claimed = await env.DB.prepare('INSERT OR IGNORE INTO app_meta (key, value) VALUES (?, ?)')
    .bind('seeded', nowIso())
    .run();
  if (!claimed.meta?.changes) return;

  const staff = [
    { name: 'Sergio Marquina (Admin)', email: 'admin@bugtrack.com', password: 'Admin@123', role: 'admin' },
    { name: 'Andrés de Fonollosa (Dev)', email: 'dev@bugtrack.com', password: 'Dev@123', role: 'developer' },
    { name: 'Silene Oliveira (Reporter)', email: 'reporter@bugtrack.com', password: 'Reporter@123', role: 'reporter' },
  ];

  const ids = {};
  for (const person of staff) {
    const result = await env.DB.prepare(
      'INSERT INTO users (name, email, password_hash, role, created_at) VALUES (?, ?, ?, ?, ?)',
    )
      .bind(person.name, person.email, await hashPassword(person.password), person.role, nowIso())
      .run();
    ids[person.role] = result.meta.last_row_id;
  }

  const createdAt = nowIso();
  const bugs = [
    {
      title: 'Token Expiration Boundary Failure in Vault Session',
      description:
        'When user remains inactive on the transactions dashboard for exactly 24 hours, the JWT refresh routine throws an unhandled 500 error instead of a graceful 401 redirect.',
      category: 'Security',
      severity: 'High',
      status: 'OPEN',
      developerId: null,
    },
    {
      title: 'Gold Border Misalignment on High-DPI Displays',
      description:
        'The antique gold (#B69A62) outline flickers on 4K monitors when hovering over the card headers.',
      category: 'UI/UX',
      severity: 'Low',
      status: 'IN PROGRESS',
      developerId: 'developer',
    },
  ];

  for (const bug of bugs) {
    const developerId = bug.developerId ? ids[bug.developerId] : null;
    const inserted = await env.DB.prepare(
      `INSERT INTO bugs (title, description, category, severity, status, reporter_id, assigned_developer_id, created_at, updated_at)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`,
    )
      .bind(bug.title, bug.description, bug.category, bug.severity, bug.status, ids.reporter, developerId, createdAt, createdAt)
      .run();

    const bugId = inserted.meta.last_row_id;
    await env.DB.prepare(
      'INSERT INTO activity_logs (bug_id, user_id, action, old_value, new_value, created_at) VALUES (?, ?, ?, ?, ?, ?)',
    )
      .bind(bugId, ids.reporter, 'Created Bug', null, `Status: ${bug.status}, Severity: ${bug.severity}`, createdAt)
      .run();

    if (developerId) {
      await env.DB.prepare(
        'INSERT INTO bug_assignments (bug_id, developer_id, assigned_by, assigned_at) VALUES (?, ?, ?, ?)',
      )
        .bind(bugId, developerId, ids.admin, createdAt)
        .run();
    }
  }
}

function ensureReady(env) {
  if (!readyPromise) {
    readyPromise = initDb(env).catch((error) => {
      readyPromise = null;
      throw error;
    });
  }
  return readyPromise;
}

/* ------------------------------------------------------------------- authz */

async function currentUser(request, env) {
  const header = request.headers.get('Authorization') || '';
  if (!header) return { response: json({ error: 'Authorization token is missing' }, 401) };
  const parts = header.split(/\s+/);
  if (parts.length !== 2 || parts[0].toLowerCase() !== 'bearer') {
    return { response: json({ error: "Invalid Authorization header format. Expected 'Bearer <token>'" }, 401) };
  }
  const payload = await decodeToken(env, parts[1]);
  if (!payload) return { response: json({ error: 'Invalid or expired token' }, 401) };
  const user = await env.DB.prepare('SELECT * FROM users WHERE user_id = ?').bind(payload.user_id).first();
  if (!user) return { response: json({ error: 'User does not exist' }, 401) };
  return { user };
}

const denied = (user, ...roles) =>
  roles.includes(user.role)
    ? null
    : json({ error: `Permission denied. Required role in [${roles.join(', ')}], but you have role '${user.role}'` }, 403);

/* ------------------------------------------------------------------- routes */

async function handleApi(request, env, url) {
  const { pathname: path } = url;
  const method = request.method;

  if (method === 'OPTIONS') return new Response(null, { status: 204 });
  await ensureReady(env);

  if (path === '/api/health') return json({ status: 'healthy', service: 'BugTrack API' });

  /* ---------------------------------------------------------------- auth */

  if (path === '/api/auth/register' && method === 'POST') {
    const data = await request.json().catch(() => ({}));
    const name = String(data.name || '').trim();
    const email = String(data.email || '').trim().toLowerCase();
    const password = String(data.password || '');
    const role = String(data.role || 'reporter').trim().toLowerCase();

    if (!name || !email || !password) return json({ error: 'Name, email, and password are required' }, 400);
    if (!['reporter', 'developer', 'admin'].includes(role)) {
      return json({ error: 'Role must be reporter, developer, or admin' }, 400);
    }
    const existing = await env.DB.prepare('SELECT user_id FROM users WHERE email = ?').bind(email).first();
    if (existing) return json({ error: 'User with this email already exists' }, 409);

    const created = await env.DB.prepare(
      'INSERT INTO users (name, email, password_hash, role, created_at) VALUES (?, ?, ?, ?, ?)',
    )
      .bind(name, email, await hashPassword(password), role, nowIso())
      .run();
    const user = await env.DB.prepare('SELECT * FROM users WHERE user_id = ?').bind(created.meta.last_row_id).first();

    return json({ message: 'User registered successfully', token: await generateToken(env, user), user: mapUser(user) }, 201);
  }

  if (path === '/api/auth/login' && method === 'POST') {
    const data = await request.json().catch(() => ({}));
    const email = String(data.email || '').trim().toLowerCase();
    const password = String(data.password || '');
    if (!email || !password) return json({ error: 'Email and password are required' }, 400);

    const user = await env.DB.prepare('SELECT * FROM users WHERE email = ?').bind(email).first();
    if (!user || !(await verifyPassword(password, user.password_hash))) {
      return json({ error: 'Invalid email or password' }, 401);
    }
    return json({ message: 'Login successful', token: await generateToken(env, user), user: mapUser(user) });
  }

  /* --------------------------------------------------------------- users */

  if (path === '/api/users/profile' && method === 'GET') {
    const auth = await currentUser(request, env);
    if (auth.response) return auth.response;
    return json({ user: mapUser(auth.user) });
  }

  if (path === '/api/users' && method === 'GET') {
    const auth = await currentUser(request, env);
    if (auth.response) return auth.response;
    const { results } = await env.DB.prepare('SELECT * FROM users ORDER BY created_at DESC').all();
    return json({ users: results.map(mapUser) });
  }

  const userMatch = path.match(/^\/api\/users\/(\d+)$/);
  if (userMatch && method === 'PUT') {
    const auth = await currentUser(request, env);
    if (auth.response) return auth.response;
    const forbidden = denied(auth.user, 'admin');
    if (forbidden) return forbidden;

    const target = await env.DB.prepare('SELECT * FROM users WHERE user_id = ?').bind(Number(userMatch[1])).first();
    if (!target) return json({ error: 'User not found' }, 404);

    const data = await request.json().catch(() => ({}));
    const newRole = String(data.role || '').trim().toLowerCase();
    if (!['reporter', 'developer', 'admin'].includes(newRole)) {
      return json({ error: 'Invalid role. Must be reporter, developer, or admin' }, 400);
    }
    await env.DB.prepare('UPDATE users SET role = ? WHERE user_id = ?').bind(newRole, target.user_id).run();
    return json({ message: `User ${target.name} role updated to ${newRole}`, user: mapUser({ ...target, role: newRole }) });
  }

  /* ---------------------------------------------------------------- bugs */

  if (path === '/api/bugs' && method === 'POST') {
    const auth = await currentUser(request, env);
    if (auth.response) return auth.response;
    const forbidden = denied(auth.user, 'reporter', 'admin');
    if (forbidden) return forbidden;

    const contentType = request.headers.get('Content-Type') || '';
    let title = '';
    let description = '';
    let category = '';
    let severity = 'Medium';
    let screenshotPath = null;

    if (contentType.includes('application/json')) {
      const data = await request.json().catch(() => ({}));
      title = String(data.title || '').trim();
      description = String(data.description || '').trim();
      category = String(data.category || '').trim();
      severity = String(data.severity || 'Medium').trim();
    } else {
      const form = await request.formData();
      title = String(form.get('title') || '').trim();
      description = String(form.get('description') || '').trim();
      category = String(form.get('category') || '').trim();
      severity = String(form.get('severity') || 'Medium').trim();

      const upload = form.get('screenshot');
      if (upload && typeof upload === 'object' && upload.size > 0 && upload.name) {
        const extension = upload.name.includes('.') ? upload.name.split('.').pop().toLowerCase() : '';
        if (!ALLOWED_EXTENSIONS.includes(extension)) {
          return json({ error: 'Screenshot must be a PNG, JPG, JPEG, GIF or WEBP image' }, 400);
        }
        if (upload.size > MAX_UPLOAD_BYTES) return json({ error: 'Screenshot exceeds the 16 MB limit' }, 413);
        if (!env.FILES) return json({ error: 'Screenshot storage is not configured' }, 500);

        const key = `${crypto.randomUUID()}.${extension}`;
        await env.FILES.put(key, upload, {
          httpMetadata: { contentType: upload.type || `image/${extension}` },
        });
        screenshotPath = `/api/bugs/uploads/${key}`;
      }
    }

    if (!title || !description || !category || !severity) {
      return json({ error: 'Title, description, category, and severity are required' }, 400);
    }
    if (!['Low', 'Medium', 'High', 'Critical'].includes(severity)) {
      return json({ error: 'Severity must be Low, Medium, High, or Critical' }, 400);
    }

    const stamp = nowIso();
    const created = await env.DB.prepare(
      `INSERT INTO bugs (title, description, category, severity, status, reporter_id, screenshot_path, created_at, updated_at)
       VALUES (?, ?, ?, ?, 'OPEN', ?, ?, ?, ?)`,
    )
      .bind(title, description, category, severity, auth.user.user_id, screenshotPath, stamp, stamp)
      .run();

    await env.DB.prepare(
      'INSERT INTO activity_logs (bug_id, user_id, action, old_value, new_value, created_at) VALUES (?, ?, ?, ?, ?, ?)',
    )
      .bind(created.meta.last_row_id, auth.user.user_id, 'Created Bug', null, `Status: OPEN, Severity: ${severity}`, stamp)
      .run();

    const row = await env.DB.prepare(`${BUG_SELECT} WHERE b.bug_id = ?`).bind(created.meta.last_row_id).first();
    return json({ message: 'Bug reported successfully', bug: mapBug(row) }, 201);
  }

  if (path === '/api/bugs' && method === 'GET') {
    const auth = await currentUser(request, env);
    if (auth.response) return auth.response;

    const params = url.searchParams;
    const where = [];
    const binds = [];
    const allBugs = (params.get('all') || 'false').toLowerCase() === 'true';

    if (auth.user.role === 'reporter' && !allBugs) {
      where.push('b.reporter_id = ?');
      binds.push(auth.user.user_id);
    } else if (auth.user.role === 'developer' && !allBugs) {
      where.push('b.assigned_developer_id = ?');
      binds.push(auth.user.user_id);
    }
    if (params.get('status')) {
      where.push('b.status = ?');
      binds.push(params.get('status').toUpperCase());
    }
    if (params.get('severity')) {
      where.push('b.severity = ?');
      binds.push(params.get('severity'));
    }
    if (params.get('category')) {
      where.push('b.category = ?');
      binds.push(params.get('category'));
    }
    if (params.get('search')) {
      where.push('(LOWER(b.title) LIKE ? OR LOWER(b.description) LIKE ?)');
      const needle = `%${params.get('search').toLowerCase()}%`;
      binds.push(needle, needle);
    }

    const statement = `${BUG_SELECT}${where.length ? ` WHERE ${where.join(' AND ')}` : ''} ORDER BY b.created_at DESC, b.bug_id DESC`;
    const { results } = await env.DB.prepare(statement).bind(...binds).all();
    return json({ bugs: results.map(mapBug) });
  }

  const uploadMatch = path.match(/^\/api\/bugs\/uploads\/([A-Za-z0-9._-]+)$/);
  if (uploadMatch && method === 'GET') {
    if (!env.FILES) return new Response('Not found', { status: 404 });
    const object = await env.FILES.get(uploadMatch[1]);
    if (!object) return new Response('Not found', { status: 404 });
    const headers = new Headers();
    object.writeHttpMetadata(headers);
    headers.set('etag', object.httpEtag);
    headers.set('Cache-Control', 'public, max-age=31536000, immutable');
    return new Response(object.body, { headers });
  }

  const bugMatch = path.match(/^\/api\/bugs\/(\d+)$/);
  if (bugMatch) {
    const bugId = Number(bugMatch[1]);

    if (method === 'GET') {
      const auth = await currentUser(request, env);
      if (auth.response) return auth.response;

      const row = await env.DB.prepare(`${BUG_SELECT} WHERE b.bug_id = ?`).bind(bugId).first();
      if (!row) return json({ error: 'Bug not found' }, 404);
      if (auth.user.role === 'reporter' && row.reporter_id !== auth.user.user_id) {
        return json({ error: 'Unauthorized to view this bug' }, 403);
      }

      const comments = await env.DB.prepare(
        `SELECT c.*, u.name AS user_name, u.role AS user_role
         FROM comments c LEFT JOIN users u ON u.user_id = c.user_id
         WHERE c.bug_id = ? ORDER BY c.created_at ASC, c.comment_id ASC`,
      )
        .bind(bugId)
        .all();
      const logs = await env.DB.prepare(
        `SELECT l.*, u.name AS user_name
         FROM activity_logs l LEFT JOIN users u ON u.user_id = l.user_id
         WHERE l.bug_id = ? ORDER BY l.created_at DESC, l.log_id DESC`,
      )
        .bind(bugId)
        .all();
      const assignments = await env.DB.prepare(
        `SELECT a.*, d.name AS developer_name, u.name AS assigned_by_name
         FROM bug_assignments a
         LEFT JOIN users d ON d.user_id = a.developer_id
         LEFT JOIN users u ON u.user_id = a.assigned_by
         WHERE a.bug_id = ? ORDER BY a.assignment_id ASC`,
      )
        .bind(bugId)
        .all();

      return json({
        bug: {
          ...mapBug(row),
          comments: comments.results.map(mapComment),
          activity_history: logs.results.map(mapLog),
          assignment_history: assignments.results.map(mapAssignment),
        },
      });
    }

    if (method === 'PUT') {
      const auth = await currentUser(request, env);
      if (auth.response) return auth.response;

      const row = await env.DB.prepare('SELECT * FROM bugs WHERE bug_id = ?').bind(bugId).first();
      if (!row) return json({ error: 'Bug not found' }, 404);

      const data = await request.json().catch(() => ({}));
      const oldStatus = row.status;
      let newStatus = data.status ? String(data.status).toUpperCase() : null;
      const resolutionNotes = data.resolution_notes ? String(data.resolution_notes).trim() : '';

      if (newStatus && newStatus !== oldStatus) {
        if (!['OPEN', 'IN PROGRESS', 'RESOLVED', 'CLOSED'].includes(newStatus)) {
          return json({ error: `Invalid status: ${newStatus}` }, 400);
        }
        if (auth.user.role === 'developer') {
          if (row.assigned_developer_id !== auth.user.user_id) {
            return json({ error: 'Only the assigned developer can update this bug status' }, 403);
          }
          const allowed =
            (oldStatus === 'OPEN' && newStatus === 'IN PROGRESS') ||
            (oldStatus === 'IN PROGRESS' && newStatus === 'RESOLVED');
          if (!allowed) {
            return json(
              { error: `Developer can only move OPEN -> IN PROGRESS or IN PROGRESS -> RESOLVED. Cannot move ${oldStatus} -> ${newStatus}` },
              400,
            );
          }
        } else if (auth.user.role === 'admin') {
          // Admin may verify and close, or re-open / reassign status manually.
        } else {
          return json({ error: 'Reporters are not authorized to change bug status' }, 403);
        }

        await env.DB.prepare('UPDATE bugs SET status = ?, updated_at = ? WHERE bug_id = ?')
          .bind(newStatus, nowIso(), bugId)
          .run();
        await env.DB.prepare(
          'INSERT INTO activity_logs (bug_id, user_id, action, old_value, new_value, created_at) VALUES (?, ?, ?, ?, ?, ?)',
        )
          .bind(bugId, auth.user.user_id, 'Status Changed', oldStatus, newStatus, nowIso())
          .run();
      }

      if (resolutionNotes) {
        await env.DB.prepare('INSERT INTO comments (bug_id, user_id, comment_text, created_at) VALUES (?, ?, ?, ?)')
          .bind(bugId, auth.user.user_id, `[Resolution Note]: ${resolutionNotes}`, nowIso())
          .run();
        await env.DB.prepare(
          'INSERT INTO activity_logs (bug_id, user_id, action, old_value, new_value, created_at) VALUES (?, ?, ?, ?, ?, ?)',
        )
          .bind(bugId, auth.user.user_id, 'Added Resolution Notes', null, resolutionNotes.slice(0, 100), nowIso())
          .run();
      }

      if (auth.user.role === 'admin' && data.severity && ['Low', 'Medium', 'High', 'Critical'].includes(data.severity)) {
        if (data.severity !== row.severity) {
          await env.DB.prepare('UPDATE bugs SET severity = ?, updated_at = ? WHERE bug_id = ?')
            .bind(data.severity, nowIso(), bugId)
            .run();
          await env.DB.prepare(
            'INSERT INTO activity_logs (bug_id, user_id, action, old_value, new_value, created_at) VALUES (?, ?, ?, ?, ?, ?)',
          )
            .bind(bugId, auth.user.user_id, 'Severity Changed', row.severity, data.severity, nowIso())
            .run();
        }
      }

      const updated = await env.DB.prepare(`${BUG_SELECT} WHERE b.bug_id = ?`).bind(bugId).first();
      return json({ message: 'Bug updated successfully', bug: mapBug(updated) });
    }

    if (method === 'DELETE') {
      const auth = await currentUser(request, env);
      if (auth.response) return auth.response;
      const forbidden = denied(auth.user, 'admin');
      if (forbidden) return forbidden;

      const existing = await env.DB.prepare('SELECT bug_id FROM bugs WHERE bug_id = ?').bind(bugId).first();
      if (!existing) return json({ error: 'Bug not found' }, 404);

      await env.DB.batch([
        env.DB.prepare('DELETE FROM comments WHERE bug_id = ?').bind(bugId),
        env.DB.prepare('DELETE FROM activity_logs WHERE bug_id = ?').bind(bugId),
        env.DB.prepare('DELETE FROM bug_assignments WHERE bug_id = ?').bind(bugId),
        env.DB.prepare('DELETE FROM bugs WHERE bug_id = ?').bind(bugId),
      ]);
      return json({ message: `Bug #${bugId} deleted successfully` });
    }
  }

  const assignMatch = path.match(/^\/api\/bugs\/(\d+)\/assign$/);
  if (assignMatch && method === 'POST') {
    const auth = await currentUser(request, env);
    if (auth.response) return auth.response;
    const forbidden = denied(auth.user, 'admin');
    if (forbidden) return forbidden;

    const bugId = Number(assignMatch[1]);
    const bug = await env.DB.prepare('SELECT * FROM bugs WHERE bug_id = ?').bind(bugId).first();
    if (!bug) return json({ error: 'Bug not found' }, 404);

    const data = await request.json().catch(() => ({}));
    const developerId = Number(data.developer_id);
    if (!developerId) return json({ error: 'developer_id is required' }, 400);

    const developer = await env.DB.prepare('SELECT * FROM users WHERE user_id = ?').bind(developerId).first();
    if (!developer || developer.role !== 'developer') return json({ error: 'User is not a valid developer' }, 400);

    await env.DB.prepare('UPDATE bugs SET assigned_developer_id = ?, updated_at = ? WHERE bug_id = ?')
      .bind(developer.user_id, nowIso(), bugId)
      .run();
    await env.DB.prepare(
      'INSERT INTO bug_assignments (bug_id, developer_id, assigned_by, assigned_at) VALUES (?, ?, ?, ?)',
    )
      .bind(bugId, developer.user_id, auth.user.user_id, nowIso())
      .run();
    await env.DB.prepare(
      'INSERT INTO activity_logs (bug_id, user_id, action, old_value, new_value, created_at) VALUES (?, ?, ?, ?, ?, ?)',
    )
      .bind(
        bugId,
        auth.user.user_id,
        'Assigned Developer',
        bug.assigned_developer_id ? String(bug.assigned_developer_id) : 'Unassigned',
        `${developer.name} (#${developer.user_id})`,
        nowIso(),
      )
      .run();

    const updated = await env.DB.prepare(`${BUG_SELECT} WHERE b.bug_id = ?`).bind(bugId).first();
    return json({ message: `Bug #${bugId} assigned to developer ${developer.name}`, bug: mapBug(updated) });
  }

  const commentsMatch = path.match(/^\/api\/bugs\/(\d+)\/comments$/);
  if (commentsMatch) {
    const bugId = Number(commentsMatch[1]);

    if (method === 'GET') {
      const auth = await currentUser(request, env);
      if (auth.response) return auth.response;
      const bug = await env.DB.prepare('SELECT bug_id FROM bugs WHERE bug_id = ?').bind(bugId).first();
      if (!bug) return json({ error: 'Bug not found' }, 404);

      const { results } = await env.DB.prepare(
        `SELECT c.*, u.name AS user_name, u.role AS user_role
         FROM comments c LEFT JOIN users u ON u.user_id = c.user_id
         WHERE c.bug_id = ? ORDER BY c.created_at ASC, c.comment_id ASC`,
      )
        .bind(bugId)
        .all();
      return json({ comments: results.map(mapComment) });
    }

    if (method === 'POST') {
      const auth = await currentUser(request, env);
      if (auth.response) return auth.response;
      const bug = await env.DB.prepare('SELECT bug_id FROM bugs WHERE bug_id = ?').bind(bugId).first();
      if (!bug) return json({ error: 'Bug not found' }, 404);

      const data = await request.json().catch(() => ({}));
      const text = String(data.comment_text || '').trim();
      if (!text) return json({ error: 'Comment text cannot be empty' }, 400);

      const stamp = nowIso();
      const inserted = await env.DB.prepare(
        'INSERT INTO comments (bug_id, user_id, comment_text, created_at) VALUES (?, ?, ?, ?)',
      )
        .bind(bugId, auth.user.user_id, text, stamp)
        .run();
      await env.DB.prepare(
        'INSERT INTO activity_logs (bug_id, user_id, action, old_value, new_value, created_at) VALUES (?, ?, ?, ?, ?, ?)',
      )
        .bind(bugId, auth.user.user_id, 'Added Comment', null, text.slice(0, 60) + (text.length > 60 ? '...' : ''), stamp)
        .run();

      return json(
        {
          message: 'Comment added successfully',
          comment: mapComment({
            comment_id: inserted.meta.last_row_id,
            bug_id: bugId,
            user_id: auth.user.user_id,
            user_name: auth.user.name,
            user_role: auth.user.role,
            comment_text: text,
            created_at: stamp,
          }),
        },
        201,
      );
    }
  }

  /* ----------------------------------------------------------- dashboard */

  if (path === '/api/dashboard/stats' && method === 'GET') {
    const auth = await currentUser(request, env);
    if (auth.response) return auth.response;

    const scope =
      auth.user.role === 'reporter'
        ? 'reporter_id = ?'
        : auth.user.role === 'developer'
          ? 'assigned_developer_id = ?'
          : null;
    const where = scope ? ` WHERE ${scope}` : '';
    const binds = scope ? [auth.user.user_id] : [];

    const { results } = await env.DB.prepare(
      `SELECT status, severity, COUNT(*) AS total FROM bugs${where} GROUP BY status, severity`,
    )
      .bind(...binds)
      .all();

    const stats = {
      total_bugs: 0,
      open_bugs: 0,
      in_progress_bugs: 0,
      resolved_bugs: 0,
      closed_bugs: 0,
      by_severity: { Critical: 0, High: 0, Medium: 0, Low: 0 },
      total_users: null,
      developers_count: null,
    };

    for (const row of results) {
      const count = Number(row.total) || 0;
      stats.total_bugs += count;
      if (row.status === 'OPEN') stats.open_bugs += count;
      if (row.status === 'IN PROGRESS') stats.in_progress_bugs += count;
      if (row.status === 'RESOLVED') stats.resolved_bugs += count;
      if (row.status === 'CLOSED') stats.closed_bugs += count;
      if (row.severity in stats.by_severity) stats.by_severity[row.severity] += count;
    }

    const recent = await env.DB.prepare(
      `${BUG_SELECT}${scope ? ` WHERE b.${scope}` : ''} ORDER BY b.created_at DESC, b.bug_id DESC LIMIT 5`,
    )
      .bind(...binds)
      .all();

    if (auth.user.role === 'admin') {
      const users = await env.DB.prepare(
        "SELECT COUNT(*) AS total, SUM(CASE WHEN role = 'developer' THEN 1 ELSE 0 END) AS devs FROM users",
      ).first();
      stats.total_users = Number(users?.total) || 0;
      stats.developers_count = Number(users?.devs) || 0;
    }

    return json({ stats, recent_bugs: recent.results.map(mapBug) });
  }

  return json({ error: `No API route for ${method} ${path}` }, 404);
}

export default {
  async fetch(request, env) {
    const url = new URL(request.url);
    if (!url.pathname.startsWith('/api/')) {
      return env.ASSETS.fetch(request);
    }
    try {
      return await handleApi(request, env, url);
    } catch (error) {
      console.error('BugTrack API failure', error && (error.stack || error.message || error));
      return json({ error: 'Internal server error' }, 500);
    }
  },
};
