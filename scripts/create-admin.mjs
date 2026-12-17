import fs from "node:fs";
import path from "node:path";
import { spawnSync } from "node:child_process";

function loadEnvLocal() {
  const candidates = [
    path.join(process.cwd(), "packages", "convex", ".env.local"),
    path.join(process.cwd(), ".env.local"),
  ];
  for (const envPath of candidates) {
    if (!fs.existsSync(envPath)) continue;
    const lines = fs.readFileSync(envPath, "utf8").split(/\r?\n/);
    for (const line of lines) {
      const trimmed = line.trim();
      if (!trimmed || trimmed.startsWith("#")) continue;
      const eq = trimmed.indexOf("=");
      if (eq <= 0) continue;
      const key = trimmed.slice(0, eq).trim();
      let val = trimmed.slice(eq + 1).trim();
      if (
        (val.startsWith('"') && val.endsWith('"')) ||
        (val.startsWith("'") && val.endsWith("'"))
      ) {
        val = val.slice(1, -1);
      } else {
        const commentIdx = val.indexOf(" #");
        if (commentIdx !== -1) {
          val = val.slice(0, commentIdx).trim();
        }
      }
      if (!(key in process.env)) {
        process.env[key] = val;
      }
    }
  }
}

function getArg(flag) {
  const idx = process.argv.indexOf(flag);
  if (idx !== -1 && idx + 1 < process.argv.length) {
    return process.argv[idx + 1];
  }
  return "";
}

async function main() {
  loadEnvLocal();
  const username = getArg("--username") || process.env.FIOX_ADMIN_USERNAME || "";
  const password = getArg("--password") || process.env.FIOX_ADMIN_PASSWORD || "";
  const email = getArg("--email") || process.env.FIOX_ADMIN_EMAIL || "";
  const displayName = getArg("--name") || process.env.FIOX_ADMIN_NAME || username;
  const role = getArg("--role") === "admin" ? "admin" : "owner";
  const setEmailOnly = process.argv.includes("--set-email");
  const isProd = process.argv.includes("--prod");
  const prodFlags = isProd ? ["--prod"] : [];

  const convexDir = path.join(process.cwd(), "packages", "convex");
  const convexBin = path.join(
    process.cwd(),
    "node_modules",
    "convex",
    "bin",
    "main.js"
  );

  if (setEmailOnly) {
    if (!username || !email) {
      console.error(
        "Usage: npm run admin:create -- --set-email --username <user> --email <email>"
      );
      process.exit(1);
    }
    const payload = JSON.stringify({ username, email });
    const result = spawnSync(
      process.execPath,
      [convexBin, "run", ...prodFlags, "users:setEmailInternal", payload],
      { cwd: convexDir, stdio: "inherit" }
    );
    if (result.error) {
      console.error("Failed to invoke Convex CLI:", result.error);
      process.exit(1);
    }
    process.exit(result.status ?? 0);
  }

  if (!username || !password) {
    console.error(
      "Usage: npm run admin:create -- --username <user> --password <pass> [--email <email>] [--name \"Display Name\"] [--role owner|admin]"
    );
    process.exit(1);
  }
  if (password.length < 10) {
    console.error(
      "Error: Password must be at least 10 characters long (and not a common password like 1234567890)."
    );
    process.exit(1);
  }

  const payload = JSON.stringify({
    username,
    password,
    ...(email ? { email } : {}),
    displayName,
    role,
  });

  const result = spawnSync(
    process.execPath,
    [convexBin, "run", ...prodFlags, "users:createAccountInternal", payload],
    {
      cwd: convexDir,
      stdio: "inherit",
    }
  );

  if (result.error) {
    console.error("Failed to invoke Convex CLI:", result.error);
    process.exit(1);
  }
  if (result.status !== 0) {
    process.exit(result.status ?? 1);
  }
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
