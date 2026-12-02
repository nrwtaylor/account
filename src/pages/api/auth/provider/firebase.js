import { enforceRateLimit } from '../../../../server/rateLimit';
import { signInWithProviderAccessToken, lookupAccount, verifyFirebaseToken } from '../../../../server/firebaseIdentity';
import { createSession } from '../../../../server/session';
import { getAdminDb } from '../../../../server/admin';
import { FieldValue } from 'firebase-admin/firestore';

export default async function handler(req, res) {
  if (req.method !== 'POST') return res.status(405).end();
  if (!await enforceRateLimit(req, 'provider-login', 10, 300)) {
    return res.status(429).json({ error: 'rate_limited' });
  }

  try {
    const { provider, accessToken } = req.body || {};
    if (provider !== 'google' || typeof accessToken !== 'string') {
      return res.status(400).json({ error: 'invalid_provider_request' });
    }

    const firebaseAuth = await signInWithProviderAccessToken('google.com', accessToken);
    const decoded = await verifyFirebaseToken(firebaseAuth.idToken);
    const account = await lookupAccount(firebaseAuth.idToken);
    const firebaseUser = account.users?.[0] || {};
    const db = getAdminDb();
    const profileRef = db.collection('users').doc(decoded.uid);
    const existing = await profileRef.get();
    const displayName = firebaseUser.displayName || '';
    const email = firebaseUser.email || decoded.email || '';

    if (!existing.exists) {
      await profileRef.set({
        email,
        name: displayName,
        displayName,
        createdAt: FieldValue.serverTimestamp(),
        updatedAt: FieldValue.serverTimestamp(),
        emailVerified: !!firebaseUser.emailVerified,
        preferences: { productUpdates: false }
      }, { merge: true });
    } else {
      await profileRef.set({
        email,
        updatedAt: FieldValue.serverTimestamp(),
        ...(displayName ? { displayName } : {})
      }, { merge: true });
    }

    await db.collection('auditEvents').add({
      type: 'auth.login.provider',
      provider: 'google',
      userId: decoded.uid,
      createdAt: FieldValue.serverTimestamp()
    });

    const profile = (await profileRef.get()).data() || {};
    const session = await createSession({
      uid: decoded.uid,
      email,
      firebaseIdToken: firebaseAuth.idToken,
      firebaseRefreshToken: firebaseAuth.refreshToken
    });

    return res.status(200).json({
      session: session.handle,
      expiresAt: session.expiresAt,
      user: {
        uid: decoded.uid,
        email,
        emailVerified: !!firebaseUser.emailVerified,
        name: profile.name || displayName,
        displayName: profile.displayName || displayName
      }
    });
  } catch (error) {
    return res.status(401).json({
      error: error.code || 'provider_login_failed',
      message: error.message || 'Unable to sign in with Google.'
    });
  }
}
