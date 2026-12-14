import 'dotenv/config';
import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import express, { type NextFunction, type Request, type Response } from 'express';
import { getApp, getApps, initializeApp } from 'firebase-admin/app';
import { getAuth } from 'firebase-admin/auth';
import multer from 'multer';
import { createServer as createViteServer } from 'vite';
import firebaseConfig from './firebase-applet-config.json' with { type: 'json' };
import { slugify } from './server/crypto.ts';

const PORT = 3000;
const ADMIN_EMAIL = 'efronjoao0@gmail.com';
const UPLOADS_ROOT = path.resolve(process.cwd(), 'uploads');
const UPLOADS_APK_DIR = path.resolve(UPLOADS_ROOT, 'apk');
const UPLOADS_IMG_DIR = path.resolve(UPLOADS_ROOT, 'images');

fs.mkdirSync(UPLOADS_APK_DIR, { recursive: true });
fs.mkdirSync(UPLOADS_IMG_DIR, { recursive: true });

let firebaseAuthReady = false;
if (firebaseConfig.projectId && !firebaseConfig.projectId.startsWith('TODO')) {
  const adminApp = getApps().length > 0 ? getApp() : initializeApp({ projectId: firebaseConfig.projectId });
  getAuth(adminApp);
  firebaseAuthReady = true;
}

interface AuthedRequest extends Request {
  admin?: {
    uid: string;
    email: string;
  };
}

async function verifyFirebaseAdmin(req: AuthedRequest, res: Response, next: NextFunction): Promise<void> {
  if (!firebaseAuthReady) {
    res.status(503).json({ error: 'Serviço de autenticação indisponível.' });
    return;
  }

  const authHeader = req.headers.authorization;
  if (!authHeader || !authHeader.startsWith('Bearer ')) {
    res.status(401).json({ error: 'Autenticação administrativa necessária.' });
    return;
  }

  const idToken = authHeader.slice(7).trim();
  if (!idToken) {
    res.status(401).json({ error: 'Token de autenticação inválido.' });
    return;
  }

  try {
    const decoded = await getAuth().verifyIdToken(idToken);
    if (!decoded.email_verified || (decoded.email || '').toLowerCase() !== ADMIN_EMAIL) {
      res.status(403).json({ error: 'Acesso restrito ao administrador autorizado.' });
      return;
    }
    req.admin = {
      uid: decoded.uid,
      email: decoded.email || ADMIN_EMAIL,
    };
    next();
  } catch {
    res.status(401).json({ error: 'Sessão Firebase expirada ou inválida. Autentique-se novamente.' });
  }
}

// Multer storage & validation
const apkUpload = multer({
  storage: multer.diskStorage({
    destination: (_req, _file, cb) => cb(null, UPLOADS_APK_DIR),
    filename: (_req, file, cb) => {
      const safeBase = slugify(path.basename(file.originalname, path.extname(file.originalname))) || 'efron-tv-plus';
      cb(null, `${safeBase}-${Date.now()}.apk`);
    },
  }),
  limits: { fileSize: 150 * 1024 * 1024 },
  fileFilter: (_req, file, cb) => {
    const ext = path.extname(file.originalname).toLowerCase();
    const allowedMimes = [
      'application/vnd.android.package-archive',
      'application/octet-stream',
      'application/zip',
      'application/x-zip-compressed',
    ];
    if (ext !== '.apk' || !allowedMimes.includes(file.mimetype)) {
      cb(new Error('Apenas ficheiros .apk válidos são permitidos.'));
      return;
    }
    cb(null, true);
  },
});

const imageUpload = multer({
  storage: multer.diskStorage({
    destination: (_req, _file, cb) => cb(null, UPLOADS_IMG_DIR),
    filename: (_req, file, cb) => {
      const rawExt = path.extname(file.originalname).toLowerCase();
      const mimeMap: Record<string, string> = {
        'image/png': '.png',
        'image/webp': '.webp',
        'image/gif': '.gif',
        'image/avif': '.avif',
        'image/bmp': '.bmp',
        'image/x-ms-bmp': '.bmp',
        'image/heic': '.heic',
        'image/heif': '.heif',
        'image/x-icon': '.ico',
        'image/vnd.microsoft.icon': '.ico',
      };
      const mimeExt = mimeMap[file.mimetype] || '.jpg';
      const allowedExts = ['.jpg', '.jpeg', '.jfif', '.png', '.webp', '.gif', '.avif', '.bmp', '.heic', '.heif', '.ico'];
      const ext = allowedExts.includes(rawExt) ? rawExt : mimeExt;
      const safeBase = slugify(path.basename(file.originalname, rawExt)) || 'galeria';
      cb(null, `${safeBase}-${Date.now()}${ext}`);
    },
  }),
  limits: { fileSize: 25 * 1024 * 1024 },
  fileFilter: (_req, file, cb) => {
    const ext = path.extname(file.originalname).toLowerCase();
    const allowedExts = ['', '.jpg', '.jpeg', '.jfif', '.png', '.webp', '.gif', '.avif', '.bmp', '.heic', '.heif', '.ico'];
    if (file.mimetype === 'image/svg+xml' || ext === '.svg') {
      cb(new Error('Formato SVG não é permitido por segurança. Utilize PNG, JPG, WebP ou GIF.'));
      return;
    }
    const mimeOk =
      !file.mimetype ||
      file.mimetype === 'application/octet-stream' ||
      file.mimetype.startsWith('image/');
    if (!allowedExts.includes(ext) || !mimeOk) {
      cb(new Error('Selecione um ficheiro de imagem válido (JPG, PNG, WebP, GIF, AVIF ou ICO até 25MB).'));
      return;
    }
    cb(null, true);
  },
});

function verifyFileMagicBytes(filePath: string, kind: 'apk' | 'image'): boolean {
  try {
    const fd = fs.openSync(filePath, 'r');
    const buf = Buffer.alloc(12);
    fs.readSync(fd, buf, 0, 12, 0);
    fs.closeSync(fd);

    if (kind === 'apk') {
      return buf[0] === 0x50 && buf[1] === 0x4b && buf[2] === 0x03 && buf[3] === 0x04;
    }
    if (buf[0] === 0x89 && buf[1] === 0x50 && buf[2] === 0x4e && buf[3] === 0x47) return true;
    if (buf[0] === 0xff && buf[1] === 0xd8 && buf[2] === 0xff) return true;
    if (buf.subarray(0, 4).toString('ascii') === 'RIFF' && buf.subarray(8, 12).toString('ascii') === 'WEBP') return true;
    const head6 = buf.subarray(0, 6).toString('ascii');
    if (head6 === 'GIF87a' || head6 === 'GIF89a') return true;
    if (buf[0] === 0x42 && buf[1] === 0x4d) return true;
    if (buf[0] === 0x00 && buf[1] === 0x00 && buf[2] === 0x01 && buf[3] === 0x00) return true;
    if (buf.subarray(4, 8).toString('ascii') === 'ftyp') return true;
    return false;
  } catch {
    return false;
  }
}

function getBaseUrl(req: Request): string {
  if (process.env.APP_URL && process.env.APP_URL !== 'MY_APP_URL') {
    return process.env.APP_URL.replace(/\/+$/, '');
  }
  const proto = req.headers['x-forwarded-proto'] || req.protocol || 'https';
  const host = req.headers['x-forwarded-host'] || req.headers.host || 'localhost:3000';
  return `${proto}://${host}`;
}

async function startServer(): Promise<void> {
  const app = express();
  app.set('trust proxy', 1);
  app.use(express.json({ limit: '2mb' }));

  app.use(
    '/uploads/images',
    express.static(UPLOADS_IMG_DIR, {
      setHeaders: (res) => {
        res.setHeader('X-Content-Type-Options', 'nosniff');
      },
    })
  );
  app.use('/uploads', (_req, res) => {
    res.status(404).json({ error: 'Ficheiro não encontrado.' });
  });

  // Public APK file download endpoint (safe basename + path confinement)
  app.get('/api/public/apk/:filename', (req, res) => {
    const safeName = path.basename(req.params.filename || '');
    if (!safeName || !safeName.toLowerCase().endsWith('.apk')) {
      res.status(400).json({ error: 'Nome de ficheiro APK inválido.' });
      return;
    }
    const resolved = path.resolve(UPLOADS_APK_DIR, safeName);
    if (!resolved.startsWith(UPLOADS_APK_DIR + path.sep) || !fs.existsSync(resolved)) {
      res.status(404).json({ error: 'Ficheiro APK não encontrado no servidor.' });
      return;
    }
    const downloadAs = typeof req.query.name === 'string' && req.query.name.trim()
      ? `${slugify(req.query.name.trim()) || 'efron-tv-plus'}.apk`
      : safeName;
    res.download(resolved, downloadAs);
  });

  // SEO: robots.txt & sitemap.xml
  app.get('/robots.txt', (req, res) => {
    const baseUrl = getBaseUrl(req);
    res.type('text/plain').send(
      [
        'User-agent: *',
        'Allow: /',
        'Disallow: /admin',
        'Disallow: /api/admin',
        `Sitemap: ${baseUrl}/sitemap.xml`,
      ].join('\n')
    );
  });

  app.get('/sitemap.xml', (req, res) => {
    const baseUrl = getBaseUrl(req);
    const staticRoutes = ['/', '/novidades', '/atualizacoes', '/sorteios', '/vencedores', '/sobre', '/ajuda'];
    const urls = staticRoutes.map(
      (route) =>
        `  <url><loc>${baseUrl}${route}</loc><changefreq>daily</changefreq><priority>${route === '/' ? '1.0' : '0.8'}</priority></url>`
    );

    res.type('application/xml').send(
      `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${urls.join('\n')}\n</urlset>`
    );
  });

  // =========================================================================
  // PROTECTED ADMIN API ROUTES (VERIFIED VIA FIREBASE ID TOKEN)
  // =========================================================================
  app.use('/api/admin', verifyFirebaseAdmin);

  app.post('/api/admin/upload/apk', (req, res) => {
    apkUpload.single('file')(req, res, (err) => {
      if (err) {
        res.status(400).json({ error: err.message || 'Falha ao carregar APK.' });
        return;
      }
      if (!req.file) {
        res.status(400).json({ error: 'Nenhum ficheiro APK enviado.' });
        return;
      }
      if (!verifyFileMagicBytes(req.file.path, 'apk')) {
        fs.unlinkSync(req.file.path);
        res.status(400).json({ error: 'Assinatura de ficheiro APK inválida.' });
        return;
      }
      res.status(201).json({
        filename: req.file.filename,
        sizeBytes: req.file.size,
      });
    });
  });

  app.post('/api/admin/upload/image', (req, res) => {
    imageUpload.single('file')(req, res, (err) => {
      if (err) {
        res.status(400).json({ error: err.message || 'Falha ao carregar imagem.' });
        return;
      }
      if (!req.file) {
        res.status(400).json({ error: 'Nenhuma imagem enviada.' });
        return;
      }
      if (!verifyFileMagicBytes(req.file.path, 'image')) {
        fs.unlinkSync(req.file.path);
        res.status(400).json({ error: 'Formato de imagem inválido.' });
        return;
      }
      const url = `/uploads/images/${req.file.filename}`;
      res.status(201).json({ url, filename: req.file.filename, sizeBytes: req.file.size });
    });
  });

  app.get('/api/admin/gallery', (_req, res) => {
    fs.mkdirSync(UPLOADS_IMG_DIR, { recursive: true });
    const allowedExts = new Set(['.jpg', '.jpeg', '.jfif', '.png', '.webp', '.gif', '.avif', '.bmp', '.heic', '.heif', '.ico']);
    const entries = fs.readdirSync(UPLOADS_IMG_DIR, { withFileTypes: true });
    const images = entries
      .filter((entry) => entry.isFile() && allowedExts.has(path.extname(entry.name).toLowerCase()))
      .map((entry) => {
        const fullPath = path.resolve(UPLOADS_IMG_DIR, entry.name);
        const stat = fs.statSync(fullPath);
        return {
          filename: entry.name,
          url: `/uploads/images/${entry.name}`,
          sizeBytes: stat.size,
          createdAt: stat.mtime.toISOString(),
        };
      })
      .sort((a, b) => b.createdAt.localeCompare(a.createdAt));

    res.json({ images });
  });

  app.delete('/api/admin/gallery/:filename', (req, res) => {
    const safeName = path.basename(req.params.filename || '');
    if (!safeName) {
      res.status(400).json({ error: 'Nome de ficheiro inválido.' });
      return;
    }
    const resolved = path.resolve(UPLOADS_IMG_DIR, safeName);
    if (!resolved.startsWith(UPLOADS_IMG_DIR + path.sep) || !fs.existsSync(resolved)) {
      res.status(404).json({ error: 'Imagem não encontrada na galeria.' });
      return;
    }
    fs.unlinkSync(resolved);
    res.json({ ok: true });
  });

  // Server-side CSPRNG giveaway winner index selection
  app.post('/api/admin/draw-random', (req, res) => {
    const { giveawayId, totalEntries, winnerCount } = req.body ?? {};
    const total = Number(totalEntries);
    const count = Number(winnerCount);

    if (!Number.isInteger(total) || total <= 0 || !Number.isInteger(count) || count <= 0) {
      res.status(400).json({ error: 'Parâmetros inválidos para o sorteio.' });
      return;
    }

    const pickCount = Math.min(total, count, 100);
    const indices = Array.from({ length: total }, (_, idx) => idx);
    for (let i = indices.length - 1; i > 0; i--) {
      const j = crypto.randomInt(0, i + 1);
      [indices[i], indices[j]] = [indices[j], indices[i]];
    }

    const selectedIndices = indices.slice(0, pickCount);
    const drawnAt = new Date().toISOString();
    const auditSeedHash = crypto
      .createHash('sha256')
      .update(
        JSON.stringify({
          giveawayId: String(giveawayId || ''),
          totalEntries: total,
          selectedIndices,
          entropy: crypto.randomBytes(16).toString('hex'),
          drawnAt,
        })
      )
      .digest('hex')
      .slice(0, 24);

    res.json({
      selectedIndices,
      drawnAt,
      auditSeedHash,
    });
  });

  // =========================================================================
  // VITE / STATIC SERVING
  // =========================================================================
  const isProd = process.env.NODE_ENV === 'production';
  if (!isProd) {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distDir = path.resolve(process.cwd(), 'dist');
    app.use(express.static(distDir));
    app.get('*', (_req, res) => {
      res.sendFile(path.join(distDir, 'index.html'));
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`efRon TV+ server running on http://0.0.0.0:${PORT}`);
  });
}

startServer().catch((err) => {
  console.error('Failed to start efRon TV+ server:', err);
  process.exit(1);
});
