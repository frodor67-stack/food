import express, { type Request, Response, NextFunction } from "express";
import { registerRoutes } from "./routes";
import { setupVite, serveStatic, log } from "./vite";
import { startEmailScheduler } from "./email-scheduler";
import { startFtpScheduler } from "./ftp-scheduler";

const app = express();
app.use(express.json({ limit: '50mb' }));
app.use(express.urlencoded({ extended: false, limit: '50mb' }));

app.use((req, res, next) => {
  const start = Date.now();
  const path = req.path;
  let capturedJsonResponse: Record<string, any> | undefined = undefined;

  const originalResJson = res.json;
  res.json = function (bodyJson, ...args) {
    capturedJsonResponse = bodyJson;
    return originalResJson.apply(res, [bodyJson, ...args]);
  };

  res.on("finish", () => {
    const duration = Date.now() - start;
    if (path.startsWith("/api")) {
      let logLine = `${req.method} ${path} ${res.statusCode} in ${duration}ms`;
      if (capturedJsonResponse) {
        logLine += ` :: ${JSON.stringify(capturedJsonResponse)}`;
      }

      if (logLine.length > 80) {
        logLine = logLine.slice(0, 79) + "…";
      }

      log(logLine);
    }
  });

  next();
});

(async () => {
  try {
    log("Starting application...");
    log(`Environment: ${app.get("env")}`);
    log(`NODE_ENV: ${process.env.NODE_ENV}`);
    
    // Verify critical environment variables
    if (!process.env.DATABASE_URL) {
      throw new Error("DATABASE_URL environment variable is not set");
    }
    log("DATABASE_URL is configured");
    
    // Register routes and create HTTP server
    log("Registering routes...");
    const server = await registerRoutes(app);
    log("Routes registered successfully");

    // Start email scheduler for automatic report delivery
    log("Starting email scheduler...");
    startEmailScheduler();
    log("Email scheduler started");

    // Start FTP scheduler for automatic employee synchronization
    log("Starting FTP scheduler...");
    try {
      await startFtpScheduler();
      log("FTP scheduler started");
    } catch (error: any) {
      log(`Warning: FTP scheduler failed to start: ${error.message}`, "error");
      log("Application will continue without FTP synchronization");
    }

    app.use((err: any, _req: Request, res: Response, _next: NextFunction) => {
      const status = err.status || err.statusCode || 500;
      const message = err.message || "Internal Server Error";
      
      log(`Error: ${message}`, "error");
      res.status(status).json({ message });
    });

    // importantly only setup vite in development and after
    // setting up all the other routes so the catch-all route
    // doesn't interfere with the other routes
    if (app.get("env") === "development") {
      log("Setting up Vite development server...");
      await setupVite(app, server);
      log("Vite setup complete");
    } else {
      log("Setting up static file serving for production...");
      serveStatic(app);
      log("Static file serving configured");
    }

    // ALWAYS serve the app on port 5000
    // this serves both the API and the client.
    // It is the only port that is not firewalled.
    const port = 5000;
    log(`Attempting to bind to 0.0.0.0:${port}...`);
    
    server.listen({
      port,
      host: "0.0.0.0",
      reusePort: true,
    }, () => {
      log(`✓ Server successfully started and listening on port ${port}`);
      log(`✓ Application is ready to accept connections`);
    });
    
    // Handle server errors
    server.on('error', (error: any) => {
      log(`Server error: ${error.message}`, "error");
      if (error.code === 'EADDRINUSE') {
        log(`Port ${port} is already in use`, "error");
      }
      process.exit(1);
    });
    
  } catch (error: any) {
    log(`Fatal error during startup: ${error.message}`, "error");
    log(`Stack trace: ${error.stack}`, "error");
    process.exit(1);
  }
})();
