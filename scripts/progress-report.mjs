import fs from "node:fs";
import path from "node:path";
import { execFileSync } from "node:child_process";
import { fileURLToPath } from "node:url";

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const rootDir = path.resolve(__dirname, "..");

const EXCLUDED_DIRS = new Set([
  ".git",
  "node_modules",
  "dist",
  "generated",
  "__pycache__",
  "coverage",
  ".vite",
]);

const args = process.argv.slice(2);
const outputIndex = args.indexOf("--output");
const outputFile = outputIndex >= 0 ? args[outputIndex + 1] : null;

function exists(relativePath) {
  return fs.existsSync(path.join(rootDir, relativePath));
}

function readDirSafe(absoluteDir) {
  try {
    return fs.readdirSync(absoluteDir, { withFileTypes: true });
  } catch {
    return [];
  }
}

function walkFiles(relativeDir, options = {}) {
  const absoluteDir = path.join(rootDir, relativeDir);
  const files = [];
  const allowedExtensions = options.extensions
    ? new Set(options.extensions)
    : null;

  function visit(currentDir) {
    for (const entry of readDirSafe(currentDir)) {
      if (entry.isDirectory()) {
        if (EXCLUDED_DIRS.has(entry.name)) {
          continue;
        }

        visit(path.join(currentDir, entry.name));
        continue;
      }

      if (!entry.isFile()) {
        continue;
      }

      const fullPath = path.join(currentDir, entry.name);
      const ext = path.extname(entry.name);

      if (allowedExtensions && !allowedExtensions.has(ext)) {
        continue;
      }

      files.push(fullPath);
    }
  }

  if (fs.existsSync(absoluteDir)) {
    visit(absoluteDir);
  }

  return files;
}

function getRelative(filePath) {
  return path.relative(rootDir, filePath).split(path.sep).join("/");
}

function countSourceLines(filePath) {
  try {
    const content = fs.readFileSync(filePath, "utf8");
    return content
      .split(/\r?\n/)
      .filter((line) => line.trim().length > 0).length;
  } catch {
    return 0;
  }
}

function sumLines(relativeDir, extensions) {
  return walkFiles(relativeDir, { extensions }).reduce(
    (total, filePath) => total + countSourceLines(filePath),
    0,
  );
}

function listFileNames(relativeDir, extensions) {
  return walkFiles(relativeDir, { extensions }).map((filePath) =>
    path.basename(filePath),
  );
}

function stripFileRole(fileName) {
  return fileName
    .replace(/\.(controller|routes)\.js$/i, "")
    .replace(/Page\.jsx$/i, "")
    .replace(/\.jsx$/i, "")
    .replace(/\.js$/i, "");
}

function runGit(args, options = {}) {
  try {
    return execFileSync("git", args, {
      cwd: rootDir,
      encoding: options.encoding ?? "utf8",
      stdio: ["ignore", "pipe", "ignore"],
    });
  } catch {
    return options.encoding === "buffer" ? Buffer.from([]) : "";
  }
}

function getGitStatusEntries() {
  const raw = runGit(["status", "--porcelain", "-z"], { encoding: "buffer" });
  if (!raw.length) {
    return [];
  }

  return raw
    .toString("utf8")
    .split("\u0000")
    .filter(Boolean)
    .map((line) => {
      const statusCode = line.slice(0, 2);
      const filePath = line.slice(3).trim().replace(/\\/g, "/");
      return {
        statusCode,
        filePath,
        area: detectArea(filePath),
      };
    });
}

function getRecentCommits(limit = 8) {
  const raw = runGit([
    "log",
    "-n",
    String(limit),
    "--date=short",
    "--pretty=format:%h%x09%ad%x09%s",
  ]).trim();

  if (!raw) {
    return [];
  }

  return raw
    .split(/\r?\n/)
    .filter(Boolean)
    .map((line) => {
      const [hash, date, ...subjectParts] = line.split("\t");
      return {
        hash,
        date,
        subject: subjectParts.join("|"),
      };
    });
}

function detectArea(filePath) {
  if (filePath.startsWith("backend/")) {
    return "Backend";
  }

  if (filePath.startsWith("frontend/")) {
    return "Frontend";
  }

  if (filePath.startsWith("AI/")) {
    return "AI";
  }

  return "Khác";
}

function groupBy(items, keySelector) {
  const map = new Map();

  for (const item of items) {
    const key = keySelector(item);
    const list = map.get(key) ?? [];
    list.push(item);
    map.set(key, list);
  }

  return map;
}

function formatGroupedChanges(entries) {
  if (entries.length === 0) {
    return ["- Khong co thay doi chua commit."];
  }

  const grouped = groupBy(entries, (entry) => entry.area);
  const lines = [];

  for (const [area, group] of grouped) {
    lines.push(`- ${area}: ${group.length} file`);
    for (const entry of group.slice(0, 8)) {
      lines.push(`  - [${entry.statusCode.trim() || "??"}] ${entry.filePath}`);
    }

    if (group.length > 8) {
      lines.push(`  - ... va ${group.length - 8} file khac`);
    }
  }

  return lines;
}

function summarizeStatus(entries) {
  const modified = entries.filter(
    (entry) => entry.statusCode.includes("M") || entry.statusCode.includes("A"),
  ).length;
  const untracked = entries.filter((entry) =>
    entry.statusCode.includes("?"),
  ).length;
  const deleted = entries.filter((entry) => entry.statusCode.includes("D")).length;

  return { modified, untracked, deleted, total: entries.length };
}

function getCoreMetrics() {
  const backendControllers = listFileNames("backend/src/controllers", [".js"]);
  const backendRoutes = listFileNames("backend/src/routes", [".js"]);
  const frontendPages = listFileNames("frontend/src/pages", [".jsx"]);
  const frontendServices = listFileNames("frontend/src/services", [".js"]);
  const frontendLayouts = listFileNames("frontend/src/layouts", [".jsx"]);
  const prismaMigrations = exists("backend/prisma/migrations")
    ? readDirSafe(path.join(rootDir, "backend/prisma/migrations")).filter((entry) =>
        entry.isDirectory(),
      ).length
    : 0;

  return {
    backendControllers,
    backendRoutes,
    frontendPages,
    frontendServices,
    frontendLayouts,
    prismaMigrations,
    backendLines: sumLines("backend/src", [".js"]),
    frontendLines: sumLines("frontend/src", [".js", ".jsx", ".css"]),
    aiLines: sumLines("AI", [".py"]),
  };
}

function pickHighlights(metrics) {
  const controllerNames = metrics.backendControllers
    .map(stripFileRole)
    .filter(Boolean)
    .slice(0, 8);
  const pageNames = metrics.frontendPages
    .map(stripFileRole)
    .filter(Boolean)
    .slice(0, 10);

  return {
    controllers: controllerNames,
    pages: pageNames,
  };
}

function buildMarkdownReport() {
  const metrics = getCoreMetrics();
  const gitEntries = getGitStatusEntries();
  const recentCommits = getRecentCommits();
  const status = summarizeStatus(gitEntries);
  const highlights = pickHighlights(metrics);
  const today = new Date().toLocaleDateString("vi-VN", {
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  });

  const reportLines = [
    "# Bao cao tien do du an Clinic Management System",
    "",
    `- Ngay tao bao cao: ${today}`,
    `- Nguon du lieu: git status, git log va cau truc ma nguon trong repo`,
    "",
    "## 1. Tong quan tien do",
    "",
    `- Du an hien co ${metrics.backendControllers.length} controller backend, ${metrics.backendRoutes.length} route backend, ${metrics.frontendPages.length} trang frontend, ${metrics.frontendServices.length} service frontend va ${metrics.frontendLayouts.length} layout frontend.`,
    `- Da co ${metrics.prismaMigrations} migration Prisma, cho thay mo hinh du lieu da duoc trien khai va cap nhat.`,
    `- Quy mo ma nguon hien tai uoc tinh: ${metrics.backendLines} dong backend, ${metrics.frontendLines} dong frontend, ${metrics.aiLines} dong script AI.`,
    "",
    "## 2. Chuc nang da co",
    "",
    "- He thong da duoc chia theo 3 vai tro chinh: Admin, Doctor, Patient.",
    `- Backend dang bao phu cac nhom nghiep vu chinh nhu: ${highlights.controllers.join(", ")}.`,
    `- Frontend da co cac trang dai dien cho dashboard, xac thuc va nghiep vu nhu: ${highlights.pages.join(", ")}.`,
    "",
    "## 3. Tinh hinh phat trien hien tai",
    "",
    `- Co ${status.total} thay doi chua commit trong workspace.`,
    `- Trong do: ${status.modified} file da sua/them, ${status.untracked} file moi chua theo doi, ${status.deleted} file bi xoa.`,
    ...formatGroupedChanges(gitEntries),
    "",
    "## 4. Lich su commit gan day",
    "",
    ...(recentCommits.length > 0
      ? recentCommits.map(
          (commit) => `- ${commit.date} | ${commit.hash} | ${commit.subject}`,
        )
      : ["- Khong doc duoc lich su commit."]),
    "",
    "## 5. Danh gia nhanh",
    "",
    "- Du an da qua giai doan khoi tao va dang o muc phat trien chuc nang.",
    "- Pham vi backend va frontend da kha day du cho mot he thong quan ly phong kham muc co ban den trung binh.",
    "- Khoi luong thay doi chua commit cho thay du an dang duoc mo rong tiep, dac biet o backend, frontend va module AI.",
    "",
    "## 6. De xuat cho bao cao voi giang vien/nhom",
    "",
    "- Neu can nop bao cao hang tuan, nen chot va commit tung nhom tinh nang de lich su tien do ro rang hon.",
    "- Nen bo sung test va tai lieu API/luong nghiep vu cho cac module moi them nhu hospital, staff, notifications.",
    "- Co the dung script nay truoc moi lan nop bao cao de tao nhanh file Markdown cap nhat.",
    "",
  ];

  return reportLines.join("\n");
}

const report = buildMarkdownReport();

if (outputFile) {
  const absoluteOutput = path.isAbsolute(outputFile)
    ? outputFile
    : path.join(rootDir, outputFile);
  fs.mkdirSync(path.dirname(absoluteOutput), { recursive: true });
  fs.writeFileSync(absoluteOutput, report, "utf8");
  console.log(`Da ghi bao cao vao: ${absoluteOutput}`);
} else {
  console.log(report);
}
