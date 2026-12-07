import { Router, type Request, type Response } from 'express';
import bcrypt from 'bcryptjs';
import crypto from 'node:crypto';
import { and, desc, eq, ne, or } from 'drizzle-orm';
import { z } from 'zod';
import { adminChangeProfileSchema } from '../validators/schemas.ts';
import { db, flushDatabaseSync } from '../../../database/index.ts';
import {
  emailVerifications,
  notifications,
  packages,
  passwordResets,
  subscriptions,
  systemErrorLogs,
  userDevices,
  users,
} from '../../../database/schema/index.ts';
import { adminAuth, firebaseConfig } from '../config/firebaseAdmin.ts';
import {
  type AuthRequest,
  isAdminRole,
  recordAuditLog,
  requireAdmin,
  requireAuth,
  SESSION_COOKIE_NAME,
  signSessionToken,
} from '../middleware/auth.ts';
import { activateUserSubscription, ensureUserWallet } from '../services/walletAndSub.ts';

const adminAttemptTracker = new Map<string, { count: number; resetAt: number }>();

function checkAdminRateLimit(key: string, maxAttempts = 5, windowMs = 15 * 60 * 1000) {
  const now = Date.now();
  const entry = adminAttemptTracker.get(key);
  if (!entry || now > entry.resetAt) {
    return { blocked: false, remaining: maxAttempts, retryAfterSeconds: 0 };
  }
  if (entry.count >= maxAttempts) {
    return {
      blocked: true,
      remaining: 0,
      retryAfterSeconds: Math.max(1, Math.ceil((entry.resetAt - now) / 1000)),
    };
  }
  return { blocked: false, remaining: maxAttempts - entry.count, retryAfterSeconds: 0 };
}

function recordAdminFailure(key: string, windowMs = 15 * 60 * 1000) {
  const now = Date.now();
  const entry = adminAttemptTracker.get(key);
  if (!entry || now > entry.resetAt) {
    adminAttemptTracker.set(key, { count: 1, resetAt: now + windowMs });
  } else {
    entry.count += 1;
  }
}

function clearAdminFailures(key: string) {
  adminAttemptTracker.delete(key);
}

const router = Router();

function getSessionCookieOptions(req: Request) {
  const forwardedProto = String(req.headers['x-forwarded-proto'] || '')
    .split(',')[0]
    .trim()
    .toLowerCase();
  const isHttps = req.secure || forwardedProto === 'https';
  return {
    httpOnly: true,
    sameSite: (isHttps ? 'none' : 'lax') as 'none' | 'lax',
    secure: isHttps,
    path: '/',
  };
}

function setSessionCookie(req: Request, res: Response, token: string) {
  res.cookie(SESSION_COOKIE_NAME, token, {
    ...getSessionCookieOptions(req),
    maxAge: 7 * 24 * 60 * 60 * 1000,
  });
}

async function upsertUserDevice(params: {
  userId: number;
  deviceIdentifier?: string;
  deviceName?: string;
  platform?: string;
  userAgent?: string;
  ipAddress?: string;
}) {
  const devId =
    params.deviceIdentifier?.trim() ||
    crypto
      .createHash('sha256')
      .update(`${params.userAgent || 'browser'}_${params.platform || 'Web'}`)
      .digest('hex')
      .slice(0, 24);

  const [existing] = await db
    .select()
    .from(userDevices)
    .where(and(eq(userDevices.userId, params.userId), eq(userDevices.deviceIdentifier, devId)));

  if (existing && existing.isRevoked) {
    const [restored] = await db
      .update(userDevices)
      .set({
        isRevoked: false,
        lastActiveAt: new Date(),
        ipAddress: params.ipAddress || '',
        userAgent: params.userAgent || '',
      })
      .where(eq(userDevices.id, existing.id))
      .returning();
    return restored;
  }

  const [device] = await db
    .insert(userDevices)
    .values({
      userId: params.userId,
      deviceIdentifier: devId,
      deviceName: params.deviceName || 'Web Browser',
      platform: params.platform || 'Web',
      userAgent: params.userAgent || '',
      ipAddress: params.ipAddress || '',
      lastActiveAt: new Date(),
      isRevoked: false,
    })
    .onConflictDoUpdate({
      target: [userDevices.userId, userDevices.deviceIdentifier],
      set: {
        deviceName: params.deviceName || 'Web Browser',
        platform: params.platform || 'Web',
        userAgent: params.userAgent || '',
        ipAddress: params.ipAddress || '',
        lastActiveAt: new Date(),
      },
    })
    .returning();

  return device;
}

const registerSchema = z.object({
  email: z.string().email().optional().or(z.literal('')),
  phone: z.string().min(6).max(24).optional().or(z.literal('')),
  password: z.string().min(1, 'Password is required'),
  fullName: z.string().min(2, 'Full name is required').max(120),
  deviceFingerprint: z.string().optional(),
  deviceName: z.string().optional(),
  platform: z.string().optional(),
  activateFreeTrial: z.boolean().optional(),
});

router.post('/register', async (req, res) => {
  try {
    const parsed = registerSchema.safeParse(req.body);
    if (!parsed.success) {
      return res.status(400).json({ error: parsed.error.issues[0]?.message || 'Invalid registration data' });
    }

    const email = parsed.data.email?.trim().toLowerCase() || null;
    const phone = parsed.data.phone?.trim() || null;

    if (!email && !phone) {
      return res.status(400).json({ error: 'Please provide an email address or phone number' });
    }

    const checks = [];
    if (email) checks.push(eq(users.email, email));
    if (phone) checks.push(eq(users.phone, phone));

    const [existing] = await db.select().from(users).where(or(...checks));
    if (existing) {
      return res.status(409).json({ error: 'An account with this email or phone already exists' });
    }

    const passwordHash = await bcrypt.hash(parsed.data.password, 10);
    const uid = `local_${crypto.randomUUID()}`;

    const [createdUser] = await db
      .insert(users)
      .values({
        uid,
        email,
        phone,
        passwordHash,
        fullName: parsed.data.fullName.trim(),
        role: 'user',
        emailVerified: false,
        trialUsed: false,
        trialDeviceFingerprint: parsed.data.deviceFingerprint || null,
        status: 'active',
      })
      .returning();

    await ensureUserWallet(createdUser.id);
    await upsertUserDevice({
      userId: createdUser.id,
      deviceIdentifier: parsed.data.deviceFingerprint,
      deviceName: parsed.data.deviceName || 'Web Browser',
      platform: parsed.data.platform || 'Web',
      userAgent: req.headers['user-agent'],
      ipAddress: req.ip,
    });

    let verificationToken: string | null = null;
    if (email) {
      verificationToken = crypto.randomBytes(24).toString('hex');
      await db.insert(emailVerifications).values({
        userId: createdUser.id,
        token: verificationToken,
        expiresAt: new Date(Date.now() + 24 * 60 * 60 * 1000),
      });
    }

    let trialWarning: string | null = null;
    let activatedTrial = false;
    if (parsed.data.activateFreeTrial !== false) {
      const [trialPkg] = await db.select().from(packages).where(eq(packages.isTrial, true));
      if (trialPkg) {
        try {
          await activateUserSubscription({
            userId: createdUser.id,
            packageId: trialPkg.id,
            paymentMethod: 'trial',
            deviceFingerprint: parsed.data.deviceFingerprint,
          });
          activatedTrial = true;
        } catch (trialErr: any) {
          trialWarning = trialErr?.message || 'Free trial was not activated due to device eligibility.';
        }
      }
    }

    const token = signSessionToken({
      id: createdUser.id,
      uid: createdUser.uid,
      role: createdUser.role,
    });
    setSessionCookie(req, res, token);

    const smtpConfigured = Boolean(process.env.SMTP_HOST && process.env.SMTP_USER);

    res.status(201).json({
      user: {
        id: createdUser.id,
        uid: createdUser.uid,
        email: createdUser.email,
        phone: createdUser.phone,
        fullName: createdUser.fullName,
        role: createdUser.role,
        emailVerified: createdUser.emailVerified,
        trialUsed: activatedTrial,
      },
      token,
      activatedTrial,
      trialWarning,
      emailVerification: email
        ? {
            sent: smtpConfigured,
            verificationToken: smtpConfigured ? undefined : verificationToken,
          }
        : null,
    });
  } catch (err) {
    console.error('Register error:', err);
    res.status(500).json({ error: 'Registration failed' });
  }
});

const loginSchema = z.object({
  identifier: z.string().min(3, 'Email or phone is required'),
  password: z.string().min(1, 'Password is required'),
  deviceFingerprint: z.string().optional(),
  deviceName: z.string().optional(),
  platform: z.string().optional(),
});

router.post('/login', async (req, res) => {
  try {
    const parsed = loginSchema.safeParse(req.body);
    if (!parsed.success) {
      return res.status(400).json({ error: parsed.error.issues[0]?.message || 'Invalid credentials' });
    }

    const identifier = parsed.data.identifier.trim();
    const emailCandidate = identifier.toLowerCase();

    const [user] = await db
      .select()
      .from(users)
      .where(or(eq(users.email, emailCandidate), eq(users.phone, identifier)));

    if (!user || !user.passwordHash) {
      return res.status(401).json({ error: 'Invalid email/phone or password' });
    }

    if (user.status !== 'active') {
      return res.status(403).json({ error: 'Account has been suspended by an administrator' });
    }

    const valid = await bcrypt.compare(parsed.data.password, user.passwordHash);
    if (!valid) {
      return res.status(401).json({ error: 'Invalid email/phone or password' });
    }

    await ensureUserWallet(user.id);
    await upsertUserDevice({
      userId: user.id,
      deviceIdentifier: parsed.data.deviceFingerprint,
      deviceName: parsed.data.deviceName || 'Web Browser',
      platform: parsed.data.platform || 'Web',
      userAgent: req.headers['user-agent'],
      ipAddress: req.ip,
    });

    const token = signSessionToken({ id: user.id, uid: user.uid, role: user.role });
    setSessionCookie(req, res, token);

    res.json({
      user: {
        id: user.id,
        uid: user.uid,
        email: user.email,
        phone: user.phone,
        fullName: user.fullName,
        role: user.role,
        emailVerified: user.emailVerified,
        trialUsed: user.trialUsed,
      },
      token,
    });
  } catch (err) {
    console.error('Login error:', err);
    res.status(500).json({ error: 'Sign in failed' });
  }
});

async function verifyGoogleOrFirebaseToken(idToken: string): Promise<{
  uid: string;
  email: string | null;
  name: string | null;
  picture: string;
  emailVerified: boolean;
}> {
  try {
    const decoded = await adminAuth.verifyIdToken(idToken);
    return {
      uid: decoded.uid,
      email: decoded.email?.toLowerCase() || null,
      name: decoded.name || null,
      picture: decoded.picture || '',
      emailVerified: Boolean(decoded.email_verified),
    };
  } catch (firebaseErr) {
    const resp = await fetch(
      `https://oauth2.googleapis.com/tokeninfo?id_token=${encodeURIComponent(idToken)}`
    );
    if (!resp.ok) {
      throw firebaseErr;
    }
    const info = (await resp.json()) as Record<string, any>;
    const validAudiences = [firebaseConfig.oAuthClientId, firebaseConfig.projectId].filter(Boolean);
    if (!info?.sub || (validAudiences.length > 0 && !validAudiences.includes(String(info.aud)))) {
      throw firebaseErr;
    }
    return {
      uid: `google_${info.sub}`,
      email: info.email ? String(info.email).toLowerCase() : null,
      name: info.name ? String(info.name) : null,
      picture: info.picture ? String(info.picture) : '',
      emailVerified: info.email_verified === true || info.email_verified === 'true',
    };
  }
}

router.post('/google', async (req, res) => {
  try {
    const { idToken, deviceFingerprint, deviceName, platform, activateFreeTrial } = req.body || {};
    if (!idToken || typeof idToken !== 'string') {
      return res.status(400).json({ error: 'Missing Google ID token' });
    }

    const decoded = await verifyGoogleOrFirebaseToken(idToken);
    const email = decoded.email;
    const fullName = decoded.name || (email ? email.split('@')[0] : 'VEXORA Member');

    const [existingByUid] = await db.select().from(users).where(eq(users.uid, decoded.uid));
    let userRow = existingByUid;
    let isNewUser = false;

    if (!userRow && email) {
      const [existingByEmail] = await db.select().from(users).where(eq(users.email, email));
      if (existingByEmail) {
        [userRow] = await db
          .update(users)
          .set({
            uid: decoded.uid,
            emailVerified: decoded.emailVerified || existingByEmail.emailVerified,
            avatarUrl: decoded.picture || existingByEmail.avatarUrl,
            updatedAt: new Date(),
          })
          .where(eq(users.id, existingByEmail.id))
          .returning();
      }
    }

    if (!userRow) {
      isNewUser = true;
      [userRow] = await db
        .insert(users)
        .values({
          uid: decoded.uid,
          email,
          fullName,
          avatarUrl: decoded.picture || '',
          role: 'user',
          emailVerified: decoded.emailVerified,
          trialUsed: false,
          trialDeviceFingerprint: deviceFingerprint || null,
          status: 'active',
        })
        .returning();
    }

    if (userRow.status !== 'active') {
      return res.status(403).json({ error: 'Account is suspended' });
    }

    await ensureUserWallet(userRow.id);
    await upsertUserDevice({
      userId: userRow.id,
      deviceIdentifier: deviceFingerprint,
      deviceName: deviceName || 'Google Chrome Web',
      platform: platform || 'Web',
      userAgent: req.headers['user-agent'],
      ipAddress: req.ip,
    });

    let activatedTrial = false;
    let trialWarning: string | null = null;
    if (isNewUser && activateFreeTrial !== false && !userRow.trialUsed) {
      const [trialPkg] = await db.select().from(packages).where(eq(packages.isTrial, true));
      if (trialPkg) {
        try {
          await activateUserSubscription({
            userId: userRow.id,
            packageId: trialPkg.id,
            paymentMethod: 'trial',
            deviceFingerprint,
          });
          activatedTrial = true;
          userRow = { ...userRow, trialUsed: true };
        } catch (trialErr: any) {
          trialWarning = trialErr?.message || 'Free trial was not activated due to device eligibility.';
        }
      }
    }

    const token = signSessionToken({ id: userRow.id, uid: userRow.uid, role: userRow.role });
    setSessionCookie(req, res, token);

    res.json({
      user: {
        id: userRow.id,
        uid: userRow.uid,
        email: userRow.email,
        phone: userRow.phone,
        fullName: userRow.fullName,
        avatarUrl: userRow.avatarUrl,
        role: userRow.role,
        emailVerified: userRow.emailVerified,
        trialUsed: userRow.trialUsed,
      },
      token,
      isNewUser,
      activatedTrial,
      trialWarning,
    });
  } catch (err) {
    console.error('Google OAuth verification failed:', err);
    res.status(401).json({ error: 'Invalid or expired Google Sign-In token' });
  }
});

router.post('/logout', (req, res) => {
  res.clearCookie(SESSION_COOKIE_NAME, getSessionCookieOptions(req));
  res.json({ ok: true });
});

router.get('/me', requireAuth, async (req: AuthRequest, res) => {
  try {
    const user = req.currentUser!;
    const wallet = await ensureUserWallet(user.id);

    const activeSubs = await db
      .select({
        subscription: subscriptions,
        package: packages,
      })
      .from(subscriptions)
      .innerJoin(packages, eq(subscriptions.packageId, packages.id))
      .where(and(eq(subscriptions.userId, user.id), eq(subscriptions.status, 'active')))
      .orderBy(desc(subscriptions.expiresAt))
      .limit(1);

    let activeSubscription = null;
    if (activeSubs[0]) {
      const sub = activeSubs[0].subscription;
      if (new Date(sub.expiresAt) > new Date()) {
        activeSubscription = { ...sub, package: activeSubs[0].package };
      } else {
        await db.update(subscriptions).set({ status: 'expired' }).where(eq(subscriptions.id, sub.id));
      }
    }

    const devices = await db
      .select()
      .from(userDevices)
      .where(and(eq(userDevices.userId, user.id), eq(userDevices.isRevoked, false)))
      .orderBy(desc(userDevices.lastActiveAt));

    const unreadNotifications = await db
      .select()
      .from(notifications)
      .where(or(eq(notifications.userId, user.id), eq(notifications.isRead, false)))
      .orderBy(desc(notifications.createdAt))
      .limit(10);

    res.json({
      user,
      wallet,
      activeSubscription,
      devices,
      notifications: unreadNotifications,
    });
  } catch (err) {
    console.error('/auth/me error:', err);
    res.status(500).json({ error: 'Failed to load profile' });
  }
});

router.patch('/profile', requireAuth, async (req: AuthRequest, res) => {
  try {
    const { fullName, phone, avatarUrl } = req.body || {};
    const updates: Record<string, unknown> = { updatedAt: new Date() };
    if (typeof fullName === 'string' && fullName.trim().length >= 2) {
      updates.fullName = fullName.trim();
    }
    if (typeof phone === 'string') {
      updates.phone = phone.trim() || null;
    }
    if (typeof avatarUrl === 'string') {
      updates.avatarUrl = avatarUrl.trim();
    }

    const [updated] = await db
      .update(users)
      .set(updates)
      .where(eq(users.id, req.currentUser!.id))
      .returning();

    res.json({
      user: {
        id: updated.id,
        uid: updated.uid,
        email: updated.email,
        phone: updated.phone,
        fullName: updated.fullName,
        avatarUrl: updated.avatarUrl,
        role: updated.role,
        emailVerified: updated.emailVerified,
        trialUsed: updated.trialUsed,
      },
    });
  } catch (err: any) {
    if (err?.code === '23505') {
      return res.status(409).json({ error: 'Phone number is already linked to another account' });
    }
    res.status(500).json({ error: 'Failed to update profile' });
  }
});

router.post('/verify-email/request', requireAuth, async (req: AuthRequest, res) => {
  try {
    const user = req.currentUser!;
    if (!user.email) {
      return res.status(400).json({ error: 'No email address associated with this account' });
    }
    if (user.emailVerified) {
      return res.json({ alreadyVerified: true });
    }

    const token = crypto.randomBytes(24).toString('hex');
    await db.insert(emailVerifications).values({
      userId: user.id,
      token,
      expiresAt: new Date(Date.now() + 24 * 60 * 60 * 1000),
    });

    const smtpConfigured = Boolean(process.env.SMTP_HOST && process.env.SMTP_USER);
    res.json({
      sent: smtpConfigured,
      message: smtpConfigured
        ? 'Verification email dispatched.'
        : 'SMTP is not configured in environment; verification token generated for direct verification.',
      verificationToken: smtpConfigured ? undefined : token,
    });
  } catch (err) {
    console.error('verify-email/request error:', err);
    res.status(500).json({ error: 'Failed to create verification token' });
  }
});

router.post('/verify-email/confirm', async (req, res) => {
  try {
    const { token } = req.body || {};
    if (!token || typeof token !== 'string') {
      return res.status(400).json({ error: 'Verification token is required' });
    }

    const [record] = await db
      .select()
      .from(emailVerifications)
      .where(eq(emailVerifications.token, token));

    if (!record || record.verifiedAt || new Date(record.expiresAt) < new Date()) {
      return res.status(400).json({ error: 'Verification token is invalid or expired' });
    }

    await db.transaction(async (tx) => {
      await tx
        .update(emailVerifications)
        .set({ verifiedAt: new Date() })
        .where(eq(emailVerifications.id, record.id));
      await tx
        .update(users)
        .set({ emailVerified: true, updatedAt: new Date() })
        .where(eq(users.id, record.userId));
    });

    res.json({ verified: true });
  } catch (err) {
    res.status(500).json({ error: 'Email verification failed' });
  }
});

router.post('/password-reset/request', async (req, res) => {
  try {
    const { email } = req.body || {};
    if (!email || typeof email !== 'string') {
      return res.status(400).json({ error: 'Email address is required' });
    }

    const [user] = await db.select().from(users).where(eq(users.email, email.trim().toLowerCase()));
    if (!user) {
      return res.json({
        ok: true,
        message: 'If an account exists for that email, a reset link has been generated.',
      });
    }

    const token = crypto.randomBytes(24).toString('hex');
    await db.insert(passwordResets).values({
      userId: user.id,
      token,
      expiresAt: new Date(Date.now() + 60 * 60 * 1000),
    });

    const smtpConfigured = Boolean(process.env.SMTP_HOST && process.env.SMTP_USER);
    res.json({
      ok: true,
      sent: smtpConfigured,
      message: smtpConfigured
        ? 'Password reset instructions sent to your email.'
        : 'SMTP is not configured; reset token issued for testing/direct reset.',
      resetToken: smtpConfigured ? undefined : token,
    });
  } catch (err) {
    res.status(500).json({ error: 'Failed to request password reset' });
  }
});

router.post('/password-reset/confirm', async (req, res) => {
  try {
    const { token, newPassword } = req.body || {};
    if (!token || typeof token !== 'string' || !newPassword || String(newPassword).length < 8) {
      return res.status(400).json({ error: 'Valid token and password (min 8 chars) are required' });
    }

    const [record] = await db.select().from(passwordResets).where(eq(passwordResets.token, token));
    if (!record || record.usedAt || new Date(record.expiresAt) < new Date()) {
      return res.status(400).json({ error: 'Reset token is invalid or expired' });
    }

    const passwordHash = await bcrypt.hash(String(newPassword), 10);
    await db.transaction(async (tx) => {
      await tx.update(passwordResets).set({ usedAt: new Date() }).where(eq(passwordResets.id, record.id));
      await tx
        .update(users)
        .set({ passwordHash, updatedAt: new Date() })
        .where(eq(users.id, record.userId));
    });

    res.json({ ok: true, message: 'Password updated successfully.' });
  } catch (err) {
    res.status(500).json({ error: 'Password reset failed' });
  }
});

router.get('/devices', requireAuth, async (req: AuthRequest, res) => {
  const rows = await db
    .select()
    .from(userDevices)
    .where(eq(userDevices.userId, req.currentUser!.id))
    .orderBy(desc(userDevices.lastActiveAt));
  res.json({ devices: rows });
});

router.delete('/devices/:id', requireAuth, async (req: AuthRequest, res) => {
  const deviceId = Number(req.params.id);
  const [updated] = await db
    .update(userDevices)
    .set({ isRevoked: true })
    .where(and(eq(userDevices.id, deviceId), eq(userDevices.userId, req.currentUser!.id)))
    .returning();

  if (!updated) {
    return res.status(404).json({ error: 'Device not found' });
  }
  res.json({ device: updated });
});

// ---------------------------------------------------------------------------
// Dedicated Secure Admin Authentication & Password Management
// ---------------------------------------------------------------------------
const adminLoginSchema = z
  .object({
    email: z.string().trim().optional(),
    identifier: z.string().trim().optional(),
    password: z.string().min(1, 'Password is required'),
  })
  .refine((d) => Boolean((d.identifier || d.email || '').trim()), {
    message: 'Admin email or username is required',
  });

router.post('/admin/login', async (req, res) => {
  try {
    const parsed = adminLoginSchema.safeParse(req.body);
    if (!parsed.success) {
      return res.status(400).json({ error: parsed.error.issues[0]?.message || 'Invalid credentials' });
    }

    const rawIdentifier = (parsed.data.identifier || parsed.data.email || '').trim();
    const normalized = rawIdentifier.toLowerCase();
    const rateKey = `admin_login:${req.ip || 'unknown'}:${normalized}`;
    const rateStatus = checkAdminRateLimit(rateKey, 5, 15 * 60 * 1000);
    if (rateStatus.blocked) {
      await db.insert(systemErrorLogs).values({
        level: 'warn',
        source: 'auth',
        message: `Admin login rate-limited for ${normalized}`,
        detailsJson: { ip: req.ip || '', retryAfterSeconds: rateStatus.retryAfterSeconds },
      });
      return res.status(429).json({
        error: `Too many failed administrator sign-in attempts. Retry in ${rateStatus.retryAfterSeconds}s.`,
        retryAfterSeconds: rateStatus.retryAfterSeconds,
      });
    }

    let user: any = null;
    if (normalized.includes('@')) {
      const [foundByEmail] = await db.select().from(users).where(eq(users.email, normalized));
      user = foundByEmail || null;
    } else {
      const allUsers = await db.select().from(users);
      const matchesIdentifier = (u: typeof users.$inferSelect) => {
        const emailVal = (u.email || '').toLowerCase();
        const emailLocal = emailVal.split('@')[0];
        const fullNameNorm = (u.fullName || '').trim().toLowerCase();
        return (
          emailVal === normalized ||
          (emailLocal && emailLocal === normalized) ||
          fullNameNorm === normalized
        );
      };
      user =
        allUsers.find((u) => isAdminRole(u.role) && matchesIdentifier(u)) ||
        allUsers.find((u) => matchesIdentifier(u)) ||
        null;
    }
    const email = (user?.email || normalized).toLowerCase();
    if (!user || !user.passwordHash) {
      recordAdminFailure(rateKey);
      return res.status(401).json({ error: 'Invalid administrator credentials' });
    }

    if (!isAdminRole(user.role)) {
      recordAdminFailure(rateKey);
      await recordAuditLog({
        action: 'admin.login.denied_non_admin',
        entityType: 'user',
        entityId: user.id,
        details: { email },
        ipAddress: req.ip || '',
      });
      return res.status(403).json({
        error: 'Access denied. Only authorized platform administrators may sign in here.',
      });
    }

    if (user.status !== 'active') {
      return res.status(403).json({ error: 'Administrator account is suspended' });
    }

    const valid = await bcrypt.compare(parsed.data.password, user.passwordHash);
    if (!valid) {
      recordAdminFailure(rateKey);
      await recordAuditLog({
        action: 'admin.login.failed',
        entityType: 'user',
        entityId: user.id,
        details: { email },
        ipAddress: req.ip || '',
      });
      return res.status(401).json({ error: 'Invalid administrator email or password' });
    }

    clearAdminFailures(rateKey);
    await ensureUserWallet(user.id);
    const token = signSessionToken({ id: user.id, uid: user.uid, role: user.role });
    setSessionCookie(req, res, token);

    await recordAuditLog({
      actor: {
        id: user.id,
        uid: user.uid,
        email: user.email,
        phone: user.phone,
        fullName: user.fullName,
        avatarUrl: user.avatarUrl,
        role: user.role,
        roleId: user.roleId,
        permissions: ['*'],
        allowedWebsiteIds: user.allowedWebsiteIds ?? null,
        emailVerified: user.emailVerified,
        trialUsed: user.trialUsed,
        status: user.status,
      },
      action: 'admin.login.success',
      entityType: 'user',
      entityId: user.id,
      ipAddress: req.ip || '',
    });

    res.json({
      user: {
        id: user.id,
        uid: user.uid,
        email: user.email,
        fullName: user.fullName,
        role: user.role,
        allowedWebsiteIds: user.allowedWebsiteIds ?? null,
        emailVerified: user.emailVerified,
      },
      token,
    });
  } catch (err) {
    console.error('Admin login error:', err);
    res.status(500).json({ error: 'Administrator sign in failed' });
  }
});

router.post('/admin/password-reset/request', async (req, res) => {
  try {
    const email = String(req.body?.email || '').trim().toLowerCase();
    if (!email) {
      return res.status(400).json({ error: 'Administrator email address is required' });
    }

    const rateKey = `admin_reset:${req.ip || 'unknown'}:${email}`;
    const rate = checkAdminRateLimit(rateKey, 5, 15 * 60 * 1000);
    if (rate.blocked) {
      return res.status(429).json({
        error: `Too many reset requests. Please wait ${rate.retryAfterSeconds}s.`,
        retryAfterSeconds: rate.retryAfterSeconds,
      });
    }
    recordAdminFailure(rateKey);

    const [user] = await db.select().from(users).where(eq(users.email, email));
    if (!user || !isAdminRole(user.role) || user.status !== 'active') {
      return res.json({
        ok: true,
        message: 'If an authorized administrator account matches that email, a reset token has been generated.',
      });
    }

    const token = crypto.randomBytes(24).toString('hex');
    await db.insert(passwordResets).values({
      userId: user.id,
      token,
      expiresAt: new Date(Date.now() + 30 * 60 * 1000),
    });

    const smtpConfigured = Boolean(process.env.SMTP_HOST && process.env.SMTP_USER);
    res.json({
      ok: true,
      sent: smtpConfigured,
      message: smtpConfigured
        ? 'Administrator password reset instructions dispatched.'
        : 'SMTP not configured; single-use admin reset token issued directly.',
      resetToken: smtpConfigured ? undefined : token,
    });
  } catch (err) {
    console.error('Admin password reset request error:', err);
    res.status(500).json({ error: 'Failed to request administrator password reset' });
  }
});

router.post('/admin/password-reset/confirm', async (req, res) => {
  try {
    const { token, newPassword } = req.body || {};
    if (!token || typeof token !== 'string' || !newPassword || String(newPassword).length < 10) {
      return res.status(400).json({
        error: 'Valid reset token and strong admin password (min 10 chars) are required',
      });
    }

    const [record] = await db.select().from(passwordResets).where(eq(passwordResets.token, token));
    if (!record || record.usedAt || new Date(record.expiresAt) < new Date()) {
      return res.status(400).json({ error: 'Admin reset token is invalid or expired' });
    }

    const [targetUser] = await db.select().from(users).where(eq(users.id, record.userId));
    if (!targetUser || !isAdminRole(targetUser.role)) {
      return res.status(403).json({ error: 'Token does not belong to an authorized administrator' });
    }

    const passwordHash = await bcrypt.hash(String(newPassword), 10);
    await db.transaction(async (tx) => {
      await tx.update(passwordResets).set({ usedAt: new Date() }).where(eq(passwordResets.id, record.id));
      await tx
        .update(users)
        .set({ passwordHash, updatedAt: new Date() })
        .where(eq(users.id, record.userId));
    });

    await recordAuditLog({
      action: 'admin.password_reset.completed',
      entityType: 'user',
      entityId: targetUser.id,
      details: { email: targetUser.email },
      ipAddress: req.ip || '',
    });

    res.json({ ok: true, message: 'Administrator password updated successfully.' });
  } catch (err) {
    console.error('Admin password reset confirm error:', err);
    res.status(500).json({ error: 'Administrator password reset failed' });
  }
});

router.post('/admin/change-password', requireAdmin(), async (req: AuthRequest, res) => {
  try {
    const { currentPassword, newPassword } = req.body || {};
    if (!currentPassword || !newPassword || String(newPassword).length < 8) {
      return res.status(400).json({
        error: 'Current password and new password (minimum 8 characters) are required',
      });
    }

    const [user] = await db.select().from(users).where(eq(users.id, req.currentUser!.id));
    if (!user || !user.passwordHash) {
      return res.status(400).json({ error: 'Password authentication is not configured for this account' });
    }

    const valid = await bcrypt.compare(String(currentPassword), user.passwordHash);
    if (!valid) {
      return res.status(401).json({ error: 'Current password is incorrect' });
    }

    const passwordHash = await bcrypt.hash(String(newPassword), 10);
    await db
      .update(users)
      .set({ passwordHash, updatedAt: new Date() })
      .where(eq(users.id, user.id));

    await recordAuditLog({
      actor: req.currentUser,
      action: 'admin.password_changed',
      entityType: 'user',
      entityId: user.id,
      ipAddress: req.ip || '',
    });

    res.json({ ok: true, message: 'Password changed successfully.' });
  } catch (err) {
    console.error('Admin change-password error:', err);
    res.status(500).json({ error: 'Failed to update password' });
  }
});

router.patch('/admin/profile', requireAdmin(), async (req: AuthRequest, res) => {
  try {
    const parsed = adminChangeProfileSchema.safeParse(req.body);
    if (!parsed.success) {
      return res.status(400).json({
        error: parsed.error.issues[0]?.message || 'Invalid administrator profile details',
      });
    }

    const [user] = await db.select().from(users).where(eq(users.id, req.currentUser!.id));
    if (!user || !user.passwordHash) {
      return res.status(400).json({ error: 'Password authentication is not configured for this account' });
    }

    const valid = await bcrypt.compare(parsed.data.currentPassword, user.passwordHash);
    if (!valid) {
      return res.status(401).json({ error: 'Current password is incorrect' });
    }

    const updates: Record<string, unknown> = { updatedAt: new Date() };

    if (parsed.data.fullName !== undefined) {
      const nextName = parsed.data.fullName.trim();
      const allAdmins = (await db.select().from(users)).filter(
        (u) => u.id !== user.id && isAdminRole(u.role)
      );
      const nameCollision = allAdmins.some(
        (u) => (u.fullName || '').trim().toLowerCase() === nextName.toLowerCase()
      );
      if (nameCollision) {
        return res.status(409).json({ error: 'Another administrator already uses this username' });
      }
      updates.fullName = nextName;
    }

    if (parsed.data.email !== undefined) {
      const nextEmail = parsed.data.email.trim().toLowerCase();
      const [existingEmail] = await db
        .select()
        .from(users)
        .where(and(eq(users.email, nextEmail), ne(users.id, user.id)));
      if (existingEmail) {
        return res.status(409).json({ error: 'Email address is already linked to another account' });
      }
      updates.email = nextEmail;
    }

    if (parsed.data.phone !== undefined) {
      const nextPhone = parsed.data.phone ? parsed.data.phone.trim() : null;
      if (nextPhone) {
        const [existingPhone] = await db
          .select()
          .from(users)
          .where(and(eq(users.phone, nextPhone), ne(users.id, user.id)));
        if (existingPhone) {
          return res.status(409).json({ error: 'Phone number is already linked to another account' });
        }
      }
      updates.phone = nextPhone;
    }

    const [updated] = await db
      .update(users)
      .set(updates)
      .where(eq(users.id, user.id))
      .returning();

    await recordAuditLog({
      actor: req.currentUser,
      action: 'admin.profile_updated',
      entityType: 'user',
      entityId: user.id,
      details: {
        fullName: updated.fullName,
        email: updated.email,
      },
      ipAddress: req.ip || '',
    });

    flushDatabaseSync();

    res.json({
      ok: true,
      message: 'Admin username and credentials updated successfully.',
      user: {
        id: updated.id,
        uid: updated.uid,
        email: updated.email,
        phone: updated.phone,
        fullName: updated.fullName,
        avatarUrl: updated.avatarUrl,
        role: updated.role,
        allowedWebsiteIds: updated.allowedWebsiteIds ?? null,
        emailVerified: updated.emailVerified,
        status: updated.status,
      },
    });
  } catch (err: any) {
    if (err?.code === '23505') {
      return res.status(409).json({ error: 'Email or phone already exists' });
    }
    console.error('Admin profile update error:', err);
    res.status(500).json({ error: 'Failed to update admin username and email' });
  }
});

export default router;
