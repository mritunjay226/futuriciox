import fs from "node:fs";
import path from "node:path";
import { ConvexHttpClient } from "convex/browser";
import { api } from "../packages/convex/convex/_generated/api.js";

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

const HERO_SPOTLIGHTS = [
  {
    order: 0,
    sku: "F01297",
    slug: "ai-hat-official-raspberry-pi-ai-hat-26-tops-f01297",
    shortTab: "01 AI HAT+ 26T",
    titleLines: ["AI HAT+", "26 TOPS", "HAILO-8"],
    name: "Official Raspberry Pi AI HAT+ 26 TOPS",
    price: 16940,
    tag: "26 TOPS · Hailo-8",
    stockLabel: "In Stock (5 units)",
    desc: "Plug-and-play 26 TOPS PCIe Gen 3 neural accelerator for Raspberry Pi 5 vision pipelines.",
    heroImage: "/images/hero/F01297.png",
    specs: [
      "Flagship Hailo-8 AI accelerator (26 TOPS INT8)",
      "Runs concurrent multi-stream vision & pose models",
      "Official HAT+ compliant with onboard EEPROM",
      "Direct fit for Raspberry Pi 5 active cooler stack",
    ],
  },
  {
    order: 1,
    sku: "F01298",
    slug: "ai-hat-official-raspberry-pi-ai-hat-13-tops-f01298",
    shortTab: "02 AI HAT+ 13T",
    titleLines: ["AI HAT+", "13 TOPS", "HAILO-8L"],
    name: "Official Raspberry Pi AI HAT+ 13 TOPS",
    price: 10450,
    tag: "13 TOPS · Hailo-8L",
    stockLabel: "In Stock (5 units)",
    desc: "Compact 13 TOPS edge AI compute module with 16mm stacking header for Raspberry Pi 5.",
    heroImage: "/images/hero/F01298.png",
    specs: [
      "Hailo-8L neural network accelerator (13 TOPS INT8)",
      "Native PCIe Gen 3 interface for Raspberry Pi 5",
      "Includes 16mm stacking header, spacers & ribbon cable",
      "Full rpicam-apps & GStreamer AI pipeline integration",
    ],
  },
  {
    order: 2,
    sku: "F01161",
    slug: "amplifier-30w-ahuja-dpa-370-pa-mixer-amplifier-dpa370-with-digital-mp3-player-b-f01161",
    shortTab: "03 Ahuja 30W",
    titleLines: ["AHUJA", "DPA-370", "30W PA"],
    name: "Ahuja DPA-370 30W PA Mixer Amplifier",
    price: 9360,
    tag: "30W RMS · Industrial",
    stockLabel: "In Stock (20 units)",
    desc: "Industrial 30W RMS PA mixer amplifier with Bluetooth/USB MP3 and 220V AC / 12V DC backup.",
    heroImage: "/images/hero/F01161.png",
    specs: [
      "30W RMS continuous output with Bluetooth & USB MP3 player",
      "2 Mic + 1 Aux inputs with independent tone & gain control",
      "Dual 220V AC / 12V DC operation for industrial backup",
      "4Ω / 8Ω / 16Ω & 100V line outputs for facility paging",
    ],
  },
  {
    order: 3,
    sku: "F01098",
    slug: "antenna-868mhz-690mhz-2700mhz-5dbi-lora-antenna-4g-3g-2g-lpwa-magnetic-base-wa-f01098",
    shortTab: "04 LoRa 5dBi",
    titleLines: ["LORA RF", "5DBI", "868MHZ"],
    name: "5dBi 868MHz / 690–2700MHz LoRa Antenna",
    price: 450,
    tag: "5dBi · SMA Mag-Mount",
    stockLabel: "In Stock (20 units)",
    desc: "Wideband 690–2700MHz 5dBi omnidirectional LoRa antenna with SMA magnetic mount.",
    heroImage: "/images/hero/F01098.png",
    specs: [
      "Wideband 690–2700MHz coverage (ideal for IN865 / EU868 LoRa)",
      "5dBi omnidirectional gain with heavy-duty magnetic base",
      "Low-loss coaxial cable terminated with gold-plated SMA Male",
      "Compatible with SX1278, SX1262, 4G/LTE & LPWA gateways",
    ],
  },
];

async function main() {
  loadEnvLocal();
  const convexUrl = process.env.NEXT_PUBLIC_CONVEX_URL;
  if (!convexUrl) {
    throw new Error(
      "NEXT_PUBLIC_CONVEX_URL is not set. Run `npm run dev:convex` first."
    );
  }

  const username = process.env.FIOX_ADMIN_USERNAME;
  const password = process.env.FIOX_ADMIN_PASSWORD;
  if (!username || !password) {
    throw new Error(
      "Set FIOX_ADMIN_USERNAME and FIOX_ADMIN_PASSWORD to run authenticated seeding (provision an owner first via `npm run admin:create`)."
    );
  }

  const client = new ConvexHttpClient(convexUrl);
  const signInRes = await client.mutation(api.auth.signInWithUsernamePassword, {
    username,
    password,
  });
  if (signInRes.status !== "complete") {
    throw new Error(`Admin sign-in failed: ${signInRes.userError.error}`);
  }
  client.setAuth(signInRes.tokens.accessToken);

  const dataDir = path.join(process.cwd(), "apps", "web", "src", "data");
  const categories = JSON.parse(
    fs.readFileSync(path.join(dataDir, "categories.json"), "utf8")
  );
  const products = JSON.parse(
    fs.readFileSync(path.join(dataDir, "products.json"), "utf8")
  );

  console.log(`Seeding ${categories.length} categories to Convex...`);
  for (let idx = 0; idx < categories.length; idx++) {
    const c = categories[idx];
    await client.mutation(api.admin.upsertCategory, {
      slug: c.slug,
      name: c.name,
      short: c.short,
      description: c.description,
      order: idx,
    });
  }

  const BATCH_SIZE = 100;
  let totalInserted = 0;
  let totalUpdated = 0;

  console.log(`Seeding ${products.length} products in batches of ${BATCH_SIZE}...`);
  for (let i = 0; i < products.length; i += BATCH_SIZE) {
    const batch = products.slice(i, i + BATCH_SIZE).map((p) => ({
      sno: Number(p.sno) || 0,
      sku: String(p.sku),
      slug: String(p.slug),
      name: String(p.name),
      rawName: String(p.rawName ?? p.name),
      category: String(p.category),
      categorySlug: String(p.categorySlug),
      price: Number(p.price) || 0,
      stock: Number(p.stock) || 0,
      imageId: String(p.imageId ?? ""),
      imageUrl: String(p.imageUrl ?? ""),
      thumbUrl: String(p.thumbUrl ?? ""),
      specs: Array.isArray(p.specs) ? p.specs.map(String) : [],
      featured: Boolean(p.featured),
    }));

    const res = await client.mutation(api.admin.bulkUpsertProducts, {
      products: batch,
      recalculateCounts: i + BATCH_SIZE >= products.length,
    });
    totalInserted += res.inserted;
    totalUpdated += res.updated;
    process.stdout.write(
      `\r  Progress: ${Math.min(i + BATCH_SIZE, products.length)}/${products.length}`
    );
  }
  console.log(
    `\nDone! Products inserted: ${totalInserted}, updated: ${totalUpdated}`
  );

  console.log(`Seeding ${HERO_SPOTLIGHTS.length} hero spotlights to Convex...`);
  for (const item of HERO_SPOTLIGHTS) {
    await client.mutation(api.admin.saveSpotlight, item);
  }

  const posts = JSON.parse(
    fs.readFileSync(path.join(dataDir, "posts.json"), "utf8")
  );
  console.log(`Seeding ${posts.length} guide posts...`);
  for (let idx = 0; idx < posts.length; idx++) {
    const p = posts[idx];
    await client.mutation(api.admin.upsertPost, {
      order: idx,
      slug: String(p.slug),
      title: String(p.title),
      published: String(p.published ?? ""),
      topic: String(p.topic ?? ""),
      excerpt: String(p.excerpt ?? ""),
      contentHtml: String(p.contentHtml ?? ""),
      thumbnail: String(p.thumbnail ?? ""),
      youtubeLinks: Array.isArray(p.youtubeLinks) ? p.youtubeLinks.map(String) : [],
      githubLinks: Array.isArray(p.githubLinks) ? p.githubLinks.map(String) : [],
      originalUrl: String(p.originalUrl ?? ""),
    });
  }
  console.log(`Done! Seeded ${posts.length} guide posts.`);
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
