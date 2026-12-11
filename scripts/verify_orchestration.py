#!/usr/bin/env python3
"""Read-only fail-closed verifier for unified orchestration in hacka."""

from __future__ import annotations

import json
import os
import re
import stat
import subprocess
import sys
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
FACTORY_ROOT = ROOT.parent / "agent-platform-integration" / "01-integracion" / "Agent-Platform-Unified"

REQUIRED_REGULAR_FILES = (
    "AGENTS.md",
    ".icm/README.md",
    ".icm/run-manifest.template.yaml",
    "docs/PLAYBOOK-EQUIPO.md",
    "docs/plans/TASK-TEMPLATE.md",
    ".github/PULL_REQUEST_TEMPLATE.md",
    "docs/MANUAL-ORQUESTACION.html",
    "docs/MANUAL-ORQUESTACION.pdf",
    "docs/producto.md",
    "docs/design/tokens.json",
    "docs/inbox/README.md",
    "docs/references/REQUESTS.md",
    ".env.example",
    ".gitignore",
)

FORBIDDEN_PATHS = (
    ".mcp.json",
    "skills",
    ".claude/skills",
    "tools/agent-platform",
    "core",
    "agents",
    "workflows",
)

CANONICAL_STATES = (
    "planned",
    "ready",
    "in_progress",
    "blocked",
    "ready_for_review",
    "changes_requested",
    "accepted",
    "cancelled",
)

CANONICAL_TASK_FIELDS = (
    "task_id",
    "tier",
    "objective",
    "context",
    "agent",
    "agent_role",
    "workspace",
    "read_set",
    "write_set",
    "excluded_paths",
    "shared_resources",
    "allowed_actions",
    "approval_scope",
    "dependencies",
    "interface_contract",
    "skills",
    "acceptance_criteria",
    "verification_plan",
    "stop_conditions",
    "status",
    "evidence",
    "blockers",
)

EVIDENCE_FIELDS = (
    "command",
    "result",
    "exit_code",
    "covered_scope",
    "classification",
    "freshness_anchor",
)

REGRESSION_PATTERNS: tuple[tuple[str, re.Pattern[str]], ...] = (
    ("VETO_EXEMPTION_RESIDUE", re.compile(r"(?i)exento\s+del\s+veto|exenta\s+del\s+veto|eximir\s+PRs\s+de\s+documentacion")),
    ("UNPINNED_NPX_RESIDUE", re.compile(r"(?i)\bnpx\s+-y\b")),
    ("PLAYWRIGHT_LATEST_RESIDUE", re.compile(r"(?i)@playwright/mcp@latest")),
    ("FILESYSTEM_MCP_RESIDUE", re.compile(r"(?i)@modelcontextprotocol/server-filesystem")),
    ("OLD_PLATFORM_030_RESIDUE", re.compile(r"(?i)Agent\s+Platform\s+0\.3\.0")),
    ("OLD_TOOLS_PATH_RESIDUE", re.compile(r"tools/agent-platform")),
    ("OLD_TICKET_STATES_RESIDUE", re.compile(r"DRAFT\s*\|\s*READY|status:\s*[\"']?(?:DRAFT|READY|IN_PROGRESS|IN_REVIEW|DONE)[\"']?\b|\bEstado:\s*(?:DRAFT|READY|IN_PROGRESS|IN_REVIEW|DONE)\b")),
    ("OLD_SKILL_FILE_REF", re.compile(r"skills/(?:grill-me|research-brief|security-review|visual-qa-review|task-handoff|adr-writer|design-system-builder|ui-prototype-artifact|artifact-preview)\.md")),
    ("GITHUB_TOKEN_SECRET", re.compile(r"\bgh[pousr]_[A-Za-z0-9]{36}\b")),
    ("API_SK_SECRET", re.compile(r"\bsk-(?:proj-|live-|test-)?[A-Za-z0-9_-]{20,}\b")),
    ("AWS_ACCESS_KEY_SECRET", re.compile(r"\bAKIA[0-9A-Z]{16}\b")),
    ("PRIVATE_KEY_HEADER", re.compile(r"-----BEGIN [A-Z ]*PRIVATE KEY-----")),
)

TEXT_SCAN_SUFFIXES = {".md", ".html", ".yaml", ".yml", ".json", ".py", ".txt", ".example"}
LINK_RX = re.compile(r"\[[^\]]*\]\(([^)#\s]+)")


def is_regular_non_symlink(path: Path) -> bool:
    try:
        st = os.lstat(path)
    except OSError:
        return False
    return stat.S_ISREG(st.st_mode)


def main() -> int:
    errors: list[str] = []

    # 1. Required regular files
    for rel in REQUIRED_REGULAR_FILES:
        if not is_regular_non_symlink(ROOT / rel):
            errors.append(f"MISSING_OR_UNSAFE_FILE: {rel}")

    # 2. CLAUDE.md symlink -> AGENTS.md
    claude_md = ROOT / "CLAUDE.md"
    try:
        st = os.lstat(claude_md)
        if not stat.S_ISLNK(st.st_mode):
            errors.append("CLAUDE_MD_NOT_SYMLINK")
        else:
            target = os.readlink(claude_md)
            if target != "AGENTS.md":
                errors.append(f"CLAUDE_MD_BAD_TARGET: {target}")
            if claude_md.resolve() != (ROOT / "AGENTS.md").resolve():
                errors.append("CLAUDE_MD_RESOLUTION_MISMATCH")
    except OSError as exc:
        errors.append(f"CLAUDE_MD_STAT_ERROR: {exc}")

    # 3. AGENTS.md length and core anchors
    agents_md = ROOT / "AGENTS.md"
    if is_regular_non_symlink(agents_md):
        agents_txt = agents_md.read_text(encoding="utf-8")
        lines = agents_txt.splitlines()
        if len(lines) > 60:
            errors.append(f"AGENTS_MD_TOO_LONG: {len(lines)} > 60")
        for token in ("0.4.0", "core/task-contracts.md", "core/verification-gates.md", ".icm/"):
            if token not in agents_txt:
                errors.append(f"AGENTS_MD_MISSING_ANCHOR: {token}")

    # 4. Forbidden legacy or duplicated factory paths
    for rel in FORBIDDEN_PATHS:
        p = ROOT / rel
        try:
            os.lstat(p)
            errors.append(f"FORBIDDEN_PATH_EXISTS: {rel}")
        except FileNotFoundError:
            pass

    # 5. Canonical schema checks
    tpl = ROOT / "docs/plans/TASK-TEMPLATE.md"
    if is_regular_non_symlink(tpl):
        tpl_txt = tpl.read_text(encoding="utf-8")
        for state in CANONICAL_STATES:
            if state not in tpl_txt:
                errors.append(f"TASK_TEMPLATE_MISSING_STATE: {state}")
        for field in CANONICAL_TASK_FIELDS:
            if f"{field}:" not in tpl_txt:
                errors.append(f"TASK_TEMPLATE_MISSING_FIELD: {field}")

    pr_tpl = ROOT / ".github/PULL_REQUEST_TEMPLATE.md"
    if is_regular_non_symlink(pr_tpl):
        pr_txt = pr_tpl.read_text(encoding="utf-8")
        for field in EVIDENCE_FIELDS:
            if field not in pr_txt:
                errors.append(f"PR_TEMPLATE_MISSING_EVIDENCE_FIELD: {field}")
        if "write_set: []" not in pr_txt:
            errors.append("PR_TEMPLATE_MISSING_READONLY_REVIEWER_RULE")

    # 6. Design tokens JSON validity
    tokens_path = ROOT / "docs/design/tokens.json"
    if is_regular_non_symlink(tokens_path):
        try:
            tokens = json.loads(tokens_path.read_text(encoding="utf-8"))
            for key in ("color", "typography", "spacing", "breakpoints"):
                if key not in tokens:
                    errors.append(f"TOKENS_MISSING_KEY: {key}")
        except (json.JSONDecodeError, UnicodeDecodeError) as exc:
            errors.append(f"TOKENS_INVALID_JSON: {exc}")

    # 7. Regression & secret scan across repository text files (skip .env, .envrc, .git, self)
    self_path = Path(__file__).resolve()
    scanned = 0
    for dirpath, dirnames, filenames in os.walk(ROOT, followlinks=False):
        dirnames[:] = sorted(d for d in dirnames if d not in (".git", "node_modules", "__pycache__"))
        for fname in sorted(filenames):
            fpath = Path(dirpath) / fname
            rel = fpath.relative_to(ROOT).as_posix()
            if rel in (".env", ".env.local", ".envrc", ".claude/settings.local.json"):
                continue
            if fpath.resolve() == self_path:
                continue
            if fpath.suffix.lower() not in TEXT_SCAN_SUFFIXES:
                continue
            if not is_regular_non_symlink(fpath):
                continue
            scanned += 1
            try:
                raw = fpath.read_bytes()
            except OSError as exc:
                errors.append(f"SCAN_READ_ERROR: {rel} ({exc})")
                continue
            if b"\x00" in raw:
                errors.append(f"SCAN_BINARY_NUL: {rel}")
                continue
            try:
                txt = raw.decode("utf-8")
            except UnicodeDecodeError as exc:
                errors.append(f"SCAN_INVALID_UTF8: {rel} ({exc})")
                continue
            for label, rx in REGRESSION_PATTERNS:
                if rx.search(txt):
                    errors.append(f"REGRESSION_OR_SECRET_HIT: {rel} -> {label}")

    # 8. Relative Markdown link integrity
    md_files = sorted(
        p
        for p in ROOT.rglob("*.md")
        if ".git" not in p.parts and "node_modules" not in p.parts and is_regular_non_symlink(p)
    )
    for md in md_files:
        txt = md.read_text(encoding="utf-8")
        for m in LINK_RX.finditer(txt):
            target = m.group(1)
            if target.startswith(("http://", "https://", "mailto:", "file://")):
                continue
            resolved = (md.parent / target).resolve()
            if not resolved.exists():
                errors.append(f"BROKEN_MD_LINK: {md.relative_to(ROOT).as_posix()} -> {target}")

    # 9. Gitignore protection for .env and .claude/settings.local.json
    gi_path = ROOT / ".gitignore"
    if is_regular_non_symlink(gi_path):
        gi_lines = {line.strip() for line in gi_path.read_text(encoding="utf-8").splitlines()}
        for required_ignore in (".env", ".env.*", "!.env.example", ".envrc", ".claude/settings.local.json"):
            if required_ignore not in gi_lines:
                errors.append(f"GITIGNORE_MISSING: {required_ignore}")

    if (ROOT / ".git").is_dir():
        for ignored_target in (".env", ".env.production", ".envrc", ".claude/settings.local.json"):
            res = subprocess.run(
                ["git", "-C", str(ROOT), "check-ignore", "-q", ignored_target],
                check=False,
            )
            if res.returncode != 0:
                errors.append(f"GIT_CHECK_IGNORE_FAILED: {ignored_target}")
        ex_res = subprocess.run(
            ["git", "-C", str(ROOT), "check-ignore", "-q", ".env.example"],
            check=False,
        )
        if ex_res.returncode == 0:
            errors.append("GIT_CHECK_IGNORE_SHOULD_NOT_IGNORE: .env.example")

    # 10. Adjacent Agent Platform Unified 0.4.0 check (if present)
    factory_status = "absent"
    if FACTORY_ROOT.is_dir():
        ver_file = FACTORY_ROOT / "VERSION"
        man_file = FACTORY_ROOT / "manifest.json"
        if not is_regular_non_symlink(ver_file) or ver_file.read_text(encoding="utf-8").strip() != "0.4.0":
            errors.append("FACTORY_VERSION_MISMATCH")
        elif not is_regular_non_symlink(man_file):
            errors.append("FACTORY_MANIFEST_MISSING")
        else:
            man = json.loads(man_file.read_text(encoding="utf-8"))
            if man.get("version") != "0.4.0" or man.get("agents") != 6 or man.get("skills") != 24 or man.get("workflows") != 7:
                errors.append("FACTORY_MANIFEST_MISMATCH")
            else:
                factory_status = "0.4.0 (6 agents, 24 skills, 7 workflows)"

    if errors:
        print(f"VERIFY_ORCHESTRATION=FAIL ({len(errors)} errors)")
        for err in errors:
            print(f"  - {err}")
        return 1

    print(
        f"VERIFY_ORCHESTRATION=PASS (0 errors) | scanned_text_files={scanned} "
        f"| md_links_checked={len(md_files)} | factory={factory_status}"
    )
    return 0


if __name__ == "__main__":
    sys.exit(main())
