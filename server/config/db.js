import mongoose from 'mongoose';

let listenersRegistered = false;

/**
 * Register MongoDB connection lifecycle listeners once.
 */
const registerConnectionListeners = () => {
  if (listenersRegistered) {
    return;
  }

  mongoose.connection.on('connected', () => {
    console.info(
      `[DB] MongoDB connected: ${mongoose.connection.host}/${mongoose.connection.name}`
    );
  });

  mongoose.connection.on('error', (err) => {
    console.error(`[DB] MongoDB runtime error: ${err.message}`);
  });

  mongoose.connection.on('disconnected', () => {
    console.warn('[DB] MongoDB disconnected');
  });

  listenersRegistered = true;
};

/**
 * Extract non-sensitive target metadata (scheme, hostname, db name) from a Mongo URI.
 * Never returns or logs username, password, or query secrets.
 *
 * @param {string} mongoUri
 * @returns {string}
 */
const getSafeTargetLabel = (mongoUri) => {
  try {
    const parsed = new URL(mongoUri);
    const dbName = parsed.pathname && parsed.pathname !== '/' ? parsed.pathname : '';
    return `${parsed.protocol}//${parsed.hostname}${dbName}`;
  } catch {
    return 'invalid-uri-format';
  }
};

/**
 * Log safe, actionable diagnostics when initial MongoDB connection fails.
 *
 * @param {Error & { code?: string, reason?: { type?: string, servers?: Map } }} error
 * @param {string} safeTarget
 */
const logConnectionDiagnostics = (error, safeTarget) => {
  console.error(`[DB] Initial MongoDB connection failed for ${safeTarget}`);
  console.error(`[DB] Error (${error.name || 'Error'}): ${error.message}`);

  if (error.reason?.type) {
    console.error(`[DB] Topology state: ${error.reason.type}`);
  }

  if (error.reason?.servers instanceof Map) {
    for (const [address, desc] of error.reason.servers.entries()) {
      const shardErr = desc.error?.message ? ` (${desc.error.message})` : '';
      console.error(`[DB] Shard ${address}: ${desc.type}${shardErr}`);
    }
  }

  const msg = String(error.message || '').toLowerCase();
  if (error.code === 'ENOTFOUND' || msg.includes('querysrv') || msg.includes('enotfound')) {
    console.error(
      '[DB] Hint: DNS/SRV resolution failed. Check the cluster hostname in MONGO_URI and your local DNS settings.'
    );
  } else if (msg.includes('authentication failed') || msg.includes('bad auth') || error.code === 8000) {
    console.error(
      '[DB] Hint: Database authentication failed. Verify the Atlas database username/password in MONGO_URI.'
    );
  } else if (
    error.name === 'MongooseServerSelectionError' ||
    error.name === 'MongoServerSelectionError' ||
    error.reason?.type === 'ReplicaSetNoPrimary'
  ) {
    console.error(
      '[DB] Hint: Could not reach Atlas replica set primary. Common causes: your current public IP is not on MongoDB Atlas Network Access IP Access List, the Atlas cluster is paused, or TLS on port 27017 is blocked.'
    );
  }
};

/**
 * Establish a reusable MongoDB Atlas connection via Mongoose.
 * Throws if MONGO_URI is missing or connection fails so the server does not start.
 *
 * @returns {Promise<typeof mongoose>}
 */
export const connectDB = async () => {
  const mongoUri = process.env.MONGO_URI?.trim();

  if (!mongoUri) {
    throw new Error('MONGO_URI environment variable is missing or empty');
  }

  // Reuse existing active connection
  if (mongoose.connection.readyState === 1) {
    return mongoose;
  }

  // Enforce strict schema query casting (NoSQL operator injection is blocked at Express layer via express5Sanitize;
  // global Mongoose sanitizeFilter is omitted because it rewrites trusted server-side $gt/$in/$ne/$expr operators into $eq)
  mongoose.set('strictQuery', true);

  registerConnectionListeners();

  const safeTarget = getSafeTargetLabel(mongoUri);
  console.info(`[DB] Connecting to ${safeTarget}...`);

  try {
    const conn = await mongoose.connect(mongoUri, {
      serverSelectionTimeoutMS: 10000,
      socketTimeoutMS: 45000,
    });
    return conn;
  } catch (error) {
    logConnectionDiagnostics(error, safeTarget);
    throw error;
  }
};

/**
 * Close the MongoDB connection cleanly during graceful shutdown.
 *
 * @returns {Promise<void>}
 */
export const disconnectDB = async () => {
  if (mongoose.connection.readyState !== 0) {
    await mongoose.connection.close();
    console.info('[DB] MongoDB connection closed');
  }
};

export default connectDB;
