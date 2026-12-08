const http = require("http");
const fs = require("fs");
const path = require("path");
const crypto = require("crypto");

const PORT = process.env.PORT || 8000;
const ROOT = __dirname;
const DB_PATH = path.join(ROOT, "data", "db.json");
const GOOGLE_CLIENT_ID = String(process.env.GOOGLE_CLIENT_ID || "").trim();
const ALLOWED_GOOGLE_AUDIENCES = GOOGLE_CLIENT_ID
  ? GOOGLE_CLIENT_ID.split(",").map(v => v.trim()).filter(Boolean)
  : [];

const sessions = new Map();

const DEFAULT_USERS = [
  {
    id: "u-admin",
    name: "Admin",
    email: "admin@krishi.ai",
    aadhar: "999988887777",
    password: "admin123",
    role: "admin",
    provider: "local",
    createdAt: new Date().toISOString()
  },
  {
    id: "u-farmer",
    name: "Farmer",
    email: "farmer@krishi.ai",
    aadhar: "111122223333",
    password: "farmer123",
    role: "farmer",
    provider: "local",
    createdAt: new Date().toISOString()
  }
];

function contentType(filePath) {
  const ext = path.extname(filePath).toLowerCase();
  return {
    ".html": "text/html; charset=utf-8",
    ".css": "text/css; charset=utf-8",
    ".js": "application/javascript; charset=utf-8",
    ".json": "application/json; charset=utf-8",
    ".png": "image/png",
    ".jpg": "image/jpeg",
    ".jpeg": "image/jpeg",
    ".svg": "image/svg+xml",
    ".bin": "application/octet-stream"
  }[ext] || "application/octet-stream";
}

function readDb() {
  try {
    const raw = fs.readFileSync(DB_PATH, "utf-8");
    const db = JSON.parse(raw);
    db.scans = Array.isArray(db.scans) ? db.scans : [];
    db.messages = Array.isArray(db.messages) ? db.messages : [];
    db.users = Array.isArray(db.users) ? db.users : [...DEFAULT_USERS];
    return db;
  } catch (_e) {
    return { scans: [], messages: [], users: [...DEFAULT_USERS] };
  }
}

function writeDb(db) {
  fs.writeFileSync(DB_PATH, JSON.stringify(db, null, 2));
}

function sendJson(res, code, payload) {
  res.writeHead(code, {
    "Content-Type": "application/json; charset=utf-8",
    "Access-Control-Allow-Origin": "*",
    "Access-Control-Allow-Methods": "GET,POST,OPTIONS",
    "Access-Control-Allow-Headers": "Content-Type,Authorization"
  });
  res.end(JSON.stringify(payload));
}

function parseBody(req) {
  return new Promise((resolve, reject) => {
    let data = "";
    req.on("data", chunk => {
      data += chunk;
      if (data.length > 1e6) {
        reject(new Error("Payload too large"));
      }
    });
    req.on("end", () => {
      if (!data) return resolve({});
      try {
        resolve(JSON.parse(data));
      } catch (e) {
        reject(e);
      }
    });
    req.on("error", reject);
  });
}

function authFromHeader(req) {
  const auth = req.headers.authorization || "";
  const token = auth.startsWith("Bearer ") ? auth.slice(7) : "";
  return sessions.get(token) || null;
}

function sanitizeUser(user) {
  return {
    id: user.id,
    name: user.name,
    email: user.email,
    aadhar: user.aadhar,
    role: user.role,
    provider: user.provider || "local"
  };
}

function findUser(db, identifier) {
  const raw = String(identifier || "").trim();
  const key = raw.toLowerCase();
  const aadhaarDigits = raw.replace(/\D/g, "");
  const canUseAadhaar = aadhaarDigits.length === 12;
  return db.users.find(user => {
    const emailMatch = String(user.email || "").toLowerCase() === key;
    const aadharMatch = canUseAadhaar && String(user.aadhar || "") === aadhaarDigits;
    return emailMatch || aadharMatch;
  });
}

async function verifyGoogleIdToken(idToken) {
  if (!ALLOWED_GOOGLE_AUDIENCES.length) {
    return { ok: false, message: "Google login is not configured on server" };
  }

  const tokenInfoUrl = "https://oauth2.googleapis.com/tokeninfo?id_token=" + encodeURIComponent(idToken);
  let response;
  try {
    response = await fetch(tokenInfoUrl);
  } catch (_e) {
    return { ok: false, message: "Failed to reach Google token verification service" };
  }

  if (!response.ok) {
    return { ok: false, message: "Invalid Google token" };
  }

  let payload;
  try {
    payload = await response.json();
  } catch (_e) {
    return { ok: false, message: "Invalid Google token payload" };
  }

  if (!ALLOWED_GOOGLE_AUDIENCES.includes(String(payload.aud || ""))) {
    return { ok: false, message: "Google token audience mismatch" };
  }

  const email = String(payload.email || "").toLowerCase().trim();
  const emailVerified = payload.email_verified === true || payload.email_verified === "true";
  if (!email || !emailVerified) {
    return { ok: false, message: "Google account email is not verified" };
  }

  return {
    ok: true,
    profile: {
      googleSub: String(payload.sub || ""),
      name: String(payload.name || "Google User"),
      email
    }
  };
}

function handleApi(req, res, urlPath) {
  if (req.method === "OPTIONS") return sendJson(res, 200, { ok: true });

  if (urlPath === "/api/health" && req.method === "GET") {
    return sendJson(res, 200, { ok: true, service: "krishi-api" });
  }

  if (urlPath === "/api/config" && req.method === "GET") {
    return sendJson(res, 200, {
      ok: true,
      googleEnabled: ALLOWED_GOOGLE_AUDIENCES.length > 0,
      googleClientId: ALLOWED_GOOGLE_AUDIENCES[0] || ""
    });
  }

  if (urlPath === "/api/login" && req.method === "POST") {
    return parseBody(req)
      .then(body => {
        const db = readDb();
        const identifier = String(body.identifier || body.email || body.aadhar || "").trim();
        const password = String(body.password || "");
        const user = findUser(db, identifier);
        if (!user || user.password !== password) {
          return sendJson(res, 401, { ok: false, message: "Invalid credentials" });
        }

        const token = crypto.randomBytes(24).toString("hex");
        const session = sanitizeUser(user);
        sessions.set(token, session);

        return sendJson(res, 200, {
          ok: true,
          token,
          user: session
        });
      })
      .catch(() => sendJson(res, 400, { ok: false, message: "Invalid request body" }));
  }

  if (urlPath === "/api/signup" && req.method === "POST") {
    return parseBody(req)
      .then(body => {
        const db = readDb();
        const name = String(body.name || "").trim();
        const email = String(body.email || "").toLowerCase().trim();
        const aadhar = String(body.aadhar || "").replace(/\D/g, "");
        const password = String(body.password || "");
        const role = String(body.role || "farmer");

        if (!name || !email || !aadhar || !password) {
          return sendJson(res, 400, { ok: false, message: "Name, email, Aadhaar, and password are required" });
        }
        if (aadhar.length !== 12) {
          return sendJson(res, 400, { ok: false, message: "Aadhaar must be 12 digits" });
        }
        if (db.users.some(u => String(u.email || "").toLowerCase() === email)) {
          return sendJson(res, 409, { ok: false, message: "Email already registered" });
        }
        if (db.users.some(u => String(u.aadhar || "") === aadhar)) {
          return sendJson(res, 409, { ok: false, message: "Aadhaar already registered" });
        }

        const user = {
          id: crypto.randomUUID(),
          name,
          email,
          aadhar,
          password,
          role: role === "admin" ? "admin" : "farmer",
          provider: "local",
          createdAt: new Date().toISOString()
        };
        db.users.unshift(user);
        writeDb(db);

        return sendJson(res, 201, { ok: true, user: sanitizeUser(user) });
      })
      .catch(() => sendJson(res, 400, { ok: false, message: "Invalid request body" }));
  }

  if (urlPath === "/api/social-signup" && req.method === "POST") {
    return parseBody(req)
      .then(body => {
        const db = readDb();
        const provider = String(body.provider || "").toLowerCase().trim();
        const allowed = ["google", "microsoft", "facebook"];
        if (!allowed.includes(provider)) {
          return sendJson(res, 400, { ok: false, message: "Unsupported provider" });
        }

        const name = String(body.name || provider + " user").trim();
        const email = String(body.email || "").toLowerCase().trim();
        if (!email) {
          return sendJson(res, 400, { ok: false, message: "Email is required for social signup" });
        }

        let user = db.users.find(u => String(u.email || "").toLowerCase() === email);
        if (!user) {
          user = {
            id: crypto.randomUUID(),
            name,
            email,
            aadhar: "",
            password: "",
            role: "farmer",
            provider,
            createdAt: new Date().toISOString()
          };
          db.users.unshift(user);
          writeDb(db);
        }

        const token = crypto.randomBytes(24).toString("hex");
        const session = sanitizeUser(user);
        sessions.set(token, session);

        return sendJson(res, 200, { ok: true, token, user: session });
      })
      .catch(() => sendJson(res, 400, { ok: false, message: "Invalid request body" }));
  }

  if (urlPath === "/api/auth/google" && req.method === "POST") {
    return parseBody(req)
      .then(async body => {
        const credential = String(body.credential || "").trim();
        if (!credential) {
          return sendJson(res, 400, { ok: false, message: "Google credential is required" });
        }

        const verified = await verifyGoogleIdToken(credential);
        if (!verified.ok) {
          return sendJson(res, 401, { ok: false, message: verified.message });
        }

        const db = readDb();
        let user = db.users.find(u => String(u.email || "").toLowerCase() === verified.profile.email);
        if (!user) {
          user = {
            id: crypto.randomUUID(),
            name: verified.profile.name,
            email: verified.profile.email,
            aadhar: "",
            password: "",
            role: "farmer",
            provider: "google",
            googleSub: verified.profile.googleSub,
            createdAt: new Date().toISOString()
          };
          db.users.unshift(user);
          writeDb(db);
        } else {
          user.provider = "google";
          user.googleSub = verified.profile.googleSub;
          if (!user.name) user.name = verified.profile.name;
          writeDb(db);
        }

        const token = crypto.randomBytes(24).toString("hex");
        const session = sanitizeUser(user);
        sessions.set(token, session);

        return sendJson(res, 200, { ok: true, token, user: session });
      })
      .catch(() => sendJson(res, 400, { ok: false, message: "Invalid request body" }));
  }

  if (urlPath === "/api/scans" && req.method === "POST") {
    return parseBody(req)
      .then(body => {
        const db = readDb();
        const scan = {
          id: crypto.randomUUID(),
          disease: String(body.disease || "Unknown"),
          confidence: Number(body.confidence || 0),
          cause: String(body.cause || ""),
          treatment: Array.isArray(body.treatment) ? body.treatment : [String(body.treatment || "")],
          topPredictions: Array.isArray(body.topPredictions) ? body.topPredictions : [],
          timestamp: new Date().toISOString()
        };
        db.scans.unshift(scan);
        db.scans = db.scans.slice(0, 500);
        writeDb(db);
        return sendJson(res, 201, { ok: true, scan });
      })
      .catch(() => sendJson(res, 400, { ok: false, message: "Invalid request body" }));
  }

  if (urlPath === "/api/scans" && req.method === "GET") {
    const session = authFromHeader(req);
    if (!session || session.role !== "admin") {
      return sendJson(res, 403, { ok: false, message: "Admin login required" });
    }
    const db = readDb();
    return sendJson(res, 200, { ok: true, scans: db.scans });
  }

  if (urlPath === "/api/messages" && req.method === "POST") {
    return parseBody(req)
      .then(body => {
        const db = readDb();
        const message = {
          id: crypto.randomUUID(),
          name: String(body.name || ""),
          email: String(body.email || ""),
          type: String(body.type || "General"),
          message: String(body.message || ""),
          timestamp: new Date().toISOString()
        };
        db.messages.unshift(message);
        db.messages = db.messages.slice(0, 500);
        writeDb(db);
        return sendJson(res, 201, { ok: true, message });
      })
      .catch(() => sendJson(res, 400, { ok: false, message: "Invalid request body" }));
  }

  if (urlPath === "/api/messages" && req.method === "GET") {
    const session = authFromHeader(req);
    if (!session || session.role !== "admin") {
      return sendJson(res, 403, { ok: false, message: "Admin login required" });
    }
    const db = readDb();
    return sendJson(res, 200, { ok: true, messages: db.messages });
  }

  if (urlPath === "/api/users" && req.method === "GET") {
    const session = authFromHeader(req);
    if (!session || session.role !== "admin") {
      return sendJson(res, 403, { ok: false, message: "Admin login required" });
    }
    const db = readDb();
    return sendJson(res, 200, { ok: true, users: db.users.map(sanitizeUser) });
  }

  return sendJson(res, 404, { ok: false, message: "Not found" });
}

function safePath(urlPath) {
  const clean = decodeURIComponent(urlPath.split("?")[0]);
  const rel = clean === "/" ? "/index.html" : clean;
  const resolved = path.normalize(path.join(ROOT, rel));
  if (!resolved.startsWith(ROOT)) return null;
  return resolved;
}

const server = http.createServer((req, res) => {
  const urlPath = req.url.split("?")[0];

  if (urlPath.startsWith("/api/")) {
    return handleApi(req, res, urlPath);
  }

  const filePath = safePath(urlPath);
  if (!filePath) {
    res.writeHead(403);
    return res.end("Forbidden");
  }

  fs.readFile(filePath, (err, data) => {
    if (err) {
      res.writeHead(404, { "Content-Type": "text/plain; charset=utf-8" });
      return res.end("Not found");
    }
    res.writeHead(200, { "Content-Type": contentType(filePath) });
    res.end(data);
  });
});

server.listen(PORT, () => {
  console.log(`Krishi server running at http://localhost:${PORT}`);
  console.log("Admin login: admin@krishi.ai / admin123");
  console.log("Farmer login: farmer@krishi.ai / farmer123 or Aadhaar 111122223333");
  if (ALLOWED_GOOGLE_AUDIENCES.length) {
    console.log("Google OAuth enabled for client ID:", ALLOWED_GOOGLE_AUDIENCES[0]);
  } else {
    console.log("Google OAuth disabled. Set GOOGLE_CLIENT_ID to enable.");
  }
});
