import { execFileSync, spawnSync } from "node:child_process";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const STAMP_TTL_MS = 15 * 60 * 1000; // 15 minutes
const ZERO_SHA = /^0+$/;

const ALLOWED_ENV_FILES = new Set([".env.local.example", ".env.example"]);

const BLOCKED_PATH_RULES = [
  {
    label: "environment file (.env*)",
    test: (p) => {
      const base = path.posix.basename(p);
      return /^\.env(\..+)?$/.test(base) && !ALLOWED_ENV_FILES.has(base);
    },
  },
  {
    label: "private key / certificate (*.pem, *.key, *.p12, *.pfx)",
    test: (p) => /\.(pem|key|p12|pfx)$/i.test(p),
  },
  {
    label: "service-account credentials JSON",
    test: (p) => /(service-account|firebase-adminsdk).*\.json$/i.test(p),
  },
  {
    label: "local implementation plan (docs/plans/**)",
    test: (p) => p.startsWith("docs/plans/"),
  },
  {
    label: "taste-skill scratch artifact (.taste-skill/**, .taste/**)",
    test: (p) => p.startsWith(".taste-skill/") || p.startsWith(".taste/"),
  },
];

const SECRET_PATTERNS = [
  {
    label: "PEM private key block",
    regex: /-----BEGIN [A-Z ]*PRIVATE KEY-----/,
  },
  {
    label: "Vercel Blob read-write token",
    regex: /\bvercel_blob_rw_[A-Za-z0-9_]{16,}/,
  },
  {
    label: "GitHub personal/access token",
    regex: /\b(?:ghp|gho|ghu|ghs|ghr)_[A-Za-z0-9]{30,}|\bgithub_pat_[A-Za-z0-9_]{40,}/,
  },
  {
    label: "hardcoded server secret assignment",
    regex:
      /\b(?:FIREBASE_ADMIN_PRIVATE_KEY|GMAIL_APP_PASSWORD|BLOB_READ_WRITE_TOKEN|CRON_SECRET)\s*=\s*["']?[A-Za-z0-9+/=_:-]{12,}/,
  },
];

const SECRET_SCAN_EXCLUDES = new Set([
  ".env.local.example",
  ".env.example",
  "scripts/guardrail-push.mjs",
]);

function isLintableCodePath(relPath) {
  return (
    /\.(ts|tsx|js|mjs|cjs)$/.test(relPath) &&
    !/^(\.claude|\.agents|legacy)\//.test(relPath)
  );
}

function git(args, { allowFailure = false } = {}) {
  try {
    return execFileSync("git", args, {
      cwd: ROOT,
      encoding: "utf8",
      stdio: ["ignore", "pipe", "pipe"],
    }).trim();
  } catch (err) {
    if (allowFailure) return null;
    throw err;
  }
}

function installHooks() {
  const gitDir = git(["rev-parse", "--git-dir"], { allowFailure: true });
  if (!gitDir) return;
  const current = git(["config", "--local", "--get", "core.hooksPath"], {
    allowFailure: true,
  });
  if (current !== ".githooks") {
    git(["config", "--local", "core.hooksPath", ".githooks"]);
  }
}

function getStampPath() {
  const rel = git(["rev-parse", "--git-path", "guardrail-stamp.json"], {
    allowFailure: true,
  });
  return rel ? path.resolve(ROOT, rel) : null;
}

function readHookUpdatesFromStdin() {
  if (process.stdin.isTTY) return [];
  try {
    const raw = fs.readFileSync(0, "utf8").trim();
    if (!raw) return [];
    return raw
      .split(/\r?\n/)
      .map((line) => line.trim())
      .filter(Boolean)
      .map((line) => {
        const [localRef, localSha, remoteRef, remoteSha] = line.split(/\s+/);
        return { localRef, localSha, remoteRef, remoteSha };
      });
  } catch {
    return [];
  }
}

function checkBlockedPaths(paths) {
  const violations = [];
  for (const rawPath of paths) {
    const normalized = rawPath.replace(/\\/g, "/");
    for (const rule of BLOCKED_PATH_RULES) {
      if (rule.test(normalized)) {
        violations.push(`  - ${normalized} (${rule.label})`);
      }
    }
  }
  if (violations.length > 0) {
    console.error("\n[guardrail] Blocked files detected:");
    console.error(violations.join("\n"));
    process.exit(1);
  }
}

function scanDiffForSecrets(diffText) {
  if (!diffText) return;
  const findings = [];
  let currentFile = "";

  for (const line of diffText.split(/\r?\n/)) {
    if (line.startsWith("+++ b/")) {
      currentFile = line.slice(6).trim();
      continue;
    }
    if (line.startsWith("+++ ") || !line.startsWith("+")) {
      continue;
    }
    if (SECRET_SCAN_EXCLUDES.has(currentFile)) {
      continue;
    }
    const added = line.slice(1);
    for (const pattern of SECRET_PATTERNS) {
      if (pattern.regex.test(added)) {
        findings.push(`  - ${currentFile || "<unknown>"}: ${pattern.label}`);
      }
    }
  }

  if (findings.length > 0) {
    console.error("\n[guardrail] Potential secret leak detected in diff:");
    console.error([...new Set(findings)].join("\n"));
    process.exit(1);
  }
}

function parseChangedLinesFromDiff(diffText, lineMap) {
  if (!diffText) return;
  let currentFile = "";
  let isNewFile = false;

  for (const line of diffText.split(/\r?\n/)) {
    if (line.startsWith("--- /dev/null")) {
      isNewFile = true;
      continue;
    }
    if (line.startsWith("--- a/")) {
      isNewFile = false;
      continue;
    }
    if (line.startsWith("+++ b/")) {
      currentFile = line.slice(6).trim();
      if (isNewFile && isLintableCodePath(currentFile)) {
        lineMap.set(currentFile, "ALL");
      }
      continue;
    }
    if (!currentFile || !isLintableCodePath(currentFile)) {
      continue;
    }
    const hunk = /^@@ -\d+(?:,\d+)? \+(\d+)(?:,(\d+))? @@/.exec(line);
    if (!hunk) continue;

    const existing = lineMap.get(currentFile);
    if (existing === "ALL") continue;

    const start = Number(hunk[1]);
    const count = hunk[2] === undefined ? 1 : Number(hunk[2]);
    if (count === 0) continue;

    const set = existing ?? new Set();
    for (let i = start; i < start + count; i++) {
      set.add(i);
    }
    lineMap.set(currentFile, set);
  }
}

function collectFilesAndDiff({ isHook, updates }) {
  const trackedRaw = git(["ls-files", "--cached"]);
  const tracked = trackedRaw ? trackedRaw.split(/\r?\n/).filter(Boolean) : [];
  const fileSet = new Set(tracked);
  const diffs = [];
  const changedLineMap = new Map();

  if (isHook && updates.length > 0) {
    for (const { localSha, remoteSha } of updates) {
      if (!localSha || ZERO_SHA.test(localSha)) continue;
      const treeFiles = git(["ls-tree", "-r", "--name-only", localSha], {
        allowFailure: true,
      });
      if (treeFiles) {
        for (const f of treeFiles.split(/\r?\n/).filter(Boolean)) {
          fileSet.add(f);
        }
      }

      if (remoteSha && !ZERO_SHA.test(remoteSha)) {
        const rangeDiff = git(
          ["diff", "--unified=0", `${remoteSha}..${localSha}`],
          { allowFailure: true },
        );
        if (rangeDiff) {
          diffs.push(rangeDiff);
          parseChangedLinesFromDiff(rangeDiff, changedLineMap);
        }
      } else {
        const newBranchDiff = git(
          ["log", "-p", "--unified=0", localSha, "--not", "--remotes"],
          { allowFailure: true },
        );
        if (newBranchDiff) {
          diffs.push(newBranchDiff);
          parseChangedLinesFromDiff(newBranchDiff, changedLineMap);
        }
      }
    }
  } else {
    const workingDiff = git(["diff", "--unified=0", "HEAD"], {
      allowFailure: true,
    });
    if (workingDiff) {
      diffs.push(workingDiff);
      parseChangedLinesFromDiff(workingDiff, changedLineMap);
    }
    const unpushedDiff = git(
      ["log", "-p", "--unified=0", "HEAD", "--not", "--remotes"],
      { allowFailure: true },
    );
    if (unpushedDiff) {
      diffs.push(unpushedDiff);
      parseChangedLinesFromDiff(unpushedDiff, changedLineMap);
    }

    const untrackedRaw = git(["ls-files", "--others", "--exclude-standard"], {
      allowFailure: true,
    });
    if (untrackedRaw) {
      for (const f of untrackedRaw.split(/\r?\n/).filter(Boolean)) {
        fileSet.add(f);
        if (isLintableCodePath(f)) {
          changedLineMap.set(f, "ALL");
          try {
            const content = fs.readFileSync(path.join(ROOT, f), "utf8");
            const addedLines = content
              .split(/\r?\n/)
              .map((l) => `+${l}`)
              .join("\n");
            diffs.push(`+++ b/${f}\n${addedLines}`);
          } catch {
            // Ignore unreadable binary/transient files
          }
        }
      }
    }
  }

  return {
    files: [...fileSet],
    diffText: diffs.join("\n"),
    changedLineMap,
  };
}

function runChangedLinesLint(changedLineMap) {
  const targetFiles = [...changedLineMap.keys()].filter((rel) =>
    fs.existsSync(path.join(ROOT, rel)),
  );

  console.log("\n[guardrail] Running: ESLint on changed code lines");
  if (targetFiles.length === 0) {
    console.log("[guardrail] No changed JS/TS code files to lint.");
    return;
  }

  const eslintBin = path.join(ROOT, "node_modules", "eslint", "bin", "eslint.js");
  const result = spawnSync(
    process.execPath,
    [eslintBin, "--format", "json", ...targetFiles],
    {
      cwd: ROOT,
      encoding: "utf8",
      maxBuffer: 20 * 1024 * 1024,
    },
  );

  if (!result.stdout) {
    console.error(result.stderr || "[guardrail] ESLint failed to produce output.");
    process.exit(result.status || 1);
  }

  let report;
  try {
    report = JSON.parse(result.stdout);
  } catch {
    console.error(result.stdout);
    console.error(result.stderr);
    process.exit(1);
  }

  const blockingErrors = [];
  let ignoredLegacyErrors = 0;

  for (const entry of report) {
    const rel = path.relative(ROOT, entry.filePath).replace(/\\/g, "/");
    const scope = changedLineMap.get(rel);
    if (!scope) continue;

    for (const msg of entry.messages ?? []) {
      if (msg.severity !== 2) continue;
      let touchesChangedLine = scope === "ALL" || msg.line == null;
      if (!touchesChangedLine && scope instanceof Set) {
        const end = msg.endLine ?? msg.line;
        for (let line = msg.line; line <= end; line++) {
          if (scope.has(line)) {
            touchesChangedLine = true;
            break;
          }
        }
      }

      if (touchesChangedLine) {
        const loc = msg.line != null ? `${msg.line}:${msg.column ?? 1}` : "file";
        blockingErrors.push(
          `  ${rel}:${loc}  error  ${msg.message}  (${msg.ruleId ?? "syntax"})`,
        );
      } else {
        ignoredLegacyErrors++;
      }
    }
  }

  if (blockingErrors.length > 0) {
    console.error(
      `\n[guardrail] ESLint found ${blockingErrors.length} error(s) on changed lines:`,
    );
    console.error(blockingErrors.join("\n"));
    process.exit(1);
  }

  const legacyNote =
    ignoredLegacyErrors > 0
      ? ` (${ignoredLegacyErrors} pre-existing error(s) on untouched lines ignored)`
      : "";
  console.log(
    `[guardrail] ESLint clean across ${targetFiles.length} changed code file(s)${legacyNote}.`,
  );
}

function isStampValidForPush(updates) {
  const stampPath = getStampPath();
  if (!stampPath || !fs.existsSync(stampPath)) return null;

  try {
    const stamp = JSON.parse(fs.readFileSync(stampPath, "utf8"));
    if (!stamp?.tree || typeof stamp.timestamp !== "number") return null;
    if (Date.now() - stamp.timestamp > STAMP_TTL_MS) return null;

    const nonDeleteUpdates = updates.filter(
      (u) => u.localSha && !ZERO_SHA.test(u.localSha),
    );
    if (nonDeleteUpdates.length === 0) {
      const headTree = git(["rev-parse", "HEAD^{tree}"], { allowFailure: true });
      return headTree && headTree === stamp.tree ? stamp.tree : null;
    }

    for (const { localSha } of nonDeleteUpdates) {
      const pushedTree = git(["rev-parse", `${localSha}^{tree}`], {
        allowFailure: true,
      });
      if (!pushedTree || pushedTree !== stamp.tree) return null;
    }
    return stamp.tree;
  } catch {
    return null;
  }
}

function writeStampIfExactTree() {
  const stampPath = getStampPath();
  if (!stampPath) return;

  // Only stamp when the working tree on disk matches the staged index tree
  // (no unstaged edits to tracked files and no untracked non-ignored files),
  // so `git commit` produces the exact tree that just passed lint/test/build.
  const unstaged = spawnSync("git", ["diff", "--quiet"], { cwd: ROOT });
  if (unstaged.status !== 0) return;

  const untracked = git(["ls-files", "--others", "--exclude-standard"], {
    allowFailure: true,
  });
  if (untracked) return;

  const tree = git(["write-tree"], { allowFailure: true });
  if (!tree) return;

  fs.writeFileSync(
    stampPath,
    JSON.stringify({ tree, timestamp: Date.now() }, null, 2),
    "utf8",
  );
}

function runNpmStep(scriptName) {
  console.log(`\n[guardrail] Running: npm run ${scriptName}`);
  const isWin = process.platform === "win32";
  const result = isWin
    ? spawnSync("cmd.exe", ["/d", "/s", "/c", `npm run ${scriptName}`], {
        cwd: ROOT,
        stdio: "inherit",
      })
    : spawnSync("npm", ["run", scriptName], {
        cwd: ROOT,
        stdio: "inherit",
      });

  if (result.status !== 0) {
    console.error(`\n[guardrail] Failed at: npm run ${scriptName}`);
    process.exit(result.status ?? 1);
  }
}

function main() {
  const args = new Set(process.argv.slice(2));

  if (args.has("--install-hooks")) {
    installHooks();
    return;
  }

  const isHook = args.has("--hook");
  const updates = isHook ? readHookUpdatesFromStdin() : [];

  if (
    isHook &&
    updates.length > 0 &&
    updates.every((u) => !u.localSha || ZERO_SHA.test(u.localSha))
  ) {
    // Remote ref deletion only; nothing to build.
    return;
  }

  console.log(
    isHook
      ? "[guardrail] Running pre-push checks..."
      : "[guardrail] Running push guardrail checks...",
  );

  const { files, diffText, changedLineMap } = collectFilesAndDiff({
    isHook,
    updates,
  });
  checkBlockedPaths(files);
  scanDiffForSecrets(diffText);

  if (isHook) {
    const verifiedTree = isStampValidForPush(updates);
    if (verifiedTree) {
      console.log(
        `[guardrail] Tree ${verifiedTree.slice(0, 10)} already verified by check:push — skipping duplicate lint/test/build.`,
      );
      return;
    }

    const dirtyStatus = git(["status", "--porcelain"], { allowFailure: true });
    if (dirtyStatus) {
      console.warn(
        "[guardrail] Note: working tree has uncommitted changes; lint/test/build will run against files on disk.",
      );
    }
  }

  runChangedLinesLint(changedLineMap);
  runNpmStep("test");
  runNpmStep("build");

  if (!isHook) {
    writeStampIfExactTree();
  }

  console.log("\n[guardrail] All checks passed.");
}

main();
