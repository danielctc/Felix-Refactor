import { promises as fs } from "fs";
import path from "path";
import { fileURLToPath } from "url";

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const repoRoot = path.resolve(__dirname, "..");

const IGNORED_DIRECTORIES = new Set([
  ".git",
  "node_modules",
  "dist",
  "build",
  ".next",
  ".turbo",
  ".vercel",
]);

const ALLOWED_EXTENSIONS = new Set([
  ".ts",
  ".tsx",
  ".js",
  ".jsx",
  ".mjs",
  ".cjs",
  ".sql",
  ".md",
  ".json",
  ".yml",
  ".yaml",
  ".css",
  ".scss",
  ".sass",
  ".html",
  ".txt",
]);

const TASK_KEYWORDS = [
  "todo",
  "fixme",
  "follow up",
  "follow-up",
  "pending",
  "open task",
  "needs work",
  "tbd",
];

function hasAllowedExtension(filePath) {
  const ext = path.extname(filePath).toLowerCase();
  return ALLOWED_EXTENSIONS.has(ext);
}

async function collectFiles(dir) {
  const entries = await fs.readdir(dir, { withFileTypes: true });
  const files = [];

  for (const entry of entries) {
    if (IGNORED_DIRECTORIES.has(entry.name)) {
      continue;
    }

    const fullPath = path.join(dir, entry.name);

    if (entry.isDirectory()) {
      files.push(...(await collectFiles(fullPath)));
      continue;
    }

    if (!hasAllowedExtension(fullPath)) {
      continue;
    }

    files.push(fullPath);
  }

  return files;
}

function isCommentWithGithubReference(line) {
  if (!line.includes("github.com")) {
    return false;
  }

  const trimmed = line.trim();
  const commentLinePattern = /^(?:\/\/|\/\*|\*|#|--)/i;
  const inlinePatterns = [
    /\/\/[^"']*github\.com/i,
    /#.*github\.com/i,
    /--.*github\.com/i,
    /\/\*[^*]*github\.com/i,
  ];

  if (commentLinePattern.test(trimmed)) {
    return true;
  }

  return inlinePatterns.some((pattern) => pattern.test(line));
}

function hasTaskKeyword(text) {
  const lower = text.toLowerCase();
  return TASK_KEYWORDS.some((keyword) => lower.includes(keyword));
}

async function checkFile(filePath) {
  const content = await fs.readFile(filePath, "utf8");
  const lines = content.split(/\r?\n/);
  const matches = [];

  lines.forEach((line, index) => {
    if (!isCommentWithGithubReference(line)) {
      return;
    }

    if (!hasTaskKeyword(line)) {
      return;
    }

    matches.push({
      filePath,
      lineNumber: index + 1,
      line: line.trim(),
    });
  });

  return matches;
}

async function main() {
  const files = await collectFiles(repoRoot);
  const results = [];

  for (const file of files) {
    const matches = await checkFile(file);
    results.push(...matches);
  }

  if (results.length === 0) {
    console.log("No open GitHub comment tasks found.");
    return;
  }

  console.log("Open GitHub comment tasks:\n");
  for (const match of results) {
    const relativePath = path.relative(repoRoot, match.filePath);
    console.log(`- ${relativePath}:${match.lineNumber}`);
    console.log(`  ${match.line}`);
    console.log("");
  }
}

main().catch((error) => {
  console.error("Failed to check GitHub comment tasks:", error);
  process.exitCode = 1;
});
