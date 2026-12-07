import http from 'node:http';
import fs from 'node:fs';
import path from 'node:path';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { createApp } from '../src/app.ts';
import { probePlayableHlsStream } from '../src/services/hlsMonitor.ts';

let apiServer: http.Server;
let apiBaseUrl = '';
let hlsMockServer: http.Server;
let hlsMockBaseUrl = '';

beforeAll(async () => {
  hlsMockServer = http.createServer((req, res) => {
    if (req.url === '/html-200') {
      res.writeHead(200, { 'Content-Type': 'text/html' });
      res.end('<html><body>200 OK but NOT HLS</body></html>');
      return;
    }
    if (req.url === '/master.m3u8') {
      res.writeHead(200, { 'Content-Type': 'application/vnd.apple.mpegurl' });
      res.end(
        '#EXTM3U\n#EXT-X-STREAM-INF:BANDWIDTH=1280000,RESOLUTION=1280x720\n/variant.m3u8\n'
      );
      return;
    }
    if (req.url === '/variant.m3u8') {
      res.writeHead(200, { 'Content-Type': 'application/vnd.apple.mpegurl' });
      res.end(
        '#EXTM3U\n#EXT-X-TARGETDURATION:6\n#EXTINF:6.0,\n/seg0.ts\n#EXT-X-ENDLIST\n'
      );
      return;
    }
    if (req.url === '/seg0.ts') {
      res.writeHead(200, { 'Content-Type': 'video/mp2t' });
      res.end(Buffer.from([0x47, 0x40, 0x00, 0x10]));
      return;
    }
    res.writeHead(404);
    res.end('Not Found');
  });

  await new Promise<void>((resolve) => {
    hlsMockServer.listen(0, '127.0.0.1', () => {
      const addr = hlsMockServer.address() as any;
      hlsMockBaseUrl = `http://127.0.0.1:${addr.port}`;
      resolve();
    });
  });

  const app = await createApp({ mountFrontend: false });
  await new Promise<void>((resolve) => {
    apiServer = app.listen(0, '127.0.0.1', () => {
      const addr = apiServer.address() as any;
      apiBaseUrl = `http://127.0.0.1:${addr.port}`;
      resolve();
    });
  });
});

afterAll(async () => {
  await new Promise<void>((resolve) => apiServer?.close(() => resolve()));
  await new Promise<void>((resolve) => hlsMockServer?.close(() => resolve()));
});

describe('1. Playable HLS Verification Engine', () => {
  it('rejects HTTP 200 HTML payload as unplayable offline stream', async () => {
    const result = await probePlayableHlsStream(`${hlsMockBaseUrl}/html-200`);
    expect(result.httpStatus).toBe(200);
    expect(result.isPlayable).toBe(false);
    expect(result.healthStatus).toBe('offline');
  });

  it('verifies valid master -> variant -> segment HLS manifest as healthy', async () => {
    const result = await probePlayableHlsStream(`${hlsMockBaseUrl}/master.m3u8`);
    expect(result.isPlayable).toBe(true);
    expect(result.healthStatus).toBe('healthy');
    expect(result.playlistInfo.type).toBe('master');
    expect(result.playlistInfo.variantVerified).toBe(true);
    expect(result.responseTimeMs).toBeGreaterThanOrEqual(0);
  });

  it('marks 404 manifest URL as offline', async () => {
    const result = await probePlayableHlsStream(`${hlsMockBaseUrl}/missing.m3u8`);
    expect(result.isPlayable).toBe(false);
    expect(result.healthStatus).toBe('offline');
  });
});

describe('2. Catalog, Packages & Unlimited Streams API', () => {
  it('responds healthy on /api/health', async () => {
    const res = await fetch(`${apiBaseUrl}/api/health`);
    expect(res.status).toBe(200);
    const data = await res.json();
    expect(data.status).toBe('ok');
    expect(data.database?.connected).toBe(true);
    expect(typeof data.database?.latencyMs).toBe('number');
  });

  it('serves exact 4 initial subscription packages', async () => {
    const res = await fetch(`${apiBaseUrl}/api/packages`);
    expect(res.status).toBe(200);
    const data = await res.json();
    expect(data.packages.length).toBe(4);
    expect(data.packages.map((p: any) => p.slug)).toEqual([
      'free-access',
      'starter',
      'premium',
      'ultimate',
    ]);
    expect(
      data.packages.map((p: any) => ({
        slug: p.slug,
        priceCents: p.priceCents,
        durationDays: p.durationDays,
        maxDevices: p.maxDevices,
      }))
    ).toEqual([
      { slug: 'free-access', priceCents: 0, durationDays: 15, maxDevices: 1 },
      { slug: 'starter', priceCents: 6000, durationDays: 90, maxDevices: 2 },
      { slug: 'premium', priceCents: 10000, durationDays: 180, maxDevices: 3 },
      { slug: 'ultimate', priceCents: 16000, durationDays: 365, maxDevices: 4 },
    ]);
  });

  it('supports multiple HLS stream URLs on Live TV channels', async () => {
    const res = await fetch(`${apiBaseUrl}/api/channels`);
    expect(res.status).toBe(200);
    const data = await res.json();
    const bbcNews = data.channels.find((c: any) => c.slug === 'bbc-news');
    expect(bbcNews).toBeDefined();
    expect(bbcNews.streams.length).toBeGreaterThanOrEqual(5);
    const starJalsha = data.channels.find((c: any) => c.slug === 'star-jalsha');
    expect(starJalsha?.streams?.[0]?.streamUrl).toBe('https://tvsen3.aynaott.com/B54Pv4YLa/index.m3u8');
  });

  it('searches across channels and VOD catalog with case-insensitive, partial, multi-field, whitespace, and paginated support', async () => {
    // 1. Uppercase, lowercase, mixed-case, and leading/trailing whitespace yield identical results
    const channelQueries = ['star jalsha', 'STAR JALSHA', 'StAr JaLsHa', '  Star Jalsha  '];
    const channelCounts: number[] = [];
    for (const q of channelQueries) {
      const res = await fetch(`${apiBaseUrl}/api/search?q=${encodeURIComponent(q)}`);
      expect(res.status).toBe(200);
      const data = await res.json();
      expect(data.channels.some((c: any) => c.slug === 'star-jalsha')).toBe(true);
      channelCounts.push(data.channels.length);
    }
    expect(new Set(channelCounts).size).toBe(1);

    // 2. Partial substring & middle-word match on both Live TV channels and VOD dramas
    const partialRes = await fetch(`${apiBaseUrl}/api/search?q=Jalsh`);
    expect(partialRes.status).toBe(200);
    const partialData = await partialRes.json();
    expect(partialData.channels.some((c: any) => c.slug === 'star-jalsha')).toBe(true);

    const middleWordVod = await fetch(`${apiBaseUrl}/api/search?q=${encodeURIComponent('Double Bou')}`);
    expect(middleWordVod.status).toBe(200);
    const middleWordData = await middleWordVod.json();
    expect(middleWordData.drama.some((d: any) => d.slug === 'ajmol-khaner-double-bou')).toBe(true);

    // 3. Multi-word out-of-order / across-fields & category search
    const categoryRes = await fetch(`${apiBaseUrl}/api/search?q=${encodeURIComponent('Sports Channels')}`);
    expect(categoryRes.status).toBe(200);
    const categoryData = await categoryRes.json();
    expect(categoryData.channels.length).toBeGreaterThan(0);

    const channelFilterRes = await fetch(
      `${apiBaseUrl}/api/channels?search=${encodeURIComponent('  t sports  ')}&page=1&limit=5`
    );
    expect(channelFilterRes.status).toBe(200);
    const channelFilterData = await channelFilterRes.json();
    expect(channelFilterData.channels.some((c: any) => c.slug === 't-sports-hd')).toBe(true);

    // 4. Search with no matching results
    const emptyRes = await fetch(`${apiBaseUrl}/api/search?q=__nonexistent_query_xyz_999__`);
    expect(emptyRes.status).toBe(200);
    const emptyData = await emptyRes.json();
    expect(emptyData.total).toBe(0);
    expect(emptyData.channels).toEqual([]);
    expect(emptyData.drama).toEqual([]);

    // 5. Search with pagination
    const page1Res = await fetch(`${apiBaseUrl}/api/search?q=Bangla&page=1&limit=5`);
    const page2Res = await fetch(`${apiBaseUrl}/api/search?q=Bangla&page=2&limit=5`);
    expect(page1Res.status).toBe(200);
    expect(page2Res.status).toBe(200);
    const page1 = await page1Res.json();
    const page2 = await page2Res.json();
    expect(page1.pagination.page).toBe(1);
    expect(page1.pagination.limit).toBe(5);
    expect(page1.pagination.total).toBeGreaterThan(10);
    expect(page2.pagination.page).toBe(2);

    const p1Ids = [
      ...page1.channels.map((x: any) => `ch:${x.id}`),
      ...page1.drama.map((x: any) => `vo:${x.id}`),
    ];
    const p2Ids = [
      ...page2.channels.map((x: any) => `ch:${x.id}`),
      ...page2.drama.map((x: any) => `vo:${x.id}`),
    ];
    expect(p1Ids.length).toBe(5);
    expect(p2Ids.length).toBe(5);
    expect(p1Ids.some((id) => p2Ids.includes(id))).toBe(false);
  });
});

describe('3. Auth, Trial Abuse Prevention, Wallet & Subscriptions', () => {
  const uniqueSuffix = Date.now();
  const fp = `test_fp_${uniqueSuffix}`;
  let userToken = '';

  it('registers a user, activates 15-day free trial, and blocks duplicate trial on same device', async () => {
    const reg1 = await fetch(`${apiBaseUrl}/api/auth/register`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        fullName: 'Test Streamer',
        email: `tester_${uniqueSuffix}@velostream.test`,
        password: 'Password123!',
        deviceFingerprint: fp,
        activateFreeTrial: true,
      }),
    });
    expect(reg1.status).toBe(201);
    const data1 = await reg1.json();
    expect(data1.activatedTrial).toBe(true);
    userToken = data1.token;

    if (data1.emailVerification?.verificationToken) {
      const verifyRes = await fetch(`${apiBaseUrl}/api/auth/verify-email/confirm`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ token: data1.emailVerification.verificationToken }),
      });
      expect(verifyRes.status).toBe(200);
    }

    const reg2 = await fetch(`${apiBaseUrl}/api/auth/register`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        fullName: 'Abuse Account',
        email: `abuse_${uniqueSuffix}@velostream.test`,
        password: 'Password123!',
        deviceFingerprint: fp,
        activateFreeTrial: true,
      }),
    });
    expect(reg2.status).toBe(201);
    const data2 = await reg2.json();
    expect(data2.activatedTrial).toBe(false);
    expect(data2.trialWarning).toBeTruthy();

    const loginRes = await fetch(`${apiBaseUrl}/api/auth/login`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'X-Forwarded-Proto': 'https',
      },
      body: JSON.stringify({
        identifier: `tester_${uniqueSuffix}@velostream.test`,
        password: 'Password123!',
        deviceFingerprint: fp,
      }),
    });
    expect(loginRes.status).toBe(200);
    const setCookieHeader = loginRes.headers.get('set-cookie') || '';
    expect(setCookieHeader).toContain('SameSite=None');
    expect(setCookieHeader).toContain('Secure');
    const loginData = await loginRes.json();
    expect(loginData.token).toBeTruthy();

    const meRes = await fetch(`${apiBaseUrl}/api/auth/me`, {
      headers: { Authorization: `Bearer ${loginData.token}` },
    });
    expect(meRes.status).toBe(200);
    const meData = await meRes.json();
    expect(meData.user.email).toBe(`tester_${uniqueSuffix}@velostream.test`);
  });

  it('prevents duplicate wallet topup transactions and executes atomic package purchase', async () => {
    const refKey = `ref_${uniqueSuffix}`;
    const topup1 = await fetch(`${apiBaseUrl}/api/wallet/topup`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${userToken}`,
      },
      body: JSON.stringify({ amountCents: 10000, referenceKey: refKey }),
    });
    expect(topup1.status).toBe(201);

    const topupDup = await fetch(`${apiBaseUrl}/api/wallet/topup`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${userToken}`,
      },
      body: JSON.stringify({ amountCents: 10000, referenceKey: refKey }),
    });
    expect(topupDup.status).toBe(409);

    const pkgsRes = await fetch(`${apiBaseUrl}/api/packages`);
    const { packages } = await pkgsRes.json();
    const starter = packages.find((p: any) => p.slug === 'starter');

    const subRes = await fetch(`${apiBaseUrl}/api/subscriptions/subscribe`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${userToken}`,
      },
      body: JSON.stringify({ packageId: starter.id, paymentMethod: 'wallet' }),
    });
    expect(subRes.status).toBe(201);

    const dashRes = await fetch(`${apiBaseUrl}/api/user/dashboard`, {
      headers: { Authorization: `Bearer ${userToken}` },
    });
    const dash = await dashRes.json();
    expect(dash.wallet.balanceCents).toBe(10000 - starter.priceCents);
    expect(dash.activeSubscription.package.slug).toBe('starter');
  });

  it('blocks standard users from Admin endpoints and allows Admin operations with cache invalidation', async () => {
    const denied = await fetch(`${apiBaseUrl}/api/admin/overview`, {
      headers: { Authorization: `Bearer ${userToken}` },
    });
    expect(denied.status).toBe(403);

    const adminLogin = await fetch(`${apiBaseUrl}/api/auth/login`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        identifier: 'admin@velostream.tv',
        password: 'VeloAdmin!2026',
      }),
    });
    expect(adminLogin.status).toBe(200);
    const { token: adminToken } = await adminLogin.json();

    const overview = await fetch(`${apiBaseUrl}/api/admin/overview`, {
      headers: { Authorization: `Bearer ${adminToken}` },
    });
    expect(overview.status).toBe(200);

    // Admin User Create & Safe Delete
    const createdEmail = `staff_${uniqueSuffix}@vexora.test`;
    const createStaffRes = await fetch(`${apiBaseUrl}/api/admin/users`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${adminToken}`,
      },
      body: JSON.stringify({
        fullName: 'Automated Staff',
        email: createdEmail,
        password: 'StaffPassword123!',
        role: 'editor',
        status: 'active',
        emailVerified: true,
      }),
    });
    expect(createStaffRes.status).toBe(201);
    const { user: createdStaff } = await createStaffRes.json();
    expect(createdStaff.role).toBe('editor');

    // Admin User Edit (data + newPassword) & Safe Delete
    const editedEmail = `staff_edited_${uniqueSuffix}@vexora.test`;
    const editStaffRes = await fetch(`${apiBaseUrl}/api/admin/users/${createdStaff.id}`, {
      method: 'PATCH',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${adminToken}`,
      },
      body: JSON.stringify({
        fullName: `RenamedStaff_${uniqueSuffix}`,
        email: editedEmail,
        phone: `+88017${String(uniqueSuffix).slice(-8)}`,
        newPassword: 'UpdatedUserPass!99',
        role: 'admin',
      }),
    });
    expect(editStaffRes.status).toBe(200);
    const editedBody = await editStaffRes.json();
    expect(editedBody.user.fullName).toBe(`RenamedStaff_${uniqueSuffix}`);
    expect(editedBody.user.email).toBe(editedEmail);
    expect(editedBody.user.passwordHash).toBeUndefined();

    // User/Staff logs in with new email + new password
    const editedLoginRes = await fetch(`${apiBaseUrl}/api/auth/login`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        identifier: editedEmail,
        password: 'UpdatedUserPass!99',
      }),
    });
    expect(editedLoginRes.status).toBe(200);
    const { token: tempAdminToken } = await editedLoginRes.json();

    // Admin Settings: wrong currentPassword rejected (401), correct currentPassword updates username & email
    const badProfileRes = await fetch(`${apiBaseUrl}/api/auth/admin/profile`, {
      method: 'PATCH',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${tempAdminToken}`,
      },
      body: JSON.stringify({
        fullName: `newadmin_${uniqueSuffix}`,
        currentPassword: 'WrongPassword123',
      }),
    });
    expect(badProfileRes.status).toBe(401);

    const updatedUsername = `super_mgr_${uniqueSuffix}`;
    const updatedAdminEmail = `mgr_${uniqueSuffix}@vexora.test`;
    const okProfileRes = await fetch(`${apiBaseUrl}/api/auth/admin/profile`, {
      method: 'PATCH',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${tempAdminToken}`,
      },
      body: JSON.stringify({
        fullName: updatedUsername,
        email: updatedAdminEmail,
        currentPassword: 'UpdatedUserPass!99',
      }),
    });
    expect(okProfileRes.status).toBe(200);
    const okProfileData = await okProfileRes.json();
    expect(okProfileData.user.fullName).toBe(updatedUsername);
    expect(okProfileData.user.email).toBe(updatedAdminEmail);

    // Admin Change Password
    const chgPassRes = await fetch(`${apiBaseUrl}/api/auth/admin/change-password`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${tempAdminToken}`,
      },
      body: JSON.stringify({
        currentPassword: 'UpdatedUserPass!99',
        newPassword: 'FinalAdminPass!2026',
      }),
    });
    expect(chgPassRes.status).toBe(200);

    // Admin logs in using UPDATED username + UPDATED password
    const reloginByUsername = await fetch(`${apiBaseUrl}/api/auth/admin/login`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        identifier: updatedUsername,
        password: 'FinalAdminPass!2026',
      }),
    });
    expect(reloginByUsername.status).toBe(200);

    const delStaffRes = await fetch(`${apiBaseUrl}/api/admin/users/${createdStaff.id}`, {
      method: 'DELETE',
      headers: { Authorization: `Bearer ${adminToken}` },
    });
    expect(delStaffRes.status).toBe(200);
  });

  it('returns VOD drama details with stream URL and related items', async () => {
    const listRes = await fetch(`${apiBaseUrl}/api/contents?type=drama`);
    expect(listRes.status).toBe(200);
    const listData = await listRes.json();
    expect(listData.items.length).toBeGreaterThan(0);

    const firstSlug = listData.items[0].slug;
    const detailRes = await fetch(`${apiBaseUrl}/api/contents/${firstSlug}`);
    expect(detailRes.status).toBe(200);
    const detail = await detailRes.json();
    expect(detail.content.slug).toBe(firstSlug);
    expect(detail.content.hlsUrl).toBeTruthy();
    expect(Array.isArray(detail.seasons)).toBe(true);
    expect(Array.isArray(detail.related)).toBe(true);
  });
});

describe('4. Language Policy Check', () => {
  it('contains zero Bangla Unicode characters anywhere in frontend/src, backend/src, or database', () => {
    const banglaRegex = /[\u0980-\u09FF]/;
    const walk = (dir: string) => {
      if (!fs.existsSync(dir)) return;
      for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
        const full = path.join(dir, entry.name);
        if (entry.isDirectory()) walk(full);
        else if (/\.(ts|tsx|css|html)$/.test(entry.name)) {
          const text = fs.readFileSync(full, 'utf8');
          expect(banglaRegex.test(text)).toBe(false);
        }
      }
    };
    walk(path.resolve(process.cwd(), 'frontend', 'src'));
    walk(path.resolve(process.cwd(), 'backend', 'src'));
    walk(path.resolve(process.cwd(), 'database'));
  });
});

describe('5. Homepage Layout, Page Hero Sliders & Strict Live TV Categories', () => {
  it('serves the requested /api/home categories in exact order with zero duplicate content across sections', async () => {
    const res = await fetch(`${apiBaseUrl}/api/home`);
    expect(res.status).toBe(200);
    const data = await res.json();

    expect(Array.isArray(data.heroSlides)).toBe(true);
    expect(data.heroSlides.length).toBeGreaterThan(0);
    expect(Array.isArray(data.sections)).toBe(true);

    expect(data.sections.map((s: any) => s.title)).toEqual([
      'Latest Content',
      'Bangla Drama',
      'Trending Movies',
      'Horror & Suspense',
      'Anime Movies',
      'Classic Cinema',
      'Kids & Family',
      'Recommended For You',
    ]);

    const populatedTitles = new Set([
      'Latest Content',
      'Bangla Drama',
      'Trending Movies',
      'Horror & Suspense',
      'Classic Cinema',
      'Kids & Family',
      'Recommended For You',
    ]);

    const seenIds = new Set<number>();
    for (const sec of data.sections) {
      expect(Array.isArray(sec.items)).toBe(true);
      if (populatedTitles.has(sec.title)) {
        expect(sec.items.length).toBeGreaterThan(0);
      }
      for (const item of sec.items) {
        expect(seenIds.has(item.id)).toBe(false);
        seenIds.add(item.id);
      }
    }

    const dramaSection = data.sections.find((s: any) => s.sectionType === 'drama');
    expect(dramaSection).toBeDefined();
    expect(dramaSection.title).toBe('Bangla Drama');
    for (const item of dramaSection.items) {
      expect(item.contentType).toBe('drama');
      expect((item.language || '').toLowerCase()).toBe('bangla');
    }

    for (const movieCatSlug of ['horror-thriller', 'classic-cinema']) {
      const catSection = data.sections.find((s: any) => s.categoryFilter === movieCatSlug);
      expect(catSection).toBeDefined();
      expect(catSection.items.length).toBeGreaterThan(0);
      for (const item of catSection.items) {
        expect(item.contentType).toBe('movie');
      }
    }

    for (const draftedSlug of ['indonesian-movies', 'japanese-movies', 'korean-movies']) {
      const draftedSec = data.sections.find((s: any) => s.categoryFilter === draftedSlug);
      expect(draftedSec).toBeUndefined();
    }
  });

  it('serves independent page-specific hero sliders and dynamic CMS navigation/pages/settings', async () => {
    const [navRes, pageRes, settingsRes] = await Promise.all([
      fetch(`${apiBaseUrl}/api/navigation`),
      fetch(`${apiBaseUrl}/api/pages/faq`),
      fetch(`${apiBaseUrl}/api/settings/public`),
    ]);
    expect(navRes.status).toBe(200);
    const navData = await navRes.json();
    expect(Array.isArray(navData.header)).toBe(true);
    expect(navData.header.length).toBeGreaterThan(0);

    expect(pageRes.status).toBe(200);
    const pageData = await pageRes.json();
    expect(pageData.page.slug).toBe('faq');

    expect(settingsRes.status).toBe(200);
    const settingsData = await settingsRes.json();
    expect(settingsData.platformName).toBeTruthy();
  });
});

describe('6. CMS CRUD, Media Scan & Excel/CSV Import', () => {
  it('creates/deletes a CMS Page, tests Navigation sync, and imports CSV safely without duplicating existing records', async () => {
    const adminLogin = await fetch(`${apiBaseUrl}/api/auth/login`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        identifier: 'admin@velostream.tv',
        password: 'VeloAdmin!2026',
      }),
    });
    const { token: adminToken } = await adminLogin.json();

    // 1. CMS Page CRUD
    const pageSlug = `test-cms-${Date.now()}`;
    const createPageRes = await fetch(`${apiBaseUrl}/api/admin/pages`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${adminToken}`,
      },
      body: JSON.stringify({
        title: 'Test CMS Guide',
        slug: pageSlug,
        subtitle: 'Automated verification page',
        isPublished: true,
        sectionsJson: [{ id: 's1', heading: 'Section 1', body: 'Hello CMS', sortOrder: 1, isVisible: true }],
      }),
    });
    expect(createPageRes.status).toBe(201);
    const { page } = await createPageRes.json();

    const pubPageRes = await fetch(`${apiBaseUrl}/api/pages/${pageSlug}`);
    expect(pubPageRes.status).toBe(200);

    await fetch(`${apiBaseUrl}/api/admin/pages/${page.id}`, {
      method: 'DELETE',
      headers: { Authorization: `Bearer ${adminToken}` },
    });

    // 2. Media Scan
    const mediaRes = await fetch(`${apiBaseUrl}/api/admin/media`, {
      headers: { Authorization: `Bearer ${adminToken}` },
    });
    expect(mediaRes.status).toBe(200);
    const mediaData = await mediaRes.json();
    expect(Array.isArray(mediaData.assets)).toBe(true);
    expect(mediaData.assets.length).toBeGreaterThan(0);

    // 3. Workspace Excel import duplicate-safe skip check
    const excelRes = await fetch(`${apiBaseUrl}/api/admin/excel/import-workspace`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${adminToken}`,
      },
      body: JSON.stringify({ overwriteExisting: false }),
    });
    expect(excelRes.status).toBe(200);
    const { report } = await excelRes.json();
    expect(report.errorCount).toBe(0);
    expect(report.skippedCount + report.insertedCount).toBeGreaterThan(0);
  });
});

describe('7. Multi-OTT Admin Auth, Websites, Ads, API Keys & Monitoring', () => {
  it('enforces admin-only login, rate limiting, and dedicated password reset', async () => {
    // 1. Standard member account is denied on /api/auth/admin/login
    const deniedMember = await fetch(`${apiBaseUrl}/api/auth/admin/login`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        email: 'member@velostream.tv',
        password: 'VeloUser!2026',
      }),
    });
    expect(deniedMember.status).toBe(403);

    // 2. Repeated invalid attempts trigger 429 rate limiting
    const rateEmail = `ratelimit_${Date.now()}@velostream.tv`;
    for (let i = 0; i < 5; i += 1) {
      const r = await fetch(`${apiBaseUrl}/api/auth/admin/login`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email: rateEmail, password: 'WrongPassword123!' }),
      });
      expect(r.status).toBe(401);
    }
    const limited = await fetch(`${apiBaseUrl}/api/auth/admin/login`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ email: rateEmail, password: 'WrongPassword123!' }),
    });
    expect(limited.status).toBe(429);

    // 3. Valid admin succeeds on dedicated admin login
    const validAdmin = await fetch(`${apiBaseUrl}/api/auth/admin/login`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        email: 'admin@velostream.tv',
        password: 'VeloAdmin!2026',
      }),
    });
    expect(validAdmin.status).toBe(200);
    const adminData = await validAdmin.json();
    expect(adminData.token).toBeTruthy();
    expect(['admin', 'super_admin']).toContain(adminData.user.role);
  });

  it('manages multiple OTT websites with encrypted credentials, ads, API keys, and live monitoring', async () => {
    const adminLogin = await fetch(`${apiBaseUrl}/api/auth/admin/login`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        email: 'admin@velostream.tv',
        password: 'VeloAdmin!2026',
      }),
    });
    const { token: adminToken } = await adminLogin.json();
    const authHeaders = {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${adminToken}`,
    };

    // 1. Primary website exists
    const listSitesRes = await fetch(`${apiBaseUrl}/api/admin/websites`, { headers: authHeaders });
    expect(listSitesRes.status).toBe(200);
    const listSitesData = await listSitesRes.json();
    expect(listSitesData.websites.length).toBeGreaterThanOrEqual(1);
    expect(listSitesData.websites[0].connectorType).toBe('local');

    // 2. Create remote OTT website and verify secret masking
    const createSiteRes = await fetch(`${apiBaseUrl}/api/admin/websites`, {
      method: 'POST',
      headers: authHeaders,
      body: JSON.stringify({
        name: 'Partner OTT Node 2',
        domain: 'localhost',
        connectorType: 'remote_rest',
        apiBaseUrl: '',
        apiKey: 'vx_secret_remote_token_9988',
        environment: 'staging',
      }),
    });
    expect(createSiteRes.status).toBe(201);
    const { website } = await createSiteRes.json();
    expect(website.apiKeyEncrypted).toBeUndefined();
    expect(website.hasApiKey).toBe(true);
    expect(website.apiKeyPreview).toContain('****');

    // Targeting unconfigured remote website via X-Target-Website-Id fails cleanly without mock data
    const unconfiguredProxy = await fetch(`${apiBaseUrl}/api/admin/overview`, {
      headers: {
        ...authHeaders,
        'X-Target-Website-Id': String(website.id),
      },
    });
    expect(unconfiguredProxy.status).toBe(400);

    // 3. Advertisements CRUD + Public /api/ads
    const createAdRes = await fetch(`${apiBaseUrl}/api/admin/advertisements`, {
      method: 'POST',
      headers: authHeaders,
      body: JSON.stringify({
        title: 'Winter Premiere Banner',
        placement: 'home_top',
        mediaType: 'image',
        mediaUrl: '/assets/banners/test.jpg',
        targetUrl: 'https://example.com',
        isActive: true,
      }),
    });
    expect(createAdRes.status).toBe(201);
    const { advertisement } = await createAdRes.json();

    const pubAdsRes = await fetch(`${apiBaseUrl}/api/ads?placement=home_top`);
    expect(pubAdsRes.status).toBe(200);
    const pubAds = await pubAdsRes.json();
    expect(pubAds.advertisements.some((a: any) => a.id === advertisement.id)).toBe(true);

    // 4. API Keys generation (secret returned once) & revocation
    const createKeyRes = await fetch(`${apiBaseUrl}/api/admin/api-keys`, {
      method: 'POST',
      headers: authHeaders,
      body: JSON.stringify({
        name: 'Smart TV Client',
        scopes: ['read:catalog'],
        rateLimitPerMin: 200,
      }),
    });
    expect(createKeyRes.status).toBe(201);
    const { apiKey, secretKey } = await createKeyRes.json();
    expect(secretKey).toMatch(/^vx_live_/);

    const listKeysRes = await fetch(`${apiBaseUrl}/api/admin/api-keys`, { headers: authHeaders });
    const listKeys = await listKeysRes.json();
    expect(listKeys.apiKeys[0].keyHash).toBeUndefined();

    // 5. Real Monitoring & Charts telemetry
    const [monRes, chartsRes, streamCfgRes] = await Promise.all([
      fetch(`${apiBaseUrl}/api/admin/monitoring`, { headers: authHeaders }),
      fetch(`${apiBaseUrl}/api/admin/analytics/charts`, { headers: authHeaders }),
      fetch(`${apiBaseUrl}/api/admin/streaming-config`, { headers: authHeaders }),
    ]);
    expect(monRes.status).toBe(200);
    const mon = await monRes.json();
    expect(mon.server.cpuCount).toBeGreaterThanOrEqual(1);
    expect(mon.server.database.ok).toBe(true);
    expect(chartsRes.status).toBe(200);
    expect(streamCfgRes.status).toBe(200);

    // 6. Sub-admin allowedWebsiteIds RBAC enforcement & Package Create/Delete
    const primarySiteId = listSitesData.websites[0].id;
    const scopedAdminEmail = `scoped_admin_${Date.now()}@velostream.tv`;
    const createSubRes = await fetch(`${apiBaseUrl}/api/admin/users`, {
      method: 'POST',
      headers: authHeaders,
      body: JSON.stringify({
        fullName: 'Scoped Partner Admin',
        email: scopedAdminEmail,
        password: 'ScopedAdmin!2026',
        role: 'admin',
        status: 'active',
        allowedWebsiteIds: [primarySiteId],
      }),
    });
    expect(createSubRes.status).toBe(201);
    const { user: scopedUser } = await createSubRes.json();
    expect(scopedUser.allowedWebsiteIds).toEqual([primarySiteId]);

    const subLoginRes = await fetch(`${apiBaseUrl}/api/auth/admin/login`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ email: scopedAdminEmail, password: 'ScopedAdmin!2026' }),
    });
    expect(subLoginRes.status).toBe(200);
    const { token: subToken } = await subLoginRes.json();

    // Scoped admin cannot access website #website.id (only allowed primarySiteId)
    const deniedSiteRes = await fetch(`${apiBaseUrl}/api/admin/overview`, {
      headers: {
        Authorization: `Bearer ${subToken}`,
        'X-Target-Website-Id': String(website.id),
      },
    });
    expect(deniedSiteRes.status).toBe(403);

    // Package create & delete
    const createPkgRes = await fetch(`${apiBaseUrl}/api/admin/packages`, {
      method: 'POST',
      headers: authHeaders,
      body: JSON.stringify({
        name: 'Weekend Pass',
        slug: `weekend-${Date.now()}`,
        priceCents: 999,
        durationDays: 3,
        maxDevices: 2,
        maxQuality: 'FHD',
      }),
    });
    expect(createPkgRes.status).toBe(201);
    const { package: createdPkg } = await createPkgRes.json();

    // Clean up test records
    await Promise.all([
      fetch(`${apiBaseUrl}/api/admin/users/${scopedUser.id}`, { method: 'DELETE', headers: authHeaders }),
      fetch(`${apiBaseUrl}/api/admin/packages/${createdPkg.id}`, { method: 'DELETE', headers: authHeaders }),
      fetch(`${apiBaseUrl}/api/admin/websites/${website.id}`, { method: 'DELETE', headers: authHeaders }),
      fetch(`${apiBaseUrl}/api/admin/advertisements/${advertisement.id}`, { method: 'DELETE', headers: authHeaders }),
      fetch(`${apiBaseUrl}/api/admin/api-keys/${apiKey.id}`, { method: 'DELETE', headers: authHeaders }),
    ]);
  });
});

describe('8. Category Editing, Position Sync & Sports Section Order', () => {
  it('edits and repositions VOD & Live TV categories and immediately reflects exact order on public APIs', async () => {
    const adminLogin = await fetch(`${apiBaseUrl}/api/auth/admin/login`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        email: 'admin@velostream.tv',
        password: 'VeloAdmin!2026',
      }),
    });
    const { token: adminToken } = await adminLogin.json();
    const authHeaders = {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${adminToken}`,
    };

    // Warm public caches first so we explicitly prove cache invalidation works
    const warmMovieRes = await fetch(`${apiBaseUrl}/api/contents?type=movie`);
    expect(warmMovieRes.status).toBe(200);
    const warmChRes = await fetch(`${apiBaseUrl}/api/channels`);
    expect(warmChRes.status).toBe(200);
    const warmChData = await warmChRes.json();
    const originalChannelOrderIds = (warmChData.categories || []).map((c: any) => c.id);

    // 1. Create two VOD categories and edit + reposition one to #1
    const suffix = Date.now();
    const createA = await fetch(`${apiBaseUrl}/api/admin/content-categories`, {
      method: 'POST',
      headers: authHeaders,
      body: JSON.stringify({
        name: `Test Genre A ${suffix}`,
        contentType: 'movie',
        language: 'English',
      }),
    });
    expect(createA.status).toBe(201);
    const { category: catA } = await createA.json();

    const createB = await fetch(`${apiBaseUrl}/api/admin/content-categories`, {
      method: 'POST',
      headers: authHeaders,
      body: JSON.stringify({
        name: `Test Genre B ${suffix}`,
        contentType: 'movie',
        language: 'English',
      }),
    });
    expect(createB.status).toBe(201);
    const { category: catB } = await createB.json();

    // Edit catB name + set Position 1 within 'movie' scope
    const patchB = await fetch(`${apiBaseUrl}/api/admin/content-categories/${catB.id}`, {
      method: 'PATCH',
      headers: authHeaders,
      body: JSON.stringify({
        name: `Top Priority Genre ${suffix}`,
        contentType: 'movie',
        language: 'Japanese',
        sortOrder: 1,
        positionScope: 'movie',
      }),
    });
    expect(patchB.status).toBe(200);
    const patchedBData = await patchB.json();
    expect(patchedBData.category.name).toBe(`Top Priority Genre ${suffix}`);
    expect(patchedBData.category.language).toBe('Japanese');

    // Public /api/contents?type=movie must immediately reflect catB at index 0
    const afterPatchMovieRes = await fetch(`${apiBaseUrl}/api/contents?type=movie`);
    expect(afterPatchMovieRes.status).toBe(200);
    const afterPatchMovie = await afterPatchMovieRes.json();
    expect(afterPatchMovie.categories[0]?.id).toBe(catB.id);
    expect(afterPatchMovie.categories[0]?.name).toBe(`Top Priority Genre ${suffix}`);

    // Reorder catA ahead of catB via PUT /api/admin/content-categories/reorder
    const movieCatIds = afterPatchMovie.categories.map((c: any) => c.id);
    const reorderedMovieIds = [
      catA.id,
      ...movieCatIds.filter((id: number) => id !== catA.id),
    ];
    const reorderVodRes = await fetch(`${apiBaseUrl}/api/admin/content-categories/reorder`, {
      method: 'PUT',
      headers: authHeaders,
      body: JSON.stringify({ orderedIds: reorderedMovieIds }),
    });
    expect(reorderVodRes.status).toBe(200);

    const afterReorderMovieRes = await fetch(`${apiBaseUrl}/api/contents?type=movie`);
    const afterReorderMovie = await afterReorderMovieRes.json();
    expect(afterReorderMovie.categories[0]?.id).toBe(catA.id);

    // 2. Edit + reposition a temporary Live TV category to Position 1 and confirm /api/channels order
    const createChCat = await fetch(`${apiBaseUrl}/api/admin/channel-categories`, {
      method: 'POST',
      headers: authHeaders,
      body: JSON.stringify({
        name: `Test Live Cat ${suffix}`,
        categoryType: 'genre',
        language: 'All',
        isActive: true,
      }),
    });
    expect(createChCat.status).toBe(201);
    const { category: createdChCat } = await createChCat.json();

    const patchChCat = await fetch(`${apiBaseUrl}/api/admin/channel-categories/${createdChCat.id}`, {
      method: 'PATCH',
      headers: authHeaders,
      body: JSON.stringify({
        name: `Priority Live Cat ${suffix}`,
        sortOrder: 1,
      }),
    });
    expect(patchChCat.status).toBe(200);
    const patchedChData = await patchChCat.json();
    expect(patchedChData.category.name).toBe(`Priority Live Cat ${suffix}`);

    const afterChRes = await fetch(`${apiBaseUrl}/api/channels`);
    const afterCh = await afterChRes.json();
    expect(afterCh.categories[0]?.id).toBe(createdChCat.id);
    expect(afterCh.categories[0]?.name).toBe(`Priority Live Cat ${suffix}`);

    // Clean up test categories & restore original channel category order
    await Promise.all([
      fetch(`${apiBaseUrl}/api/admin/content-categories/${catA.id}`, { method: 'DELETE', headers: authHeaders }),
      fetch(`${apiBaseUrl}/api/admin/content-categories/${catB.id}`, { method: 'DELETE', headers: authHeaders }),
      fetch(`${apiBaseUrl}/api/admin/channel-categories/${createdChCat.id}`, { method: 'DELETE', headers: authHeaders }),
    ]);
    if (originalChannelOrderIds.length > 0) {
      await fetch(`${apiBaseUrl}/api/admin/channel-categories/reorder`, {
        method: 'PUT',
        headers: authHeaders,
        body: JSON.stringify({ orderedIds: originalChannelOrderIds }),
      });
    }
  });

  it('orders Live Sports first and All Sports Channel second in SportsPage.tsx', () => {
    const sportsPath = path.resolve(process.cwd(), 'frontend/src/pages/SportsPage.tsx');
    const source = fs.readFileSync(sportsPath, 'utf8');
    const liveIdx = source.indexOf('Live Sports');
    const channelIdx = source.indexOf('All Sports Channel');
    expect(liveIdx).toBeGreaterThan(-1);
    expect(channelIdx).toBeGreaterThan(liveIdx);
  });

  it('supports List of URLs create, edit, bulk-add, reorder, and removal via PATCH /api/admin/channels/:id', async () => {
    const loginRes = await fetch(`${apiBaseUrl}/api/auth/admin/login`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ email: 'admin@velostream.tv', password: 'VeloAdmin!2026' }),
    });
    expect(loginRes.status).toBe(200);
    const { token } = await loginRes.json();
    const authHeaders = {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${token}`,
    };

    const suffix = Date.now();
    const createRes = await fetch(`${apiBaseUrl}/api/admin/channels`, {
      method: 'POST',
      headers: authHeaders,
      body: JSON.stringify({
        name: `Multi URL Test ${suffix}`,
        channelNumber: 987,
        isPublished: true,
        streams: [
          { label: 'Source 1', streamUrl: 'https://cdn.example.com/a/master.m3u8', priority: 1 },
          { label: 'Source 2', streamUrl: 'https://cdn.example.com/b/master.m3u8', priority: 2 },
        ],
      }),
    });
    expect(createRes.status).toBe(201);
    const { channel: created } = await createRes.json();

    const adminListRes = await fetch(`${apiBaseUrl}/api/admin/channels`, {
      headers: { Authorization: `Bearer ${token}` },
    });
    const adminList = await adminListRes.json();
    const loaded = adminList.channels.find((c: any) => c.id === created.id);
    expect(loaded).toBeDefined();
    expect(loaded.streams).toHaveLength(2);
    const firstStream = loaded.streams[0];

    // Reject unsafe protocol
    const badPatch = await fetch(`${apiBaseUrl}/api/admin/channels/${created.id}`, {
      method: 'PATCH',
      headers: authHeaders,
      body: JSON.stringify({
        streams: [{ label: 'Bad', streamUrl: 'javascript:alert(1)' }],
      }),
    });
    expect(badPatch.status).toBe(400);

    // Edit Source 1 URL, remove Source 2, and bulk add two new URLs together
    const patchRes = await fetch(`${apiBaseUrl}/api/admin/channels/${created.id}`, {
      method: 'PATCH',
      headers: authHeaders,
      body: JSON.stringify({
        name: `Multi URL Updated ${suffix}`,
        streams: [
          { id: firstStream.id, label: 'Primary Updated', streamUrl: 'https://cdn.example.com/a-updated/master.m3u8' },
          { label: 'Bulk CDN 1', streamUrl: 'https://cdn.example.com/bulk1/master.m3u8' },
          { label: 'Bulk CDN 2', streamUrl: 'https://cdn.example.com/bulk2/master.m3u8' },
        ],
      }),
    });
    expect(patchRes.status).toBe(200);
    const patchData = await patchRes.json();
    expect(patchData.channel.streams).toHaveLength(3);
    expect(patchData.channel.streams[0].id).toBe(firstStream.id);
    expect(patchData.channel.streams[0].streamUrl).toBe('https://cdn.example.com/a-updated/master.m3u8');
    expect(patchData.channel.streams[1].streamUrl).toBe('https://cdn.example.com/bulk1/master.m3u8');
    expect(patchData.channel.streams[2].streamUrl).toBe('https://cdn.example.com/bulk2/master.m3u8');

    // Delete created test channel cleanly
    const delRes = await fetch(`${apiBaseUrl}/api/admin/channels/${created.id}`, {
      method: 'DELETE',
      headers: { Authorization: `Bearer ${token}` },
    });
    expect(delRes.status).toBe(200);
  });

  it('excludes offline live sources from frontend UI running-source helper', async () => {
    const { isLiveSourceRunning } = await import('../../frontend/src/utils/liveSourceFormat.ts');
    expect(isLiveSourceRunning({ healthStatus: 'healthy', monitorState: 'HEALTHY', isActive: true })).toBe(true);
    expect(isLiveSourceRunning({ healthStatus: 'degraded', monitorState: 'UNSTABLE', isActive: true })).toBe(true);
    expect(isLiveSourceRunning({ healthStatus: 'unknown', monitorState: 'CHECKING', isActive: true })).toBe(true);
    expect(isLiveSourceRunning({ healthStatus: 'offline', monitorState: 'OFFLINE', isActive: true })).toBe(false);
    expect(isLiveSourceRunning({ healthStatus: 'healthy', monitorState: 'OFFLINE', isActive: true })).toBe(false);
    expect(isLiveSourceRunning({ healthStatus: 'healthy', monitorState: 'HEALTHY', isActive: false })).toBe(false);
  });

  it('parses M3U edge cases accurately and separates Bangla from San Marino RTV Sport', async () => {
    const { parseM3uPlaylist, classifyM3uEntry, cleanM3uUrl } = await import(
      '../src/services/m3uImportService.ts'
    );

    expect(cleanM3uUrl('https://cdn.example.com/live.m3u8?a=1&amp;b=2#EXTM3U')).toBe(
      'https://cdn.example.com/live.m3u8?a=1&b=2'
    );

    const sampleM3u = [
      '#EXTM3U',
      '#EXTINF:-1 tvg-logo="https://cdn.example.com/sm.png" group-title="Sports",San Marino RTV Sport (576p) [Not 24/7]',
      'https://live-sm.example.com/rtv.m3u8#EXTM3U',
      '#EXTINF:-1 group-title="Bangladesh TV",বাংলা Somoy TV HD 🇧🇩',
      'https://live-bd.example.com/somoy.m3u8?token=abc&amp;exp=999',
      '#EXTINF:-1 group-title="Cricket",Willow Cricket HD (1080p)',
      'https://live-cr.example.com/willow.m3u8',
      '#EXTINF:-1 group-title="Sports",DRM Dash Feed',
      'https://drm.example.com/cenc.mpd',
    ].join('\n');

    const parsed = parseM3uPlaylist(sampleM3u);
    expect(parsed).toHaveLength(4);
    expect(parsed[0].cleanName).toBe('San Marino RTV Sport');
    expect(parsed[0].cleanUrl).toBe('https://live-sm.example.com/rtv.m3u8');
    expect(parsed[1].cleanUrl).toBe('https://live-bd.example.com/somoy.m3u8?token=abc&exp=999');
    expect(parsed[1].cleanName).not.toMatch(/[\u0980-\u09FF]/);

    const c0 = classifyM3uEntry(parsed[0]);
    expect(c0.isBangla).toBe(false);
    expect(c0.isSports).toBe(true);

    const c1 = classifyM3uEntry(parsed[1]);
    expect(c1.isBangla).toBe(true);
    expect(c1.categorySlugs).toContain('bangla-channels');

    const c2 = classifyM3uEntry(parsed[2]);
    expect(c2.isSports).toBe(true);
    expect(c2.sportSubcategory).toBe('Cricket');
    expect(c2.categorySlugs).toContain('cricket-channels');
  });

  it('previews, backs up, and imports M3U playlist via admin endpoints without duplicates', async () => {
    const loginRes = await fetch(`${apiBaseUrl}/api/auth/admin/login`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ email: 'admin@velostream.tv', password: 'VeloAdmin!2026' }),
    });
    expect(loginRes.status).toBe(200);
    const { token } = await loginRes.json();
    const authHeaders = {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${token}`,
    };

    const uniqueSuffix = Date.now();
    const m3uPayload = [
      '#EXTM3U',
      `#EXTINF:-1 tvg-logo="https://cdn.example.com/football.png" group-title="Sports",Champions Test FC ${uniqueSuffix} (1080p)`,
      `${hlsMockBaseUrl}/master.m3u8?ch=${uniqueSuffix}`,
      `#EXTINF:-1 group-title="Sports",Champions Test FC ${uniqueSuffix} Duplicate`,
      `${hlsMockBaseUrl}/master.m3u8?ch=${uniqueSuffix}`,
      `#EXTINF:-1 group-title="Bangla",Test Bangla Offline ${uniqueSuffix}`,
      `${hlsMockBaseUrl}/html-200`,
      `#EXTINF:-1 group-title="Sports",Unsupported Dash Feed`,
      `https://example.com/live/cenc.mpd`,
    ].join('\n');

    // validateUrls: false exercises offline/unsupported fast path without SSRF local block
    const previewRes = await fetch(`${apiBaseUrl}/api/admin/channels/m3u/preview`, {
      method: 'POST',
      headers: authHeaders,
      body: JSON.stringify({
        playlistText: m3uPayload,
        validateUrls: false,
        alwaysImportBanglaEvenIfOffline: true,
      }),
    });
    expect(previewRes.status).toBe(200);
    const previewData = await previewRes.json();
    expect(previewData.summary.totalEntries).toBe(4);
    expect(previewData.summary.duplicates).toBe(1);
    expect(previewData.summary.invalidOrUnsupported).toBe(1);

    const importRes = await fetch(`${apiBaseUrl}/api/admin/channels/m3u/import`, {
      method: 'POST',
      headers: authHeaders,
      body: JSON.stringify({
        playlistText: m3uPayload,
        validateUrls: false,
        alwaysImportBanglaEvenIfOffline: true,
        createBackup: true,
        backupTag: `test-${uniqueSuffix}`,
      }),
    });
    expect(importRes.status).toBe(200);
    const importData = await importRes.json();
    expect(importData.report.backupFile).toContain('channels-backup-admin-m3u-');
    expect(importData.report.newChannelsAdded).toBe(2);
    expect(importData.report.duplicatesSkipped).toBe(1);
    expect(importData.report.invalidOrUnsupportedSkipped).toBe(1);
    expect(importData.report.existingChannelsPreserved).toBeGreaterThan(0);

    // Clean up test channels + test backup file
    const adminListRes = await fetch(`${apiBaseUrl}/api/admin/channels`, {
      headers: { Authorization: `Bearer ${token}` },
    });
    const adminList = await adminListRes.json();
    const createdChannels = adminList.channels.filter((c: any) =>
      String(c.name).includes(String(uniqueSuffix))
    );
    for (const ch of createdChannels) {
      await fetch(`${apiBaseUrl}/api/admin/channels/${ch.id}`, {
        method: 'DELETE',
        headers: { Authorization: `Bearer ${token}` },
      });
    }
    if (importData.report.backupFile) {
      const backupFilePath = path.resolve(process.cwd(), 'database/backups', importData.report.backupFile);
      if (fs.existsSync(backupFilePath)) {
        fs.unlinkSync(backupFilePath);
      }
    }
  });

  it('omits live channel info and source overlays from HlsPlayer video surface while keeping LiveTvPage and SportsPage wired', () => {
    const hlsSource = fs.readFileSync(
      path.resolve(process.cwd(), 'frontend/src/components/HlsPlayer.tsx'),
      'utf8'
    );
    expect(hlsSource).not.toContain('live-channel-info-overlay');
    expect(hlsSource).toContain('{!isLive && (');

    const liveTvSource = fs.readFileSync(
      path.resolve(process.cwd(), 'frontend/src/pages/LiveTvPage.tsx'),
      'utf8'
    );
    expect(liveTvSource).toContain('isLive');
    expect(liveTvSource).toContain('channelId={activeChannel.id}');

    const sportsSource = fs.readFileSync(
      path.resolve(process.cwd(), 'frontend/src/pages/SportsPage.tsx'),
      'utf8'
    );
    expect(sportsSource).toContain('Football');
    expect(sportsSource).toContain('Cricket');
  });

  it('positions channels independently by sortOrder while keeping channelNumber intact for digit tuning and sorting frontend pages by position', async () => {
    const loginRes = await fetch(`${apiBaseUrl}/api/auth/admin/login`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ email: 'admin@velostream.tv', password: 'VeloAdmin!2026' }),
    });
    expect(loginRes.status).toBe(200);
    const { token } = await loginRes.json();
    const authHeaders = {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${token}`,
    };

    const suffix = Date.now();
    const createRes = await fetch(`${apiBaseUrl}/api/admin/channels`, {
      method: 'POST',
      headers: authHeaders,
      body: JSON.stringify({
        name: `Pos Test Channel ${suffix}`,
        channelNumber: 988,
        sortOrder: 5,
        isPublished: true,
        showOnLiveTv: true,
        streams: [
          { label: 'Source 1', streamUrl: 'https://cdn.example.com/pos/master.m3u8', priority: 1 },
        ],
      }),
    });
    expect(createRes.status).toBe(201);
    const { channel: created } = await createRes.json();
    expect(created.channelNumber).toBe(988);
    expect(created.sortOrder).toBe(5);

    // Move to Position #3 while preserving Channel Number 988
    const patchRes = await fetch(`${apiBaseUrl}/api/admin/channels/${created.id}`, {
      method: 'PATCH',
      headers: authHeaders,
      body: JSON.stringify({
        sortOrder: 3,
      }),
    });
    expect(patchRes.status).toBe(200);
    const { channel: patched } = await patchRes.json();
    expect(patched.channelNumber).toBe(988);
    expect(patched.sortOrder).toBe(3);

    // Confirm public /api/channels returns it at index 2 (Position 3) and preserves channelNumber 988
    const pubRes = await fetch(`${apiBaseUrl}/api/channels`);
    expect(pubRes.status).toBe(200);
    const pubData = await pubRes.json();
    const pubIdx = (pubData.channels || []).findIndex((c: any) => c.id === created.id);
    expect(pubIdx).toBe(2);
    expect(pubData.channels[pubIdx].channelNumber).toBe(988);

    // Verify customer pages sort by sortOrder first before channelNumber
    for (const relPath of [
      'frontend/src/pages/LiveTvPage.tsx',
      'frontend/src/pages/SportsPage.tsx',
      'frontend/src/pages/HomePage.tsx',
    ]) {
      const code = fs.readFileSync(path.resolve(process.cwd(), relPath), 'utf8');
      expect(code).toContain('a.sortOrder ?? Number.MAX_SAFE_INTEGER');
    }

    // Clean up test channel
    const delRes = await fetch(`${apiBaseUrl}/api/admin/channels/${created.id}`, {
      method: 'DELETE',
      headers: { Authorization: `Bearer ${token}` },
    });
    expect(delRes.status).toBe(200);
  });

  it('serves ETag/304, gzip compression, and slimmed public channel payloads on /api/channels', async () => {
    const first = await fetch(`${apiBaseUrl}/api/channels`, {
      headers: { 'Accept-Encoding': 'gzip' },
    });
    expect(first.status).toBe(200);
    const etag = first.headers.get('etag');
    expect(etag).toBeTruthy();

    const second = await fetch(`${apiBaseUrl}/api/channels`, {
      headers: {
        'Accept-Encoding': 'gzip',
        'If-None-Match': etag!,
      },
    });
    expect(second.status).toBe(304);

    const payload = await first.json();
    expect(Array.isArray(payload.channels)).toBe(true);
    expect(payload.channels.length).toBeGreaterThan(0);

    const firstWithStream = payload.channels.find((c: any) => (c.streams || []).length > 0);
    expect(firstWithStream).toBeDefined();
    expect(firstWithStream.streams[0].playbackUrl).toContain('/manifest.m3u8');
    expect(firstWithStream.streams[0].playlistDetails).toBeUndefined();

    // Fast single-channel route works and populates cache
    const singleRes = await fetch(`${apiBaseUrl}/api/channels/${encodeURIComponent(firstWithStream.slug)}`);
    expect(singleRes.status).toBe(200);
    const singleData = await singleRes.json();
    expect(singleData.channel.slug).toBe(firstWithStream.slug);
  });

  it('consolidates all FIFA+ feeds into a single FIFA+ channel and prevents M3U splits', async () => {
    const chRes = await fetch(`${apiBaseUrl}/api/channels`);
    expect(chRes.status).toBe(200);
    const chData = await chRes.json();
    const fifaPlusMatches = (chData.channels || []).filter(
      (c: any) => c.slug === 'fifa-plus' || /^fifa\s*\+/i.test(String(c.name || ''))
    );
    expect(fifaPlusMatches).toHaveLength(1);
    expect(fifaPlusMatches[0].slug).toBe('fifa-plus');
    expect(fifaPlusMatches[0].name).toBe('FIFA+');
    expect(fifaPlusMatches[0].streams.length).toBeGreaterThanOrEqual(13);

    const loginRes = await fetch(`${apiBaseUrl}/api/auth/admin/login`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ email: 'admin@velostream.tv', password: 'VeloAdmin!2026' }),
    });
    const { token } = await loginRes.json();
    const previewRes = await fetch(`${apiBaseUrl}/api/admin/channels/m3u/preview`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${token}`,
      },
      body: JSON.stringify({
        validateUrls: false,
        playlistText: [
          '#EXTM3U',
          '#EXTINF:-1 group-title="Sports",FIFA+ Canada',
          'https://cdn.example.com/fifa-plus-canada-test/master.m3u8',
        ].join('\n'),
      }),
    });
    expect(previewRes.status).toBe(200);
    const preview = await previewRes.json();
    expect(preview.summary.newChannels).toBe(0);
    expect(preview.items[0].action).toBe('merge_alternative_url');
    expect(preview.items[0].matchedChannelId).toBe(fifaPlusMatches[0].id);
    expect(preview.items[0].matchedChannelName).toBe('FIFA+');
  });
});

