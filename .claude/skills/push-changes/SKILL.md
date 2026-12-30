---
name: push-changes
description: >
  Review changes with a subagent, run the push guardrail (secret scan, lint,
  test, build), commit using caveman-commit rules, and push to GitHub. Trigger
  whenever the user says "push the changes", "push changes", "i-push na",
  "ipush na", "push sa github", "push to github", "commit and push", or
  /push-changes.
---

# Push Changes Guardrail Workflow

End-to-end gated workflow for reviewing, verifying, committing, and pushing repository changes to GitHub. Works identically in **Antigravity** and **Claude Code**.

## Steps (run in order; stop on any gate failure)

### 1. Preflight check

1. Run `git status --short --branch`.
2. Stop immediately if:
   - `HEAD` is detached (ask which branch to use).
   - A merge/rebase is in progress (resolve first).
   - There are no modified/staged/untracked files **and** the branch is not ahead of its upstream (`Nothing to push`).

### 2. Subagent diff & doc-drift review

Launch a read-only **reviewer subagent** before staging/committing:

- **Claude Code:** call the `Agent` tool (`subagent_type: "Explore"` or `"general-purpose"`, `run_in_background: false`).
- **Antigravity:** call `invoke_subagent` (`TypeName: "research"`, `Role: "Pre-Push Diff Reviewer"`).
- *(Fallback only when running inside a restricted child context with no subagent tool: run this audit directly.)*

**Brief for the reviewer subagent:**
1. Inspect `git status --short`, `git diff`, `git diff --cached`, and any new untracked files.
2. Scan changed code using `caveman-review` format (`<file>:L<line>: <severity> <problem>. <fix>.`) for any `🔴 bug` or `🟡 risk` (security, auth bypass, data loss, broken server/client boundary).
3. Check file hygiene: flag any `.env*` (other than `.env.local.example`), keys/tokens/credentials, `docs/plans/**`, `.taste-skill/**`, `.taste/**`, scratch/debug files, or clearly accidental edits.
4. Check guide sync against `PROJECT_GUIDE.md` → *"Keeping this guide updated"*: if a file, screen, editable field, Firestore path/shape, admin page, server action, route, auth rule, or shared convention changed, verify the matching `docs/*.md` file is updated.
5. Return:
   - `VERDICT: PASS` or `VERDICT: BLOCK`
   - Findings list (if any)
   - 1–2 line summary of *why* the changes exist (for the commit message)

**Gate:** If the reviewer returns `VERDICT: BLOCK` (any `🔴 bug`, security/secret leak, forbidden file, or missing required `docs/*.md` update), **STOP** and report the findings to the user. Do **not** commit or push.

### 3. Stage & run automated guardrail (`npm run check:push`)

1. If working-tree changes exist, stage only the intended files explicitly (`git add <paths>` or `git add -u` plus intended new files).
   - **Never** use `git add -f`.
   - **Never** stage `.env*` (except `.env.local.example`), `docs/plans/**`, `.taste-skill/**`, or `.taste/**`.
   - Confirm staged files with `git diff --cached --name-status`.
2. Run:
   ```bash
   npm run check:push
   ```
   This runs `scripts/guardrail-push.mjs`:
   - Blocked-file check (`.env*`, keys/certs, service-account JSONs, `docs/plans/**`, `.taste-skill/**`, `.taste/**`)
   - Diff secret scan (private keys, Vercel Blob tokens, GitHub tokens, hardcoded server secrets)
   - ESLint on changed/added code lines (blocks any new lint error without failing on untouched pre-2026-09 legacy lines)
   - `npm test`
   - `npm run build`
   - Writes a short-lived tree stamp in `.git/guardrail-stamp.json` so `.githooks/pre-push` skips running a duplicate build during `git push`.

**Gate:** If `npm run check:push` fails on any step, **STOP** immediately and report the exact failure. Do **not** commit or push.

### 4. Commit with `caveman-commit`

If there are staged changes (`git diff --cached --quiet` exits non-zero):

1. Follow the `caveman-commit` skill rules (`.agents/skills/caveman-commit/SKILL.md` / `.claude/skills/caveman-commit/SKILL.md`):
   - Subject: `<type>(<scope>): <imperative summary>` (`<scope>` optional; types: `feat`, `fix`, `refactor`, `perf`, `docs`, `test`, `chore`, `build`, `ci`, `style`, `revert`).
   - Imperative mood, `≤50` chars preferred (`72` hard cap), no trailing period.
   - Body **only** when needed (non-obvious *why*, breaking changes, security fixes, migrations, reverts), wrapped at 72 chars.
   - **Never** include AI attribution (`Generated with...`, `Co-authored-by: Claude`, etc.), filler ("This commit..."), or emojis.
2. Run `git commit -m "<subject>"` (add `-m "<body>"` only if a body is warranted).
   - **Never** pass `--no-verify`.
   - **Never** `--amend` a commit already pushed to remote.

### 5. Push to GitHub

1. Push the current branch:
   - If upstream exists: `git push`
   - If new branch without upstream: `git push -u origin <branch>`
2. Hard safety rules:
   - **Never** run `git push --force` or `git push --force-with-lease` unless the user explicitly asked for a force-push.
   - **Never** pass `--no-verify` (`.githooks/pre-push` must remain active).
3. Report concisely:
   - Branch & remote status
   - Commit hash & commit message
   - Subagent review verdict (plus any non-blocking `🔵 nit` notes)
   - Guardrail result (`lint`, `test`, `build`)
