import fs from "node:fs";
import path from "node:path";

const SHEET_ID = "1IWu4HazThnUGoZti_hHFPu5QKc28GVAaXFOLiTHYnSo";
const GID = "390986437";
const SHEET_URL = `https://docs.google.com/spreadsheets/d/${SHEET_ID}/gviz/tq?tqx=out:json&gid=${GID}`;
const BLOG_FEED_URL =
  "https://futuristiciox.blogspot.com/feeds/posts/default?alt=json&max-results=500";

async function main() {
  console.log("Fetching live FuturisticIOx Google Sheet catalog...");
  const sheetRes = await fetch(SHEET_URL);
  if (!sheetRes.ok) throw new Error(`Sheet HTTP ${sheetRes.status}`);
  const sheetText = await sheetRes.text();
  const sheetJson = JSON.parse(sheetText.substring(47, sheetText.length - 2));
  const rawRows = sheetJson.table.rows.map((r) =>
    r.c.map((c) => (c ? c.v : ""))
  );
  console.log(`Fetched ${rawRows.length} catalog rows from Google Sheets.`);

  console.log("Fetching live Blogger posts feed...");
  const blogRes = await fetch(BLOG_FEED_URL);
  if (!blogRes.ok) throw new Error(`Blog HTTP ${blogRes.status}`);
  const blogJson = await blogRes.json();
  const entries = blogJson.feed?.entry || [];
  console.log(`Fetched ${entries.length} blog posts from Blogger.`);

  const snapshotDir = path.join(process.cwd(), "scripts", "snapshots");
  fs.mkdirSync(snapshotDir, { recursive: true });
  fs.writeFileSync(
    path.join(snapshotDir, "sheet-latest.json"),
    JSON.stringify({ syncedAt: new Date().toISOString(), rows: rawRows }, null, 2)
  );
  fs.writeFileSync(
    path.join(snapshotDir, "posts-latest.json"),
    JSON.stringify({ syncedAt: new Date().toISOString(), entries }, null, 2)
  );
  console.log("Snapshots saved to scripts/snapshots/.");
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
