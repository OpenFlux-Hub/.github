import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const ROOT_DIR = path.resolve(__dirname, '..');
const PROFILE_DIR = path.join(ROOT_DIR, 'profile');
const AVATARS_DIR = path.join(PROFILE_DIR, 'avatars');
const README_PATH = path.join(PROFILE_DIR, 'README.md');
const JSON_PATH = path.join(PROFILE_DIR, 'org-contributors.json');
const WALL_SVG_PATH = path.join(PROFILE_DIR, 'org-contributors.svg');

const ORG = (process.env.GITHUB_ORG || 'OpenFlux-Hub').trim();
const TOKEN = (process.env.GITHUB_TOKEN || '').trim();
const API_BASE = 'https://api.github.com';
const AVATAR_SIZE = 64;
const AVATAR_GAP = 8;
const WALL_PADDING = 4;
const WALL_MAX_COLS = 12;
const README_MAX_PER_LINE = 10;
const RAW_AVATAR_BASE = `https://raw.githubusercontent.com/${ORG}/.github/main/profile/avatars`;

const START_MARKER = '<!-- ORG-CONTRIBUTORS:START -->';
const END_MARKER = '<!-- ORG-CONTRIBUTORS:END -->';

const BOT_LOGIN_RE = /\[bot\]$/i;
const BOT_PREFIX_RE = /^(dependabot|github-actions|renovate)/i;

function getHeaders() {
  const headers = {
    Accept: 'application/vnd.github+json',
    'User-Agent': `${ORG}-org-contributors-bot/1.0`,
    'X-GitHub-Api-Version': '2022-11-28',
  };
  if (TOKEN) {
    headers.Authorization = `Bearer ${TOKEN}`;
  }
  return headers;
}

function escapeXml(value) {
  return String(value ?? '')
    .replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;')
    .replaceAll('"', '&quot;')
    .replaceAll("'", '&apos;');
}

function safeFileSlug(login) {
  return String(login)
    .toLowerCase()
    .replace(/[^a-z0-9._-]/g, '-');
}

function isBotAccount(item) {
  if (!item || typeof item !== 'object') return true;
  const login = typeof item.login === 'string' ? item.login.trim() : '';
  if (!login) return true;
  return item.type === 'Bot' || BOT_LOGIN_RE.test(login) || BOT_PREFIX_RE.test(login);
}

function withAvatarSize(rawUrl, size) {
  if (typeof rawUrl !== 'string' || !/^https:\/\//i.test(rawUrl.trim())) return '';
  try {
    const parsed = new URL(rawUrl.trim());
    if (parsed.hostname.toLowerCase() === 'avatars.githubusercontent.com') {
      parsed.searchParams.set('s', String(size));
      return parsed.toString();
    }
    return parsed.toString();
  } catch {
    return '';
  }
}

async function fetchJson(url, { allowEmpty = false } = {}) {
  const res = await fetch(url, { headers: getHeaders() });
  if (allowEmpty && (res.status === 204 || res.status === 404)) {
    return [];
  }
  if (!res.ok) {
    const body = await res.text().catch(() => '');
    throw new Error(`GitHub API ${res.status} for ${url}: ${body.slice(0, 300)}`);
  }
  const text = await res.text();
  if (!text.trim()) return [];
  return JSON.parse(text);
}

async function fetchAllPages(urlBuilder, { allowEmpty = false } = {}) {
  const items = [];
  for (let page = 1; page <= 20; page += 1) {
    const batch = await fetchJson(urlBuilder(page), { allowEmpty });
    if (!Array.isArray(batch) || batch.length === 0) break;
    items.push(...batch);
    if (batch.length < 100) break;
  }
  return items;
}

async function fetchAvatarDataUri(avatarUrl) {
  const targetUrl = withAvatarSize(avatarUrl, 128);
  if (!targetUrl) {
    throw new Error(`Invalid avatar URL: ${avatarUrl}`);
  }
  const res = await fetch(targetUrl, {
    headers: { 'User-Agent': `${ORG}-org-contributors-bot/1.0` },
  });
  if (!res.ok) {
    throw new Error(`Failed to fetch avatar ${targetUrl}: HTTP ${res.status}`);
  }
  const contentTypeRaw = res.headers.get('content-type') || 'image/png';
  const mime = contentTypeRaw.split(';')[0].trim().toLowerCase();
  if (!mime.startsWith('image/')) {
    throw new Error(`Unexpected avatar content-type "${contentTypeRaw}" for ${targetUrl}`);
  }
  const buf = Buffer.from(await res.arrayBuffer());
  if (buf.length === 0) {
    throw new Error(`Empty avatar response for ${targetUrl}`);
  }
  return `data:${mime};base64,${buf.toString('base64')}`;
}

function buildSingleAvatarSvg(contributor, dataUri) {
  const title = `@${contributor.login} (${contributor.contributions} commits, ${contributor.repoCount} repos)`;
  return [
    `<svg xmlns="http://www.w3.org/2000/svg" width="${AVATAR_SIZE}" height="${AVATAR_SIZE}" viewBox="0 0 ${AVATAR_SIZE} ${AVATAR_SIZE}" role="img" aria-label="${escapeXml(title)}">`,
    `  <title>${escapeXml(title)}</title>`,
    `  <defs>`,
    `    <clipPath id="c">`,
    `      <circle cx="32" cy="32" r="30" />`,
    `    </clipPath>`,
    `  </defs>`,
    `  <image clip-path="url(#c)" x="2" y="2" width="60" height="60" preserveAspectRatio="xMidYMid slice" href="${dataUri}" />`,
    `  <circle cx="32" cy="32" r="30" fill="none" stroke="rgba(128,128,128,0.28)" stroke-width="1.5" />`,
    `</svg>`,
    '',
  ].join('\n');
}

function buildWallSvg(contributors, dataUriMap) {
  const count = Math.max(1, contributors.length);
  const cols = Math.min(WALL_MAX_COLS, count);
  const rows = Math.ceil(count / WALL_MAX_COLS);
  const width = cols * AVATAR_SIZE + (cols - 1) * AVATAR_GAP + WALL_PADDING * 2;
  const height = rows * AVATAR_SIZE + (rows - 1) * AVATAR_GAP + WALL_PADDING * 2;

  const clipDefs = contributors.map(
    (_, i) => `    <clipPath id="clip-${i}"><circle cx="32" cy="32" r="30" /></clipPath>`
  );

  const items = contributors.map((c, i) => {
    const col = i % WALL_MAX_COLS;
    const row = Math.floor(i / WALL_MAX_COLS);
    const x = WALL_PADDING + col * (AVATAR_SIZE + AVATAR_GAP);
    const y = WALL_PADDING + row * (AVATAR_SIZE + AVATAR_GAP);
    const title = `@${c.login}`;
    const dataUri = dataUriMap.get(c.login.toLowerCase());
    return [
      `  <g transform="translate(${x},${y})">`,
      `    <title>${escapeXml(title)}</title>`,
      `    <image clip-path="url(#clip-${i})" x="2" y="2" width="60" height="60" preserveAspectRatio="xMidYMid slice" href="${dataUri}" />`,
      `    <circle cx="32" cy="32" r="30" fill="none" stroke="rgba(128,128,128,0.28)" stroke-width="1.5" />`,
      `  </g>`,
    ].join('\n');
  });

  return [
    `<svg xmlns="http://www.w3.org/2000/svg" width="${width}" height="${height}" viewBox="0 0 ${width} ${height}" role="img" aria-label="${escapeXml(`${ORG} Organization Contributors`)}">`,
    `  <title>${escapeXml(`${ORG} Organization Contributors`)}</title>`,
    `  <defs>`,
    ...clipDefs,
    `  </defs>`,
    ...items,
    `</svg>`,
    '',
  ].join('\n');
}

function buildReadmeBlock(contributors) {
  const lines = ['<div align="center">'];
  for (let i = 0; i < contributors.length; i += README_MAX_PER_LINE) {
    const row = contributors.slice(i, i + README_MAX_PER_LINE);
    const tags = row.map((c) => {
      const slug = safeFileSlug(c.login);
      const tooltip = `@${c.login} · ${c.contributions} 次提交 · ${c.repoCount} 个仓库`;
      return `<a href="${escapeXml(c.htmlUrl)}" title="${escapeXml(tooltip)}" target="_blank" rel="noopener noreferrer"><img src="${RAW_AVATAR_BASE}/${slug}.svg" width="56" height="56" alt="${escapeXml(`@${c.login}`)}" /></a>`;
    });
    lines.push(`  ${tags.join('&nbsp;')}`);
    if (i + README_MAX_PER_LINE < contributors.length) {
      lines.push('  <br/>');
    }
  }
  lines.push('</div>');
  return lines.join('\n');
}

function stableJsonPayload(payload) {
  return JSON.stringify({
    schemaVersion: payload.schemaVersion,
    org: payload.org,
    scope: payload.scope,
    repoCount: payload.repoCount,
    totalCount: payload.totalCount,
    contributors: payload.contributors,
  });
}

async function main() {
  console.log(`Fetching public repositories for org: ${ORG}`);
  const rawRepos = await fetchAllPages(
    (page) => `${API_BASE}/orgs/${encodeURIComponent(ORG)}/repos?type=public&per_page=100&page=${page}`
  );
  const repos = rawRepos.filter(
    (r) => r && typeof r === 'object' && !r.fork && (r.size == null || r.size > 0) && typeof r.name === 'string' && r.name.trim()
  );
  console.log(`Found ${repos.length} active non-fork public repositories.`);

  const byLogin = new Map();
  for (const repo of repos) {
    const repoName = repo.name.trim();
    const list = await fetchAllPages(
      (page) => `${API_BASE}/repos/${encodeURIComponent(ORG)}/${encodeURIComponent(repoName)}/contributors?per_page=100&page=${page}`,
      { allowEmpty: true }
    );
    for (const item of list) {
      if (isBotAccount(item)) continue;
      const login = item.login.trim();
      const key = login.toLowerCase();
      const id = item.id != null ? String(item.id) : key;
      const contributions = Math.max(0, Number.parseInt(item.contributions, 10) || 0);
      const htmlUrl =
        typeof item.html_url === 'string' && /^https:\/\//i.test(item.html_url.trim())
          ? item.html_url.trim()
          : `https://github.com/${encodeURIComponent(login)}`;
      const fallbackAvatar = /^\d+$/.test(id) ? `https://avatars.githubusercontent.com/u/${id}?s=80` : '';
      const avatarUrl = withAvatarSize(item.avatar_url || fallbackAvatar, 80) || fallbackAvatar;

      if (!byLogin.has(key)) {
        byLogin.set(key, {
          id,
          login,
          avatarUrl,
          htmlUrl,
          contributions,
          repos: [repoName],
          repoCount: 1,
        });
      } else {
        const existing = byLogin.get(key);
        existing.contributions += contributions;
        if (!existing.avatarUrl && avatarUrl) existing.avatarUrl = avatarUrl;
        if (!existing.htmlUrl && htmlUrl) existing.htmlUrl = htmlUrl;
        if (!existing.repos.includes(repoName)) {
          existing.repos.push(repoName);
          existing.repos.sort((a, b) => a.localeCompare(b));
          existing.repoCount = existing.repos.length;
        }
      }
    }
  }

  const contributors = Array.from(byLogin.values()).sort(
    (a, b) =>
      b.contributions - a.contributions ||
      b.repoCount - a.repoCount ||
      a.login.localeCompare(b.login)
  );
  console.log(`Aggregated ${contributors.length} unique human contributors.`);
  if (contributors.length === 0) {
    throw new Error('No contributors found; aborting to avoid overwriting existing profile artifacts.');
  }

  fs.mkdirSync(AVATARS_DIR, { recursive: true });
  const dataUriMap = new Map();
  const expectedAvatarFiles = new Set();

  for (const c of contributors) {
    const slug = safeFileSlug(c.login);
    const filename = `${slug}.svg`;
    expectedAvatarFiles.add(filename);
    const dataUri = await fetchAvatarDataUri(c.avatarUrl);
    dataUriMap.set(c.login.toLowerCase(), dataUri);
    const avatarSvg = buildSingleAvatarSvg(c, dataUri);
    const avatarFilePath = path.join(AVATARS_DIR, filename);
    if (!fs.existsSync(avatarFilePath) || fs.readFileSync(avatarFilePath, 'utf8') !== avatarSvg) {
      fs.writeFileSync(avatarFilePath, avatarSvg, 'utf8');
    }
  }

  for (const existingFile of fs.readdirSync(AVATARS_DIR)) {
    if (existingFile.endsWith('.svg') && !expectedAvatarFiles.has(existingFile)) {
      fs.unlinkSync(path.join(AVATARS_DIR, existingFile));
    }
  }

  const wallSvg = buildWallSvg(contributors, dataUriMap);
  if (!fs.existsSync(WALL_SVG_PATH) || fs.readFileSync(WALL_SVG_PATH, 'utf8') !== wallSvg) {
    fs.writeFileSync(WALL_SVG_PATH, wallSvg, 'utf8');
  }

  const nextJsonPayload = {
    schemaVersion: 2,
    org: ORG,
    scope: 'org',
    repoCount: repos.length,
    totalCount: contributors.length,
    updatedAt: new Date().toISOString(),
    contributors,
  };

  let shouldWriteJson = true;
  if (fs.existsSync(JSON_PATH)) {
    try {
      const currentPayload = JSON.parse(fs.readFileSync(JSON_PATH, 'utf8'));
      if (stableJsonPayload(currentPayload) === stableJsonPayload(nextJsonPayload)) {
        shouldWriteJson = false;
      }
    } catch {
      shouldWriteJson = true;
    }
  }
  if (shouldWriteJson) {
    fs.writeFileSync(JSON_PATH, `${JSON.stringify(nextJsonPayload, null, 2)}\n`, 'utf8');
  }

  if (fs.existsSync(README_PATH)) {
    const readme = fs.readFileSync(README_PATH, 'utf8');
    const startIdx = readme.indexOf(START_MARKER);
    const endIdx = readme.indexOf(END_MARKER);
    if (startIdx === -1 || endIdx === -1 || endIdx < startIdx) {
      throw new Error(`Missing ${START_MARKER} / ${END_MARKER} markers in profile/README.md`);
    }
    const replacement = `${START_MARKER}\n${buildReadmeBlock(contributors)}\n${END_MARKER}`;
    const updatedReadme = `${readme.slice(0, startIdx)}${replacement}${readme.slice(endIdx + END_MARKER.length)}`;
    if (updatedReadme !== readme) {
      fs.writeFileSync(README_PATH, updatedReadme, 'utf8');
    }
  }

  console.log('Done updating org contributor artifacts.');
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
