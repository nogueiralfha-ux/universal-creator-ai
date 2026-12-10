import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import crypto from 'node:crypto';
import { createRequire } from 'node:module';
import { fileURLToPath } from 'node:url';
import {
  buildFluxNeuralUrl,
  generateSmartHotspots,
  resolveAccurateVisual,
  searchVisualCandidates,
} from './visualEngine.mjs';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const require = createRequire(import.meta.url);

// Load optional .env file locally
const envPath = path.resolve(__dirname, '..', '.env');
if (fs.existsSync(envPath)) {
  const lines = fs.readFileSync(envPath, 'utf-8').split(/\r?\n/);
  for (const line of lines) {
    const trimmed = line.trim();
    if (!trimmed || trimmed.startsWith('#')) continue;
    const eqIdx = trimmed.indexOf('=');
    if (eqIdx > 0) {
      const key = trimmed.slice(0, eqIdx).trim();
      const val = trimmed.slice(eqIdx + 1).trim().replace(/^['"]|['"]$/g, '');
      if (!process.env[key]) process.env[key] = val;
    }
  }
}

const isVercel = Boolean(process.env.VERCEL);
const dataDir = isVercel ? path.join(os.tmpdir(), 'ucai-data') : path.join(__dirname, 'data');
fs.mkdirSync(dataDir, { recursive: true });

// Universal Storage Engine: Native SQLite (Node 22.5+/24) with automatic JSON file fallback (for Vercel Node 20)
let sqliteDb = null;
try {
  const sqliteMod = require('node:sqlite');
  if (sqliteMod && sqliteMod.DatabaseSync) {
    sqliteDb = new sqliteMod.DatabaseSync(path.join(dataDir, 'studio.db'));
    sqliteDb.exec(`
      PRAGMA journal_mode = WAL;
      CREATE TABLE IF NOT EXISTS kv_store (
        collection TEXT NOT NULL,
        item_key TEXT NOT NULL,
        user_id TEXT NOT NULL DEFAULT '',
        position INTEGER NOT NULL DEFAULT 0,
        payload TEXT NOT NULL,
        updated_at TEXT NOT NULL,
        PRIMARY KEY (collection, item_key)
      );
    `);
  }
} catch {
  sqliteDb = null;
}

const jsonStorePath = path.join(dataDir, 'studio-fallback.json');

function loadJsonStore() {
  try {
    if (fs.existsSync(jsonStorePath)) {
      return JSON.parse(fs.readFileSync(jsonStorePath, 'utf-8'));
    }
  } catch {
    // ignore
  }
  return { items: [] };
}

function saveJsonStore(store) {
  try {
    fs.writeFileSync(jsonStorePath, JSON.stringify(store), 'utf-8');
  } catch {
    // ignore
  }
}

// Legacy migration check: if dedicated SQLite tables exist from local studio.db, keep using kv_store seamlessly
const store = {
  mode: sqliteDb ? (isVercel ? 'SQLite Serverless (/tmp)' : 'SQLite (WAL)') : 'Serverless JSON (/tmp)',

  put(collection, key, payload, userId = '', position = 0) {
    const now = new Date().toISOString();
    const str = JSON.stringify(payload);
    if (sqliteDb) {
      sqliteDb
        .prepare(
          `INSERT INTO kv_store (collection, item_key, user_id, position, payload, updated_at)
           VALUES (?, ?, ?, ?, ?, ?)
           ON CONFLICT(collection, item_key)
           DO UPDATE SET user_id = excluded.user_id, position = excluded.position, payload = excluded.payload, updated_at = excluded.updated_at`
        )
        .run(collection, key, userId, position, str, now);
      return;
    }
    const data = loadJsonStore();
    const idx = data.items.findIndex((i) => i.collection === collection && i.key === key);
    const entry = { collection, key, userId, position, payload, updatedAt: now };
    if (idx >= 0) data.items[idx] = entry;
    else data.items.push(entry);
    saveJsonStore(data);
  },

  get(collection, key) {
    if (sqliteDb) {
      const row = sqliteDb
        .prepare('SELECT payload FROM kv_store WHERE collection = ? AND item_key = ?')
        .get(collection, key);
      return row ? JSON.parse(row.payload) : null;
    }
    const data = loadJsonStore();
    const found = data.items.find((i) => i.collection === collection && i.key === key);
    return found ? found.payload : null;
  },

  listByUser(collection, userId) {
    if (sqliteDb) {
      const rows = sqliteDb
        .prepare(
          'SELECT payload FROM kv_store WHERE collection = ? AND user_id = ? ORDER BY position ASC, updated_at DESC'
        )
        .all(collection, userId);
      return rows.map((r) => JSON.parse(r.payload));
    }
    const data = loadJsonStore();
    return data.items
      .filter((i) => i.collection === collection && i.userId === userId)
      .sort((a, b) => a.position - b.position || b.updatedAt.localeCompare(a.updatedAt))
      .map((i) => i.payload);
  },

  findOne(collection, predicate) {
    if (sqliteDb) {
      const rows = sqliteDb
        .prepare('SELECT payload FROM kv_store WHERE collection = ?')
        .all(collection);
      for (const r of rows) {
        const parsed = JSON.parse(r.payload);
        if (predicate(parsed)) return parsed;
      }
      return null;
    }
    const data = loadJsonStore();
    const found = data.items.find((i) => i.collection === collection && predicate(i.payload));
    return found ? found.payload : null;
  },

  delete(collection, key) {
    if (sqliteDb) {
      sqliteDb
        .prepare('DELETE FROM kv_store WHERE collection = ? AND item_key = ?')
        .run(collection, key);
      return;
    }
    const data = loadJsonStore();
    data.items = data.items.filter((i) => !(i.collection === collection && i.key === key));
    saveJsonStore(data);
  },

  deleteByUser(collection, userId) {
    if (sqliteDb) {
      sqliteDb
        .prepare('DELETE FROM kv_store WHERE collection = ? AND user_id = ?')
        .run(collection, userId);
      return;
    }
    const data = loadJsonStore();
    data.items = data.items.filter((i) => !(i.collection === collection && i.userId === userId));
    saveJsonStore(data);
  },
};

function uid(prefix = 'id') {
  return `${prefix}-${Date.now().toString(36)}-${crypto.randomBytes(3).toString('hex')}`;
}

function hashPassword(password, salt) {
  return crypto.scryptSync(password, salt, 64).toString('hex');
}

function maskKey(key) {
  if (!key || key.length < 8) return '';
  return `${key.slice(0, 4)}••••${key.slice(-4)}`;
}

function xmlEscape(str = '') {
  return String(str)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&apos;');
}

export function generateArtisticSvgDataUrl({
  prompt = 'Ilustração Criativa',
  style = 'editorial',
  aspect = '16:9',
  primaryColor = '#7656ee',
  secondaryColor = '#e943a7',
  accentColor = '#42c6d4',
  isAvatar = false,
}) {
  const hash = crypto.createHash('sha256').update(`${prompt}-${style}`).digest();
  const seed = (idx) => hash[idx % hash.length];

  const width = isAvatar ? 512 : aspect === '1:1' ? 800 : aspect === '3:4' ? 720 : 1280;
  const height = isAvatar ? 512 : aspect === '1:1' ? 800 : aspect === '3:4' ? 960 : 720;

  const palettes = {
    editorial: [primaryColor, secondaryColor, '#131b36', accentColor],
    scientific: ['#0f4c81', '#22b8cf', '#081a2d', '#74c0fc'],
    watercolor: ['#f783ac', '#9775fa', '#2b1e4a', '#ffd43b'],
    isometric: ['#5c7cfa', '#20c997', '#0b132b', '#ff922b'],
    minimal: [primaryColor, '#3bc9db', '#141b2d', '#f8f9fa'],
    cinematic: ['#e64980', '#7950f2', '#070b19', '#fcc419'],
  };

  const [c1, c2, bgDark, c3] = palettes[style] || palettes.editorial;
  const cleanTitle = xmlEscape(prompt.length > 56 ? `${prompt.slice(0, 53)}...` : prompt);
  const styleLabel = xmlEscape(style.toUpperCase());

  let centerMotif = '';
  if (isAvatar) {
    const hairColor = seed(3) > 128 ? '#2b1d42' : '#5f3dc4';
    const skinTone = ['#ffd8b8', '#f3be96', '#d89b72', '#a86b46'][seed(4) % 4];
    centerMotif = `
      <circle cx="256" cy="256" r="190" fill="url(#glow1)" opacity="0.35"/>
      <circle cx="256" cy="195" r="88" fill="${hairColor}"/>
      <path d="M128 455 C138 335, 374 335, 384 455 Z" fill="url(#gradMain)"/>
      <circle cx="256" cy="212" r="68" fill="${skinTone}"/>
      <path d="M188 196 Q256 130 324 196 Q315 150 256 144 Q198 150 188 196 Z" fill="${hairColor}"/>
      <circle cx="233" cy="212" r="6.5" fill="#1b1f38"/>
      <circle cx="279" cy="212" r="6.5" fill="#1b1f38"/>
      <path d="M238 238 Q256 252 274 238" stroke="#c96b5b" stroke-width="5" fill="none" stroke-linecap="round"/>
    `;
  } else {
    const cx1 = Math.round(width * (0.25 + (seed(1) / 255) * 0.2));
    const cy1 = Math.round(height * (0.3 + (seed(2) / 255) * 0.25));
    const cx2 = Math.round(width * (0.6 + (seed(3) / 255) * 0.22));
    const cy2 = Math.round(height * (0.35 + (seed(4) / 255) * 0.3));
    const rings = Array.from({ length: 4 }, (_, i) => {
      const r = 65 + i * 48;
      return `<circle cx="${Math.round(width * 0.68)}" cy="${Math.round(
        height * 0.46
      )}" r="${r}" fill="none" stroke="${i % 2 === 0 ? c3 : c1}" stroke-opacity="${
        0.32 - i * 0.06
      }" stroke-width="2" stroke-dasharray="${i % 2 === 0 ? '10 8' : 'none'}"/>`;
    }).join('');

    const mountainPath = `M 0 ${Math.round(height * 0.82)} Q ${Math.round(
      width * 0.24
    )} ${Math.round(height * 0.54)} ${Math.round(width * 0.52)} ${Math.round(
      height * 0.72
    )} T ${width} ${Math.round(height * 0.62)} L ${width} ${height} L 0 ${height} Z`;

    const stars = Array.from({ length: 14 }, (_, idx) => {
      const sx = Math.round((((seed(idx + 5) + idx * 37) % 94) + 3) * (width / 100));
      const sy = Math.round((((seed(idx + 12) + idx * 23) % 62) + 6) * (height / 100));
      const sr = (seed(idx + 2) % 3) + 1.5;
      return `<circle cx="${sx}" cy="${sy}" r="${sr}" fill="#ffffff" opacity="0.65"/>`;
    }).join('');

    centerMotif = `
      ${stars}
      <circle cx="${cx1}" cy="${cy1}" r="${Math.round(height * 0.32)}" fill="url(#glow1)" opacity="0.55"/>
      <circle cx="${cx2}" cy="${cy2}" r="${Math.round(height * 0.28)}" fill="url(#glow2)" opacity="0.48"/>
      ${rings}
      <g transform="translate(${Math.round(width * 0.68)}, ${Math.round(height * 0.46)})">
        <polygon points="0,-74 64,-37 64,37 0,74 -64,37 -64,-37" fill="url(#gradMain)" opacity="0.88"/>
        <polygon points="0,-46 40,-23 40,23 0,46 -40,23 -40,-23" fill="none" stroke="#ffffff" stroke-opacity="0.7" stroke-width="2"/>
        <circle cx="0" cy="0" r="14" fill="#ffffff" opacity="0.92"/>
      </g>
      <path d="${mountainPath}" fill="url(#gradWave)" opacity="0.65"/>
      <g transform="translate(${Math.round(width * 0.07)}, ${Math.round(height * 0.72)})">
        <rect x="0" y="0" width="${Math.min(560, Math.round(width * 0.78))}" height="106" rx="18" fill="#0b1224" fill-opacity="0.56" stroke="#ffffff" stroke-opacity="0.18"/>
        <text x="24" y="36" fill="${c3}" font-family="Inter, Arial, sans-serif" font-size="13" font-weight="800" letter-spacing="2">UNIVERSAL CREATOR AI · ${styleLabel}</text>
        <text x="24" y="72" fill="#ffffff" font-family="Inter, Arial, sans-serif" font-size="22" font-weight="700">${cleanTitle}</text>
      </g>
    `;
  }

  const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${width} ${height}" width="${width}" height="${height}">
    <defs>
      <linearGradient id="bgGrad" x1="0%" y1="0%" x2="100%" y2="100%">
        <stop offset="0%" stop-color="${bgDark}"/>
        <stop offset="55%" stop-color="#172243"/>
        <stop offset="100%" stop-color="${c1}"/>
      </linearGradient>
      <linearGradient id="gradMain" x1="0%" y1="0%" x2="100%" y2="100%">
        <stop offset="0%" stop-color="${c1}"/>
        <stop offset="100%" stop-color="${c2}"/>
      </linearGradient>
      <linearGradient id="gradWave" x1="0%" y1="0%" x2="100%" y2="0%">
        <stop offset="0%" stop-color="${c1}" stop-opacity="0.9"/>
        <stop offset="100%" stop-color="${c2}" stop-opacity="0.7"/>
      </linearGradient>
      <radialGradient id="glow1" cx="50%" cy="50%" r="50%">
        <stop offset="0%" stop-color="${c2}" stop-opacity="0.9"/>
        <stop offset="100%" stop-color="${c2}" stop-opacity="0"/>
      </radialGradient>
      <radialGradient id="glow2" cx="50%" cy="50%" r="50%">
        <stop offset="0%" stop-color="${c3}" stop-opacity="0.85"/>
        <stop offset="100%" stop-color="${c3}" stop-opacity="0"/>
      </radialGradient>
    </defs>
    <rect width="${width}" height="${height}" fill="url(#bgGrad)"/>
    ${centerMotif}
  </svg>`;

  return `data:image/svg+xml;base64,${Buffer.from(svg, 'utf-8').toString('base64')}`;
}

const DEFAULT_USER_ID = 'usr-default-workspace';

function seedUserStarterAssets(userId) {
  if (!store.get('brand_kits', userId)) {
    store.put(
      'brand_kits',
      userId,
      {
        brandName: 'Universal Creator Press',
        tagline: 'Conhecimento estruturado, visual e interativo',
        logoText: 'UC',
        primaryColor: '#7656ee',
        secondaryColor: '#e943a7',
        accentColor: '#42c6d4',
        headingFont: 'Plus Jakarta Sans',
        defaultTone: 'Didático, claro e inspirador',
        watermarkEnabled: true,
      },
      userId
    );
  }

  if (store.listByUser('characters', userId).length === 0) {
    const starterChars = [
      {
        id: uid('char'),
        name: 'Lia Exploradora',
        role: 'Protagonista Infantil & Curiosa Científica',
        archetype: 'Exploradora Criativa',
        department: 'Histórias e aventuras',
        personality: 'Curiosa, corajosa, observadora da natureza e sempre acompanhada de sua coruja mecânica Tico.',
        appearance: 'Menina de capa amarela luminosa, mochila de campo e lanterna estelar.',
        voiceStyle: 'Jovem, entusiasmada e acolhedora',
        pitch: 1.2,
        rate: 1.05,
        colorAccent: '#e943a7',
        sampleQuote: 'Olhe só como cada folha da floresta guarda um mapa diferente para quem sabe observar!',
        avatarUrl: generateArtisticSvgDataUrl({
          prompt: 'Lia Exploradora',
          style: 'watercolor',
          isAvatar: true,
        }),
      },
      {
        id: uid('char'),
        name: 'Prof. Henrique Vale',
        role: 'Mentor de Ciências & Anatomia',
        archetype: 'Sábio Didático',
        department: 'Ciências e anatomia',
        personality: 'Claro, paciente, transforma sistemas complexos do corpo humano em analogias fáceis de lembrar.',
        appearance: 'Professor elegante de jaleco azul-marinho com hologramas anatômicos.',
        voiceStyle: 'Calma, articulada e professoral',
        pitch: 0.9,
        rate: 0.98,
        colorAccent: '#38aaa9',
        sampleQuote: 'Quando compreendemos a função por trás da forma anatômica, nunca mais precisamos decorar sem entender.',
        avatarUrl: generateArtisticSvgDataUrl({
          prompt: 'Prof Henrique Vale',
          style: 'scientific',
          isAvatar: true,
        }),
      },
      {
        id: uid('char'),
        name: 'Clara Mentor Global',
        role: 'Instrutora Bilíngue & Estrategista',
        archetype: 'Comunicadora Moderna',
        department: 'Idiomas',
        personality: 'Dinâmica, prática, focada em destravar conversação real e apresentações executivas.',
        appearance: 'Comunicadora contemporânea em estúdio minimalista violeta.',
        voiceStyle: 'Fluida, confiante e motivadora',
        pitch: 1.05,
        rate: 1.0,
        colorAccent: '#7656ee',
        sampleQuote: 'Fluência não é perfeição gramatical: é conectar ideias com clareza e confiança na vida real!',
        avatarUrl: generateArtisticSvgDataUrl({
          prompt: 'Clara Mentor Global',
          style: 'editorial',
          isAvatar: true,
        }),
      },
    ];
    starterChars.forEach((ch, idx) => store.put('characters', ch.id, ch, userId, idx));
  }

  if (store.listByUser('media_assets', userId).length === 0) {
    const starterMedia = [
      {
        id: uid('med'),
        title: 'Diagrama Anatômico · Coração Humano (PT)',
        prompt: 'Sistema cardiovascular e câmaras do coração humano',
        style: 'scientific',
        kind: 'image',
        mimeType: 'image/png',
        dataUrl:
          'https://thumb.wikimedia.org/wikipedia/commons/thumb/b/b2/Diagram_of_the_human_heart_%28cropped%29_pt.svg/1280px-Diagram_of_the_human_heart_%28cropped%29_pt.svg.png',
        createdAt: new Date().toISOString(),
      },
      {
        id: uid('med'),
        title: 'Prancha · Esqueleto Humano Completo',
        prompt: 'Arquitetura óssea e sistema esquelético humano',
        style: 'scientific',
        kind: 'image',
        mimeType: 'image/png',
        dataUrl:
          'https://thumb.wikimedia.org/wikipedia/commons/thumb/c/ca/Human_skeleton_front_en.svg/1280px-Human_skeleton_front_en.svg.png',
        createdAt: new Date().toISOString(),
      },
      {
        id: uid('med'),
        title: 'Cena · Bosque Luminoso das Folhas Douradas',
        prompt: 'Floresta encantada ao entardecer com lanterna dourada',
        style: 'watercolor',
        kind: 'image',
        mimeType: 'image/jpeg',
        dataUrl: buildFluxNeuralUrl({
          prompt: 'Floresta encantada com folhas douradas e menina de capa amarela com lanterna',
          department: 'Histórias e aventuras',
          style: 'watercolor',
          aspect: '16:9',
        }),
        createdAt: new Date().toISOString(),
      },
    ];
    starterMedia.forEach((m, idx) => store.put('media_assets', m.id, m, userId, idx));
  }
}

function ensureDefaultSeed() {
  if (!store.get('users', DEFAULT_USER_ID)) {
    const salt = crypto.randomBytes(16).toString('hex');
    const hash = hashPassword('universal2027', salt);
    store.put('users', DEFAULT_USER_ID, {
      id: DEFAULT_USER_ID,
      name: 'Meu Workspace',
      email: 'workspace@universalcreator.ai',
      password_hash: hash,
      salt,
      plan: isVercel ? 'Studio Cloud · Vercel' : 'Studio Híbrido · SQLite',
      credits: 1200,
    });
  }

  if (!store.get('engine_secrets', DEFAULT_USER_ID)) {
    const envGem = process.env.GEMINI_API_KEY || process.env.VITE_GEMINI_API_KEY || '';
    const envOai = process.env.OPENAI_API_KEY || process.env.VITE_OPENAI_API_KEY || '';
    const initialProvider = envGem ? 'gemini' : envOai ? 'openai' : 'local';
    store.put('engine_secrets', DEFAULT_USER_ID, {
      provider: initialProvider,
      gemini_key: envGem,
      gemini_model: 'gemini-2.5-flash',
      openai_key: envOai,
      openai_model: 'gpt-4o-mini',
      tts_voice: 'nova',
    });
  }

  seedUserStarterAssets(DEFAULT_USER_ID);
}

ensureDefaultSeed();

function parseCookies(req) {
  const header = req.headers?.cookie || '';
  const out = {};
  header.split(';').forEach((part) => {
    const idx = part.indexOf('=');
    if (idx > 0) {
      out[part.slice(0, idx).trim()] = decodeURIComponent(part.slice(idx + 1).trim());
    }
  });
  return out;
}

function toPublicUser(u) {
  return {
    id: u.id,
    name: u.name,
    email: u.email,
    plan: u.plan,
    credits: u.credits,
  };
}

function getAuthenticatedUser(req) {
  const cookies = parseCookies(req);
  const token = cookies.ucai_sid;
  if (token) {
    const sess = store.get('sessions', token);
    if (sess && sess.expires_at > Date.now()) {
      const u = store.get('users', sess.user_id);
      if (u) return toPublicUser(u);
    }
  }
  return toPublicUser(store.get('users', DEFAULT_USER_ID));
}

function getUserSecrets(userId) {
  let row = store.get('engine_secrets', userId);
  if (!row) {
    row = {
      provider: process.env.GEMINI_API_KEY
        ? 'gemini'
        : process.env.OPENAI_API_KEY
        ? 'openai'
        : 'local',
      gemini_key: process.env.GEMINI_API_KEY || '',
      gemini_model: 'gemini-2.5-flash',
      openai_key: process.env.OPENAI_API_KEY || '',
      openai_model: 'gpt-4o-mini',
      tts_voice: 'nova',
    };
    store.put('engine_secrets', userId, row, userId);
  }
  return row;
}

function formatEngineStatus(row) {
  return {
    provider: row.provider || 'local',
    hasGeminiKey: Boolean(row.gemini_key && row.gemini_key.length > 8),
    geminiKeyMasked: maskKey(row.gemini_key),
    geminiModel: row.gemini_model || 'gemini-2.5-flash',
    hasOpenaiKey: Boolean(row.openai_key && row.openai_key.length > 8),
    openaiKeyMasked: maskKey(row.openai_key),
    openaiModel: row.openai_model || 'gpt-4o-mini',
    ttsVoice: row.tts_voice || 'nova',
    backendOnline: true,
  };
}

function readJsonBody(req) {
  if (req.body && typeof req.body === 'object') {
    return Promise.resolve(req.body);
  }
  if (typeof req.body === 'string' && req.body.trim()) {
    return Promise.resolve(JSON.parse(req.body));
  }
  return new Promise((resolve, reject) => {
    const chunks = [];
    let size = 0;
    req.on('data', (chunk) => {
      size += chunk.length;
      if (size > 15 * 1024 * 1024) {
        reject(new Error('Payload excede 15MB'));
        req.destroy();
        return;
      }
      chunks.push(chunk);
    });
    req.on('end', () => {
      try {
        const raw = Buffer.concat(chunks).toString('utf-8');
        resolve(raw ? JSON.parse(raw) : {});
      } catch (e) {
        reject(e);
      }
    });
    req.on('error', reject);
  });
}

function sendJson(res, status, payload, extraHeaders = {}) {
  const headers = {
    'Content-Type': 'application/json; charset=utf-8',
    'X-Content-Type-Options': 'nosniff',
    ...extraHeaders,
  };
  if (typeof res.status === 'function' && typeof res.json === 'function') {
    Object.entries(headers).forEach(([k, v]) => res.setHeader(k, v));
    return res.status(status).end(JSON.stringify(payload));
  }
  res.writeHead(status, headers);
  res.end(JSON.stringify(payload));
}

const SYSTEM_JSON_PROMPT = `Você é o Motor Editorial do Universal Creator AI Studio.
Gere um projeto educacional/editorial completo em JSON puro válido:
{
  "title": "Título atraente",
  "subtitle": "Subtítulo claro",
  "sections": [
    {
      "title": "Capítulo 1 · Nome",
      "subtitle": "Resumo curto",
      "durationOrTag": "20 min leitura",
      "blocks": [
        { "type": "heading", "content": "Subtítulo interno" },
        { "type": "paragraph", "content": "Texto rico com pelo menos 3 frases claras." },
        { "type": "keypoints", "title": "Pontos-Chave", "content": "Síntese:", "items": ["Item 1", "Item 2", "Item 3"] },
        { "type": "callout", "calloutVariant": "concept", "title": "Destaque", "content": "Insight prático." },
        { "type": "slide", "title": "Slide Síntese", "content": "Tópicos visuais", "slideVisualHint": "Descrição visual 16:9" },
        { "type": "exercise", "title": "Exercício", "content": "Responda:", "question": "Pergunta?", "options": ["A", "B", "C", "D"], "correctIndex": 1, "explanation": "Explicação." }
      ]
    }
  ]
}`;

export async function handleApiRequest(req, res) {
  const urlObj = new URL(req.url || '/', 'http://localhost');
  const pathname = urlObj.pathname;
  const method = req.method || 'GET';

  try {
    if (pathname === '/api/health' && method === 'GET') {
      return sendJson(res, 200, {
        ok: true,
        database: store.mode,
        timestamp: new Date().toISOString(),
      });
    }

    if (pathname === '/api/auth/register' && method === 'POST') {
      const { name, email, password } = await readJsonBody(req);
      if (!name || !email || !password || String(password).length < 6) {
        return sendJson(res, 400, {
          error: 'Informe nome, e-mail válido e senha com mínimo de 6 caracteres.',
        });
      }
      const cleanEmail = String(email).trim().toLowerCase();
      const exists = store.findOne('users', (u) => u.email === cleanEmail);
      if (exists) {
        return sendJson(res, 409, { error: 'Já existe um workspace com este e-mail.' });
      }
      const userId = uid('usr');
      const salt = crypto.randomBytes(16).toString('hex');
      const hash = hashPassword(String(password), salt);
      const newUser = {
        id: userId,
        name: String(name).trim(),
        email: cleanEmail,
        password_hash: hash,
        salt,
        plan: isVercel ? 'Studio Pro · Vercel' : 'Studio Pro · SQLite',
        credits: 1500,
      };
      store.put('users', userId, newUser);
      seedUserStarterAssets(userId);

      const token = crypto.randomBytes(32).toString('hex');
      store.put('sessions', token, {
        user_id: userId,
        expires_at: Date.now() + 1000 * 60 * 60 * 24 * 14,
      });

      const secureFlag = isVercel ? '; Secure' : '';
      return sendJson(
        res,
        201,
        { user: toPublicUser(newUser) },
        {
          'Set-Cookie': `ucai_sid=${token}; HttpOnly; SameSite=Lax; Path=/; Max-Age=${
            60 * 60 * 24 * 14
          }${secureFlag}`,
        }
      );
    }

    if (pathname === '/api/auth/login' && method === 'POST') {
      const { email, password } = await readJsonBody(req);
      const cleanEmail = String(email || '').trim().toLowerCase();
      const row = store.findOne('users', (u) => u.email === cleanEmail);
      if (!row) return sendJson(res, 401, { error: 'Credenciais inválidas.' });

      const computed = Buffer.from(hashPassword(String(password || ''), row.salt), 'hex');
      const stored = Buffer.from(row.password_hash, 'hex');
      if (computed.length !== stored.length || !crypto.timingSafeEqual(computed, stored)) {
        return sendJson(res, 401, { error: 'Credenciais inválidas.' });
      }

      const token = crypto.randomBytes(32).toString('hex');
      store.put('sessions', token, {
        user_id: row.id,
        expires_at: Date.now() + 1000 * 60 * 60 * 24 * 14,
      });

      const secureFlag = isVercel ? '; Secure' : '';
      return sendJson(
        res,
        200,
        { user: toPublicUser(row) },
        {
          'Set-Cookie': `ucai_sid=${token}; HttpOnly; SameSite=Lax; Path=/; Max-Age=${
            60 * 60 * 24 * 14
          }${secureFlag}`,
        }
      );
    }

    if (pathname === '/api/auth/logout' && method === 'POST') {
      const cookies = parseCookies(req);
      if (cookies.ucai_sid) store.delete('sessions', cookies.ucai_sid);
      return sendJson(
        res,
        200,
        { ok: true },
        { 'Set-Cookie': 'ucai_sid=; HttpOnly; SameSite=Lax; Path=/; Max-Age=0' }
      );
    }

    const user = getAuthenticatedUser(req);

    if (pathname === '/api/bootstrap' && method === 'GET') {
      const secrets = getUserSecrets(user.id);
      return sendJson(res, 200, {
        user,
        projects: store.listByUser('projects', user.id),
        characters: store.listByUser('characters', user.id),
        mediaAssets: store.listByUser('media_assets', user.id),
        brandKit: store.get('brand_kits', user.id),
        engineStatus: formatEngineStatus(secrets),
      });
    }

    if (pathname === '/api/projects/sync' && method === 'PUT') {
      const { projects } = await readJsonBody(req);
      if (!Array.isArray(projects)) {
        return sendJson(res, 400, { error: 'Lista de projetos inválida.' });
      }
      store.deleteByUser('projects', user.id);
      projects.forEach((proj, idx) => {
        if (proj && proj.id) {
          store.put('projects', `${user.id}:${proj.id}`, proj, user.id, idx);
        }
      });
      return sendJson(res, 200, { ok: true, count: projects.length });
    }

    if (pathname === '/api/characters' && method === 'POST') {
      const { character } = await readJsonBody(req);
      if (!character || !character.name) {
        return sendJson(res, 400, { error: 'Dados do personagem incompletos.' });
      }
      const id = character.id || uid('char');
      const fullChar = {
        ...character,
        id,
        avatarUrl:
          character.avatarUrl ||
          generateArtisticSvgDataUrl({
            prompt: `${character.name} ${character.appearance || ''}`,
            style: 'watercolor',
            isAvatar: true,
          }),
      };
      store.put('characters', id, fullChar, user.id);
      return sendJson(res, 200, { character: fullChar });
    }

    if (pathname.startsWith('/api/characters/') && method === 'DELETE') {
      const charId = decodeURIComponent(pathname.replace('/api/characters/', ''));
      store.delete('characters', charId);
      return sendJson(res, 200, { ok: true });
    }

    if (pathname === '/api/brand-kit' && method === 'PUT') {
      const { brandKit } = await readJsonBody(req);
      if (!brandKit) return sendJson(res, 400, { error: 'Kit de marca inválido.' });
      store.put('brand_kits', user.id, brandKit, user.id);
      return sendJson(res, 200, { brandKit });
    }

    if (pathname === '/api/media' && method === 'POST') {
      const { title, prompt, style, kind, mimeType, dataUrl } = await readJsonBody(req);
      if (!dataUrl) return sendJson(res, 400, { error: 'Arquivo de mídia vazio.' });
      const id = uid('med');
      const asset = {
        id,
        title: title || 'Mídia enviada',
        prompt: prompt || 'Upload do usuário',
        style: style || 'upload',
        kind: kind || 'image',
        mimeType: mimeType || 'image/png',
        dataUrl,
        createdAt: new Date().toISOString(),
      };
      store.put('media_assets', id, asset, user.id);
      return sendJson(res, 201, { asset });
    }

    if (pathname.startsWith('/api/media/') && method === 'DELETE') {
      const mediaId = decodeURIComponent(pathname.replace('/api/media/', ''));
      store.delete('media_assets', mediaId);
      return sendJson(res, 200, { ok: true });
    }

    if (pathname === '/api/engine/config' && method === 'PUT') {
      const { provider, geminiKey, geminiModel, openaiKey, openaiModel, ttsVoice } =
        await readJsonBody(req);
      const current = getUserSecrets(user.id);

      const nextGemKey =
        typeof geminiKey === 'string' && geminiKey.trim() !== ''
          ? geminiKey.trim() === '__CLEAR__'
            ? ''
            : geminiKey.trim()
          : current.gemini_key;

      const nextOaiKey =
        typeof openaiKey === 'string' && openaiKey.trim() !== ''
          ? openaiKey.trim() === '__CLEAR__'
            ? ''
            : openaiKey.trim()
          : current.openai_key;

      const updated = {
        provider: provider || current.provider,
        gemini_key: nextGemKey,
        gemini_model: geminiModel || current.gemini_model,
        openai_key: nextOaiKey,
        openai_model: openaiModel || current.openai_model,
        tts_voice: ttsVoice || current.tts_voice,
      };
      store.put('engine_secrets', user.id, updated, user.id);
      return sendJson(res, 200, { engineStatus: formatEngineStatus(updated) });
    }

    if (pathname === '/api/ai/generate-project' && method === 'POST') {
      const { promptText } = await readJsonBody(req);
      const secrets = getUserSecrets(user.id);

      if (secrets.provider === 'gemini' && secrets.gemini_key) {
        const model = secrets.gemini_model || 'gemini-2.5-flash';
        const url = `https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(
          model
        )}:generateContent?key=${encodeURIComponent(secrets.gemini_key)}`;
        const apiRes = await fetch(url, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            contents: [{ parts: [{ text: `${SYSTEM_JSON_PROMPT}\n\nSOLICITAÇÃO:\n${promptText}` }] }],
            generationConfig: { temperature: 0.7, responseMimeType: 'application/json' },
          }),
        });
        if (!apiRes.ok) throw new Error(`Gemini retornou status ${apiRes.status}`);
        const data = await apiRes.json();
        const text = data?.candidates?.[0]?.content?.parts?.[0]?.text;
        return sendJson(res, 200, { rawProject: JSON.parse(text), provider: 'gemini' });
      }

      if (secrets.provider === 'openai' && secrets.openai_key) {
        const apiRes = await fetch('https://api.openai.com/v1/chat/completions', {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            Authorization: `Bearer ${secrets.openai_key}`,
          },
          body: JSON.stringify({
            model: secrets.openai_model || 'gpt-4o-mini',
            response_format: { type: 'json_object' },
            messages: [
              { role: 'system', content: SYSTEM_JSON_PROMPT },
              { role: 'user', content: promptText },
            ],
          }),
        });
        if (!apiRes.ok) throw new Error(`OpenAI retornou status ${apiRes.status}`);
        const data = await apiRes.json();
        const text = data?.choices?.[0]?.message?.content;
        return sendJson(res, 200, { rawProject: JSON.parse(text), provider: 'openai' });
      }

      return sendJson(res, 200, { fallbackLocal: true });
    }

    if (pathname === '/api/ai/copilot' && method === 'POST') {
      const { message, contextInfo } = await readJsonBody(req);
      const secrets = getUserSecrets(user.id);

      if (secrets.provider === 'gemini' && secrets.gemini_key) {
        const model = secrets.gemini_model || 'gemini-2.5-flash';
        const url = `https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(
          model
        )}:generateContent?key=${encodeURIComponent(secrets.gemini_key)}`;
        const apiRes = await fetch(url, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            contents: [
              {
                parts: [
                  {
                    text: `Você é o Copiloto IA do Universal Creator AI Studio. Responda em Português de forma concisa e criativa (máx 4 frases). ${contextInfo}\nPedido: ${message}`,
                  },
                ],
              },
            ],
          }),
        });
        if (apiRes.ok) {
          const data = await apiRes.json();
          const reply = data?.candidates?.[0]?.content?.parts?.[0]?.text;
          if (reply) return sendJson(res, 200, { reply });
        }
      } else if (secrets.provider === 'openai' && secrets.openai_key) {
        const apiRes = await fetch('https://api.openai.com/v1/chat/completions', {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            Authorization: `Bearer ${secrets.openai_key}`,
          },
          body: JSON.stringify({
            model: secrets.openai_model || 'gpt-4o-mini',
            messages: [
              {
                role: 'system',
                content: `Você é o Copiloto IA do Universal Creator AI Studio. Responda em Português de forma concisa. ${contextInfo}`,
              },
              { role: 'user', content: message },
            ],
          }),
        });
        if (apiRes.ok) {
          const data = await apiRes.json();
          const reply = data?.choices?.[0]?.message?.content;
          if (reply) return sendJson(res, 200, { reply });
        }
      }

      return sendJson(res, 200, { fallbackLocal: true });
    }

    if (pathname === '/api/ai/generate-image' && method === 'POST') {
      const {
        prompt = 'Ilustração Editorial',
        sectionTitle = '',
        department = '',
        style = 'editorial',
        aspect = '16:9',
        sourceMode = 'auto',
        isAvatar = false,
        withHotspots = true,
        saveToLibrary = true,
      } = await readJsonBody(req);

      const secrets = getUserSecrets(user.id);
      const brand = store.get('brand_kits', user.id) || {};

      const [resolved, hotspots] = await Promise.all([
        resolveAccurateVisual({
          prompt,
          department,
          style,
          aspect,
          sourceMode,
          isAvatar,
          secrets,
          fallbackSvgFn: () =>
            generateArtisticSvgDataUrl({
              prompt,
              style,
              aspect,
              isAvatar,
              primaryColor: brand.primaryColor || '#7656ee',
              secondaryColor: brand.secondaryColor || '#e943a7',
              accentColor: brand.accentColor || '#42c6d4',
            }),
        }),
        withHotspots && !isAvatar
          ? generateSmartHotspots({ prompt, sectionTitle, department, secrets })
          : Promise.resolve([]),
      ]);

      const id = uid('med');
      const asset = {
        id,
        title: prompt.length > 48 ? `${prompt.slice(0, 45)}...` : prompt,
        prompt,
        style,
        kind: 'image',
        mimeType: resolved.mimeType,
        dataUrl: resolved.dataUrl,
        backupUrl: resolved.backupUrl,
        isDiagram: resolved.isDiagram,
        sourceLabel: resolved.sourceLabel,
        hotspots,
        createdAt: new Date().toISOString(),
      };

      if (saveToLibrary) store.put('media_assets', id, asset, user.id);
      return sendJson(res, 200, {
        usedEngine: resolved.usedEngine,
        sourceLabel: resolved.sourceLabel,
        isDiagram: resolved.isDiagram,
        backupUrl: resolved.backupUrl,
        hotspots,
        asset,
      });
    }

    if (pathname === '/api/ai/generate-hotspots' && method === 'POST') {
      const { prompt = '', sectionTitle = '', department = '' } = await readJsonBody(req);
      const secrets = getUserSecrets(user.id);
      const hotspots = await generateSmartHotspots({
        prompt,
        sectionTitle,
        department,
        secrets,
      });
      return sendJson(res, 200, { hotspots });
    }

    if (pathname === '/api/ai/search-images' && method === 'POST') {
      const {
        prompt = 'Ilustração Editorial',
        department = '',
        style = 'editorial',
        aspect = '16:9',
      } = await readJsonBody(req);

      const candidates = await searchVisualCandidates({
        prompt,
        department,
        style,
        aspect,
      });
      return sendJson(res, 200, { candidates });
    }

    if (pathname === '/api/ai/tts' && method === 'POST') {
      const { text = '', voice = 'nova', title = 'Narração IA' } = await readJsonBody(req);
      const secrets = getUserSecrets(user.id);

      if (secrets.openai_key && text.trim().length > 0) {
        try {
          const ttsRes = await fetch('https://api.openai.com/v1/audio/speech', {
            method: 'POST',
            headers: {
              'Content-Type': 'application/json',
              Authorization: `Bearer ${secrets.openai_key}`,
            },
            body: JSON.stringify({
              model: 'tts-1',
              voice: voice || secrets.tts_voice || 'nova',
              input: text.slice(0, 4000),
            }),
          });

          if (ttsRes.ok) {
            const arrayBuf = await ttsRes.arrayBuffer();
            const dataUrl = `data:audio/mpeg;base64,${Buffer.from(arrayBuf).toString('base64')}`;
            const id = uid('med');
            const asset = {
              id,
              title,
              prompt: text.slice(0, 120),
              style: voice,
              kind: 'audio',
              mimeType: 'audio/mpeg',
              dataUrl,
              createdAt: new Date().toISOString(),
            };
            store.put('media_assets', id, asset, user.id);
            return sendJson(res, 200, { usedEngine: 'openai-tts', asset });
          }
        } catch {
          // fallback
        }
      }

      return sendJson(res, 200, { fallbackBrowserSpeech: true });
    }

    return sendJson(res, 404, { error: 'Rota não encontrada.' });
  } catch (err) {
    return sendJson(res, 500, {
      error: err instanceof Error ? err.message : 'Erro interno no servidor Studio.',
    });
  }
}
