#!/usr/bin/env node
/**
 * Fetches real, CC-licensed / Public Domain architectural photography of
 * universities and destinations from Wikimedia Commons, verifies file magic bytes
 * and resolution, saves local JPEG/PNG files into public/images/, and writes
 * attribution metadata to public/images/ATTRIBUTION.md and src/data/media-manifest.json.
 */

import fs from "node:fs";
import path from "node:path";

const ROOT = process.cwd();
const USER_AGENT = "AvenirEduPlatform/1.0 (https://avenir.edu; editorial-media-verification)";

const MEDIA_TARGETS = [
  // Editorial photography
  {
    category: "editorial",
    slug: "hero-campus",
    label: "Hero Architectural Campus",
    queries: [
      "Killian Court MIT dome",
      "Radcliffe Camera Oxford",
      "Stanford Main Quad",
    ],
  },
  {
    category: "editorial",
    slug: "auth-library",
    label: "Editorial Library & Cloister",
    queries: [
      "Bodleian Library Oxford",
      "Trinity College Library Dublin",
      "Peabody Library Baltimore",
    ],
  },

  // 8 Destinations
  {
    category: "destinations",
    slug: "united-states",
    label: "United States — Boston & Cambridge",
    queries: [
      "Boston Charles River Cambridge",
      "Boston Back Bay skyline",
    ],
  },
  {
    category: "destinations",
    slug: "united-kingdom",
    label: "United Kingdom — Oxford & London",
    queries: [
      "Oxford Radcliffe Camera",
      "Oxford skyline spires",
      "London Thames Westminster",
    ],
  },
  {
    category: "destinations",
    slug: "canada",
    label: "Canada — Toronto & Vancouver",
    queries: [
      "Toronto skyline Ontario",
      "Vancouver skyline mountains",
    ],
  },
  {
    category: "destinations",
    slug: "germany",
    label: "Germany — Munich & Aachen",
    queries: [
      "Munich skyline",
      "Munich Odeonsplatz",
      "Brandenburg Gate Berlin",
    ],
  },
  {
    category: "destinations",
    slug: "switzerland",
    label: "Switzerland — Zurich & Lausanne",
    queries: [
      "Zurich Limmat Grossmunster",
      "Zurich Polyterrasse",
    ],
  },
  {
    category: "destinations",
    slug: "australia",
    label: "Australia — Melbourne & Sydney",
    queries: [
      "Melbourne skyline Yarra",
      "Sydney Harbour Bridge Opera",
    ],
  },
  {
    category: "destinations",
    slug: "netherlands",
    label: "Netherlands — Delft & Amsterdam",
    queries: [
      "Delft Markt Netherlands",
      "Amsterdam canals",
    ],
  },
  {
    category: "destinations",
    slug: "singapore",
    label: "Singapore — Academic City-State",
    queries: [
      "Singapore Marina Bay skyline",
      "Singapore downtown waterfront",
    ],
  },
  {
    category: "destinations",
    slug: "sweden",
    label: "Sweden — Stockholm & Gothenburg",
    queries: [
      "Stockholm Gamla Stan Riddarholmen",
      "Stockholm waterfront architecture",
    ],
  },
  {
    category: "destinations",
    slug: "france",
    label: "France — Paris & Palaiseau",
    queries: [
      "Paris Latin Quarter Sorbonne architecture",
      "Paris Seine river panorama",
    ],
  },
  {
    category: "destinations",
    slug: "japan",
    label: "Japan — Tokyo & Kyoto",
    queries: [
      "Tokyo skyline Bunkyo",
      "Kyoto Kamogawa river architecture",
    ],
  },
  {
    category: "destinations",
    slug: "ireland",
    label: "Ireland — Dublin",
    queries: [
      "Dublin River Liffey",
      "Custom House Dublin",
      "Ha'penny Bridge Dublin",
    ],
  },

  // 16 Universities
  {
    category: "universities",
    slug: "mit",
    label: "Massachusetts Institute of Technology",
    queries: [
      "MIT Great Dome Killian Court",
      "Massachusetts Institute of Technology Building 10",
    ],
  },
  {
    category: "universities",
    slug: "stanford",
    label: "Stanford University",
    queries: [
      "Stanford University Main Quad",
      "Stanford Memorial Church",
    ],
  },
  {
    category: "universities",
    slug: "oxford",
    label: "University of Oxford",
    queries: [
      "All Souls College Oxford",
      "Christ Church Oxford Tom Quad",
      "University of Oxford Bodleian",
    ],
  },
  {
    category: "universities",
    slug: "imperial",
    label: "Imperial College London",
    queries: [
      "Queen's Tower Imperial College London",
      "Imperial College London South Kensington",
    ],
  },
  {
    category: "universities",
    slug: "utoronto",
    label: "University of Toronto",
    queries: [
      "University College Toronto",
      "University of Toronto Convocation Hall",
      "Hart House Toronto",
    ],
  },
  {
    category: "universities",
    slug: "ubc",
    label: "University of British Columbia",
    queries: [
      "Irving K Barber Learning Centre UBC",
      "University of British Columbia campus",
    ],
  },
  {
    category: "universities",
    slug: "tum",
    label: "Technical University of Munich",
    queries: [
      "Technische Universität München",
      "TUM Munich",
    ],
  },
  {
    category: "universities",
    slug: "rwth-aachen",
    label: "RWTH Aachen University",
    queries: [
      "RWTH Aachen Hauptgebäude",
      "RWTH Aachen",
      "SuperC Aachen",
    ],
  },
  {
    category: "universities",
    slug: "eth-zurich",
    label: "ETH Zurich",
    queries: [
      "ETH Zürich Hauptgebäude",
      "ETH Zurich",
    ],
  },
  {
    category: "universities",
    slug: "epfl",
    label: "EPFL",
    queries: [
      "Rolex Learning Center EPFL",
      "EPFL Lausanne",
    ],
  },
  {
    category: "universities",
    slug: "melbourne",
    label: "University of Melbourne",
    queries: [
      "Old Quad University of Melbourne",
      "University of Melbourne",
    ],
  },
  {
    category: "universities",
    slug: "sydney",
    label: "University of Sydney",
    queries: [
      "Quadrangle University of Sydney",
      "University of Sydney Great Hall",
    ],
  },
  {
    category: "universities",
    slug: "tu-delft",
    label: "Delft University of Technology",
    queries: [
      "TU Delft Library",
      "TU Delft Aula",
      "Delft University of Technology",
    ],
  },
  {
    category: "universities",
    slug: "uva",
    label: "University of Amsterdam",
    queries: [
      "Maagdenhuis Amsterdam",
      "Universiteit van Amsterdam",
    ],
  },
  {
    category: "universities",
    slug: "nus",
    label: "National University of Singapore",
    queries: [
      "University Town NUS",
      "National University of Singapore",
    ],
  },
  {
    category: "universities",
    slug: "ntu",
    label: "Nanyang Technological University",
    queries: [
      "Nanyang Technological University Singapore",
      "School of Art Design and Media Singapore",
      "NTU Yunnan Garden Singapore",
    ],
  },
  // 34 Additional Universities
  {
    category: "universities",
    slug: "cmu",
    label: "Carnegie Mellon University",
    queries: [
      "File:Carnegie Mellon Hamerschlag Hall and Scott Hall.jpg",
      "File:Gates-Hillman Complex at Carnegie Mellon University 2.jpg",
    ],
  },
  {
    category: "universities",
    slug: "uc-berkeley",
    label: "University of California, Berkeley",
    queries: ["UC Berkeley Sather Tower Campanile", "Doe Memorial Library Berkeley"],
  },
  {
    category: "universities",
    slug: "cornell",
    label: "Cornell University",
    queries: ["Cornell University McGraw Tower", "Cornell Arts Quad Ithaca"],
  },
  {
    category: "universities",
    slug: "princeton",
    label: "Princeton University",
    queries: ["Princeton University Nassau Hall", "Princeton University Blair Arch"],
  },
  {
    category: "universities",
    slug: "uiuc",
    label: "University of Illinois Urbana-Champaign",
    queries: ["University of Illinois Urbana-Champaign", "Foellinger Auditorium", "Altgeld Hall Illinois"],
  },
  {
    category: "universities",
    slug: "georgia-tech",
    label: "Georgia Institute of Technology",
    queries: ["Georgia Tech Tech Tower Atlanta", "Georgia Institute of Technology Klaus"],
  },
  {
    category: "universities",
    slug: "umich",
    label: "University of Michigan",
    queries: ["University of Michigan Law Quad", "Burton Memorial Tower Ann Arbor"],
  },
  {
    category: "universities",
    slug: "uw",
    label: "University of Washington",
    queries: [
      "File:MK03244 University of Washington Drumheller Fountain.jpg",
      "File:Gerberding Hall, University of Washington, Seattle, Washington.jpg",
    ],
  },
  {
    category: "universities",
    slug: "ut-austin",
    label: "University of Texas at Austin",
    queries: ["University of Texas Tower", "University of Texas at Austin", "UT Austin Main Building"],
  },
  {
    category: "universities",
    slug: "columbia",
    label: "Columbia University",
    queries: ["Low Memorial Library", "Columbia University campus", "Butler Library New York"],
  },
  {
    category: "universities",
    slug: "cambridge",
    label: "University of Cambridge",
    queries: ["King's College Chapel Cambridge", "Trinity College Great Court Cambridge"],
  },
  {
    category: "universities",
    slug: "ucl",
    label: "University College London",
    queries: ["University College London", "Wilkins Building UCL", "Main Quad UCL"],
  },
  {
    category: "universities",
    slug: "edinburgh",
    label: "University of Edinburgh",
    queries: ["Old College Edinburgh", "University of Edinburgh", "McEwan Hall"],
  },
  {
    category: "universities",
    slug: "manchester",
    label: "University of Manchester",
    queries: ["Whitworth Hall University of Manchester", "John Owens Building Manchester"],
  },
  {
    category: "universities",
    slug: "kcl",
    label: "King's College London",
    queries: ["Somerset House King's College London", "Bush House Strand London"],
  },
  {
    category: "universities",
    slug: "waterloo",
    label: "University of Waterloo",
    queries: ["University of Waterloo Davis Centre", "University of Waterloo Engineering 7"],
  },
  {
    category: "universities",
    slug: "mcgill",
    label: "McGill University",
    queries: ["McGill University Arts Building Montreal", "Roddick Gates McGill"],
  },
  {
    category: "universities",
    slug: "alberta",
    label: "University of Alberta",
    queries: ["University of Alberta", "Old Arts Building Alberta", "Edmonton university campus"],
  },
  {
    category: "universities",
    slug: "udem",
    label: "Université de Montréal",
    queries: ["Université de Montréal", "Roger-Gaudry", "University of Montreal"],
  },
  {
    category: "universities",
    slug: "kit",
    label: "Karlsruhe Institute of Technology",
    queries: ["Karlsruher Institut für Technologie", "Karlsruhe Institute of Technology", "Universität Karlsruhe"],
  },
  {
    category: "universities",
    slug: "lmu-munich",
    label: "LMU Munich",
    queries: [
      "File:Edificio principal de la Universidad Ludwig-Maximilian, Múnich, Alemania, 2012-04-30, DD 01.JPG",
      "Ludwig Maximilians Munich",
    ],
  },
  {
    category: "universities",
    slug: "tu-berlin",
    label: "Technical University of Berlin",
    queries: ["Technische Universität Berlin Hauptgebäude", "TU Berlin Straße des 17 Juni"],
  },
  {
    category: "universities",
    slug: "saarland",
    label: "Saarland University",
    queries: ["Universität des Saarlandes", "Saarland University", "Saarbrücken campus"],
  },
  {
    category: "universities",
    slug: "uzh",
    label: "University of Zurich",
    queries: ["Universität Zürich", "University of Zurich", "Zürich Hauptgebäude"],
  },
  {
    category: "universities",
    slug: "basel",
    label: "University of Basel",
    queries: ["Universität Basel", "University of Basel", "Kollegienhaus Basel"],
  },
  {
    category: "universities",
    slug: "tue",
    label: "Eindhoven University of Technology",
    queries: ["Technische Universiteit Eindhoven", "TU Eindhoven", "Eindhoven University"],
  },
  {
    category: "universities",
    slug: "unsw",
    label: "UNSW Sydney",
    queries: ["UNSW Sydney Kensington campus", "University of New South Wales library"],
  },
  {
    category: "universities",
    slug: "kth",
    label: "KTH Royal Institute of Technology",
    queries: ["KTH Royal Institute of Technology Borggården", "Kungliga Tekniska högskolan Stockholm"],
  },
  {
    category: "universities",
    slug: "chalmers",
    label: "Chalmers University of Technology",
    queries: [
      "File:Chalmers Lindholmen i Göteborg 01.JPG",
      "File:Chalmers University of Technology 2026.jpg",
    ],
  },
  {
    category: "universities",
    slug: "polytechnique",
    label: "École Polytechnique (IP Paris)",
    queries: ["École polytechnique", "Ecole polytechnique Palaiseau", "Palaiseau Polytechnique"],
  },
  {
    category: "universities",
    slug: "sorbonne",
    label: "Sorbonne University",
    queries: ["Sorbonne Paris Place de la Sorbonne", "Campus Pierre et Marie Curie Jussieu"],
  },
  {
    category: "universities",
    slug: "utokyo",
    label: "University of Tokyo",
    queries: ["Yasuda Auditorium", "University of Tokyo", "Akamon Tokyo"],
  },
  {
    category: "universities",
    slug: "kyoto",
    label: "Kyoto University",
    queries: ["Kyoto University Clock Tower Centennial Hall", "Kyoto University Yoshida campus"],
  },
  {
    category: "universities",
    slug: "trinity-dublin",
    label: "Trinity College Dublin",
    queries: ["Trinity College Dublin Campanile Front Square", "Parliament Square Trinity College Dublin"],
  },
];

function stripHtml(value) {
  if (!value) return "";
  return String(value).replace(/<[^>]*>/g, " ").replace(/\s+/g, " ").trim();
}

function isAcceptableLicense(licenseShort) {
  const normalized = (licenseShort || "").toLowerCase();
  return (
    normalized.includes("cc") ||
    normalized.includes("public domain") ||
    normalized === "cc0" ||
    normalized.includes("pd") ||
    normalized.includes("gfdl") ||
    normalized.includes("attribution")
  );
}

function hasValidImageMagic(buffer) {
  if (!buffer || buffer.length < 15_000) return false;
  if (buffer[0] === 0xff && buffer[1] === 0xd8 && buffer[2] === 0xff) return "jpg";
  if (buffer[0] === 0x89 && buffer[1] === 0x50 && buffer[2] === 0x4e && buffer[3] === 0x47) return "png";
  if (
    buffer.subarray(0, 4).toString("ascii") === "RIFF" &&
    buffer.subarray(8, 12).toString("ascii") === "WEBP"
  ) {
    return "webp";
  }
  return false;
}

async function sleep(ms) {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

async function fetchWithRetry(url, retries = 4) {
  for (let attempt = 0; attempt <= retries; attempt++) {
    const res = await fetch(url, { headers: { "User-Agent": USER_AGENT } });
    if (res.status === 429 || res.status >= 500) {
      const waitMs = 2800 * (attempt + 1);
      await sleep(waitMs);
      continue;
    }
    return res;
  }
  return fetch(url, { headers: { "User-Agent": USER_AGENT } });
}

async function searchCommons(query) {
  const params = query.startsWith("File:")
    ? new URLSearchParams({
        action: "query",
        titles: query,
        prop: "imageinfo",
        iiprop: "url|size|mime|extmetadata",
        iiurlwidth: "1200",
        format: "json",
        origin: "*",
      })
    : new URLSearchParams({
        action: "query",
        generator: "search",
        gsrnamespace: "6",
        gsrsearch: query,
        gsrlimit: "25",
        prop: "imageinfo",
        iiprop: "url|size|mime|extmetadata",
        iiurlwidth: "1200",
        format: "json",
        origin: "*",
      });

  const url = `https://commons.wikimedia.org/w/api.php?${params.toString()}`;
  const res = await fetchWithRetry(url);
  if (!res.ok) {
    throw new Error(`Wikimedia search failed (${res.status}) for "${query}"`);
  }
  const text = await res.text();
  if (!text.trim().startsWith("{")) {
    throw new Error(`Wikimedia returned non-JSON for "${query}": ${text.slice(0, 80)}`);
  }
  const data = JSON.parse(text);
  const pages = data?.query?.pages ? Object.values(data.query.pages) : [];

  const candidates = [];
  for (const page of pages) {
    const info = page.imageinfo?.[0];
    if (!info) continue;
    if (!["image/jpeg", "image/png", "image/webp"].includes(info.mime)) continue;
    if (!info.width || !info.height) continue;
    if (info.width < 800 || info.width <= info.height * 1.05) continue;

    const meta = info.extmetadata || {};
    const licenseShort = stripHtml(meta.LicenseShortName?.value || meta.License?.value || "");
    if (!isAcceptableLicense(licenseShort)) continue;

    const titleLower = (page.title || "").toLowerCase();
    if (
      titleLower.includes("logo") ||
      titleLower.includes("seal") ||
      titleLower.includes("arms") ||
      titleLower.includes("map") ||
      titleLower.includes("plan") ||
      titleLower.includes("portrait") ||
      titleLower.includes("diagram") ||
      titleLower.includes("chart")
    ) {
      continue;
    }

    const downloadUrl = info.thumburl || (info.size && info.size < 4_500_000 ? info.url : null);
    if (!downloadUrl) continue;

    candidates.push({
      title: page.title,
      commonsUrl: info.descriptionurl || `https://commons.wikimedia.org/wiki/${encodeURIComponent(page.title)}`,
      downloadUrl,
      fallbackUrl: info.size && info.size < 4_500_000 ? info.url : null,
      width: info.thumbwidth || info.width,
      height: info.thumbheight || info.height,
      mime: info.mime,
      license: licenseShort,
      licenseUrl: meta.LicenseUrl?.value || "",
      artist: stripHtml(meta.Artist?.value || "Wikimedia Commons contributor"),
      aspectRatio: info.width / info.height,
    });
  }

  candidates.sort((a, b) => {
    const aScore = Math.abs(a.aspectRatio - 1.55) - Math.min(a.width, 1600) / 3000;
    const bScore = Math.abs(b.aspectRatio - 1.55) - Math.min(b.width, 1600) / 3000;
    return aScore - bScore;
  });

  return candidates;
}

async function downloadAndValidate(url, destBasePath) {
  const res = await fetchWithRetry(url);
  if (!res.ok) {
    throw new Error(`HTTP ${res.status} downloading ${url}`);
  }
  const arrayBuf = await res.arrayBuffer();
  const buffer = Buffer.from(arrayBuf);
  const kind = hasValidImageMagic(buffer);
  if (!kind) {
    throw new Error(`Invalid or undersized image payload (${buffer.length} bytes) from ${url}`);
  }
  const finalExt = kind === "png" ? ".png" : kind === "webp" ? ".webp" : ".jpg";
  const finalPath = `${destBasePath}${finalExt}`;
  fs.mkdirSync(path.dirname(finalPath), { recursive: true });
  fs.writeFileSync(finalPath, buffer);
  return { finalPath, bytes: buffer.length, ext: finalExt };
}

async function main() {
  const manifestPath = path.join(ROOT, "src", "data", "media-manifest.json");
  const manifest = fs.existsSync(manifestPath)
    ? JSON.parse(fs.readFileSync(manifestPath, "utf8"))
    : {};

  const failures = [];

  for (const target of MEDIA_TARGETS) {
    const key = `${target.category}/${target.slug}`;
    const existing = manifest[key];
    if (existing && fs.existsSync(path.join(ROOT, "public", existing.src.replace(/^\//, "")))) {
      console.log(`[KEEP] ${key} -> ${existing.src}`);
      continue;
    }

    let chosen = null;
    for (const q of target.queries) {
      try {
        const candidates = await searchCommons(q);
        for (const cand of candidates.slice(0, 4)) {
          const urlsToTry = [cand.downloadUrl, cand.fallbackUrl].filter(Boolean);
          for (const url of urlsToTry) {
            try {
              const base = path.join(ROOT, "public", "images", target.category, target.slug);
              const saved = await downloadAndValidate(url, base);
              const publicSrc = `/images/${target.category}/${target.slug}${saved.ext}`;
              chosen = {
                ...cand,
                localPath: publicSrc,
                bytes: saved.bytes,
                queryUsed: q,
              };
              console.log(`[OK] ${key} -> ${publicSrc} (${Math.round(saved.bytes / 1024)} KB, ${cand.license})`);
              break;
            } catch (err) {
              console.warn(`  retry candidate for ${key}: ${err.message}`);
              await sleep(600);
            }
          }
          if (chosen) break;
        }
        if (chosen) break;
      } catch (err) {
        console.warn(`[WARN] Search failed for ${key} (${q}): ${err.message}`);
      }
      await sleep(700);
    }

    if (!chosen) {
      failures.push(key);
      console.error(`[FAIL] Could not verify photo for ${key}`);
    } else {
      manifest[key] = {
        label: target.label,
        category: target.category,
        slug: target.slug,
        src: chosen.localPath,
        title: chosen.title,
        artist: chosen.artist,
        license: chosen.license,
        licenseUrl: chosen.licenseUrl,
        commonsUrl: chosen.commonsUrl,
        width: chosen.width,
        height: chosen.height,
      };
    }

    await sleep(900);
  }

  fs.mkdirSync(path.join(ROOT, "src", "data"), { recursive: true });
  fs.writeFileSync(manifestPath, JSON.stringify(manifest, null, 2) + "\n", "utf8");

  const lines = [
    "# Media Attribution & Licensing",
    "",
    "All campus, city, and editorial photographs used in Avenir are verified open-license or Public Domain works sourced from Wikimedia Commons.",
    "",
    "| Asset | Label | Local Path | Author / Credit | License | Source |",
    "| :--- | :--- | :--- | :--- | :--- | :--- |",
  ];

  for (const entry of Object.values(manifest)) {
    const safeArtist = (entry.artist || "Wikimedia Commons contributor").replace(/\|/g, "/").slice(0, 80);
    lines.push(
      `| \`${entry.category}/${entry.slug}\` | ${entry.label} | \`${entry.src}\` | ${safeArtist} | ${entry.license} | [Wikimedia Commons](${entry.commonsUrl}) |`,
    );
  }

  fs.mkdirSync(path.join(ROOT, "public", "images"), { recursive: true });
  fs.writeFileSync(path.join(ROOT, "public", "images", "ATTRIBUTION.md"), lines.join("\n") + "\n", "utf8");

  console.log(`\nCompleted: ${Object.keys(manifest).length}/${MEDIA_TARGETS.length} media assets verified.`);
  if (failures.length > 0) {
    console.error("Failed items:", failures.join(", "));
    process.exitCode = 1;
  }
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
