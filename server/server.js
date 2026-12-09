import 'dotenv/config';
import app from './app.js';
import { connectDB, disconnectDB } from './config/db.js';
import { configureCloudinary } from './config/cloudinary.js';

const PORT = Number(process.env.PORT) || 5000;
let server;
let isShuttingDown = false;

const gracefulShutdown = async (signal, exitCode = 0) => {
  if (isShuttingDown) {
    return;
  }
  isShuttingDown = true;

  console.info(`[Server] Received ${signal}. Shutting down gracefully...`);

  const forceExitTimer = setTimeout(() => {
    console.error('[Server] Forced shutdown after timeout');
    process.exit(1);
  }, 10000);
  forceExitTimer.unref();

  try {
    if (server) {
      await new Promise((resolve, reject) => {
        server.close((err) => (err ? reject(err) : resolve()));
      });
      console.info('[Server] HTTP server closed');
    }

    await disconnectDB();
    clearTimeout(forceExitTimer);
    process.exit(exitCode);
  } catch (error) {
    console.error(`[Server] Error during shutdown: ${error.message}`);
    process.exit(1);
  }
};

process.on('SIGINT', () => gracefulShutdown('SIGINT', 0));
process.on('SIGTERM', () => gracefulShutdown('SIGTERM', 0));

process.on('unhandledRejection', (reason) => {
  console.error('[Server] Unhandled Promise Rejection:', reason);
  gracefulShutdown('unhandledRejection', 1);
});

process.on('uncaughtException', (error) => {
  console.error('[Server] Uncaught Exception:', error);
  gracefulShutdown('uncaughtException', 1);
});

const warnProductionConfig = () => {
  if (process.env.RENDER === 'true' && process.env.NODE_ENV !== 'production') {
    console.warn(
      `[Security Warning] Render environment detected with NODE_ENV="${process.env.NODE_ENV || 'development'}". Set NODE_ENV=production on Render.`
    );
  }
  if (
    process.env.NODE_ENV === 'production' &&
    (!process.env.CLIENT_URL || !process.env.ADMIN_URL)
  ) {
    console.warn(
      '[Security Warning] CLIENT_URL and/or ADMIN_URL are missing in production; CORS requests from browsers will be blocked.'
    );
  }
};

const startServer = async () => {
  try {
    warnProductionConfig();
    await connectDB();
    configureCloudinary();

    server = app.listen(PORT, () => {
      console.info(
        `[Server] Running in ${process.env.NODE_ENV || 'development'} mode on port ${PORT}`
      );
    });
  } catch (error) {
    console.error(`[Server] Startup aborted: ${error.message}`);
    process.exit(1);
  }
};

startServer();
