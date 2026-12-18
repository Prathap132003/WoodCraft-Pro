import * as Crypto from 'expo-crypto';

// Shared packages call crypto.randomUUID() (offline op ids, storage paths).
// Hermes does not provide it, so back it with expo-crypto.
const g = globalThis as { crypto?: { randomUUID?: () => string } };
if (!g.crypto) g.crypto = {};
if (!g.crypto.randomUUID) g.crypto.randomUUID = () => Crypto.randomUUID();
