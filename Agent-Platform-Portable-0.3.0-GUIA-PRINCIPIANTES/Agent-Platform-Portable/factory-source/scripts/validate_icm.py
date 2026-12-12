#!/usr/bin/env python3
"""Static validator for agent-platform ICM structure, links, parity, and core immutability."""

from __future__ import annotations

import hashlib
import re
import sys
from pathlib import Path

REPO = Path(__file__).resolve().parent.parent

EXPECTED_AGENTS = {
    "hackathon-orchestrator",
    "independent-validator",
    "personal-orchestrator",
    "security-analyst",
    "software-engineer",
    "technical-teacher-v2",
}

CORE_BASELINE_SHA256 = {
    "core/operating-principles.md": "61a37c8317c293b0fcf597b12a4f39f012d74b5535fd6ea439d3d9ebbbac7dc8",
    "core/orchestration-policy.md": "1327442117f65ae39b25500d6f0c05bbae93e12338686cdf55ef96f972519776",
    "core/security-boundaries.md": "b122cd0f5445409721ea3d4be1a50d2f216833677c5ad17472355dff0049d730",
    "core/skill-routing.md": "6f2d22b77401aae1400e05842983552d9aaa54ea42c3d535be834649367698b1",
    "core/task-contracts.md": "0eab292ee14c12cac39c379baf9af3596cd4eed603d6116f1583b929b72f4c9b",
    "core/verification-gates.md": "021221add6701be8dc4affb817b07a69d7d1fab904f5b53064c5000adc492f51",
}

LINK_RX = re.compile(r"\[[^\]]*\]\(([^)#\s]+)")


def sha256(path: Path) -> str:
    return hashlib.sha256(path.read_bytes()).hexdigest()


def parse_frontmatter(text: str) -> dict[str, str]:
    m = re.match(r"\A---\s*\n(.*?)\n---", text, re.S)
    if not m:
        return {}
    fm = m.group(1)
    out: dict[str, str] = {}
    for key in ("name", "description", "mainAgent", "subagent"):
        km = re.search(rf"(?ms)^{key}:\s*(.+?)(?=\n[a-zA-Z0-9_-]+:|\Z)", fm)
        if km:
            out[key] = km.group(1).strip()
    return out


def main() -> int:
    errors: list[str] = []

    # 1. Core immutability
    for rel, expected_hash in CORE_BASELINE_SHA256.items():
        p = REPO / rel
        if not p.is_file():
            errors.append(f"MISSING_CORE: {rel}")
        elif sha256(p) != expected_hash:
            errors.append(f"CORE_MODIFIED: {rel}")

    # 2. Exactly 6 registered agents
    agent_dirs = {p.name for p in (REPO / "agents").iterdir() if p.is_dir()}
    if agent_dirs != EXPECTED_AGENTS:
        errors.append(f"AGENT_SET_MISMATCH: actual={sorted(agent_dirs)} expected={sorted(EXPECTED_AGENTS)}")

    for name in sorted(EXPECTED_AGENTS):
        am = REPO / "agents" / name / "agent.md"
        if not am.is_file():
            errors.append(f"MISSING_AGENT_MD: {am}")
            continue
        txt = am.read_text(encoding="utf-8")
        fm = parse_frontmatter(txt)
        if fm.get("name") != name:
            errors.append(f"BAD_AGENT_NAME: {am} -> {fm.get('name')}")
        if not fm.get("description"):
            errors.append(f"MISSING_AGENT_DESC: {am}")
        if name != "technical-teacher-v2" and re.search(r"(?m)^\s*-\s*wait\s*$", txt):
            errors.append(f"OBSOLETE_WAIT_TOOL: {am}")

    # Check independent-validator read-only contract
    iv = (REPO / "agents/independent-validator/agent.md").read_text(encoding="utf-8")
    if "write_file" in iv.split("---", 2)[1] or "edit_file" in iv.split("---", 2)[1]:
        errors.append("VALIDATOR_HAS_WRITE_TOOLS")

    # 3. AGENTS.md <= 60 lines & workflow CONTEXT.md existence
    agents_md = REPO / "AGENTS.md"
    if not agents_md.is_file():
        errors.append("MISSING_ROOT_AGENTS_MD")
    else:
        lines = agents_md.read_text(encoding="utf-8").splitlines()
        if len(lines) > 60:
            errors.append(f"AGENTS_MD_TOO_LONG: {len(lines)} > 60")

    required_contexts = [
        "workflows/hackathon/CONTEXT.md",
        "workflows/hackathon/01_intake/CONTEXT.md",
        "workflows/hackathon/02_plan/CONTEXT.md",
        "workflows/hackathon/03_implement/CONTEXT.md",
        "workflows/hackathon/04_validate/CONTEXT.md",
        "workflows/hackathon/05_integrate_stabilize/CONTEXT.md",
        "workflows/hackathon/06_deliver/CONTEXT.md",
        "docs/system-map.md",
    ]
    for rel in required_contexts:
        if not (REPO / rel).is_file():
            errors.append(f"MISSING_ICM_FILE: {rel}")

    # 4. Relative link resolution across AGENTS.md, docs/system-map.md, workflows/, skills/
    md_scope = [REPO / "AGENTS.md", REPO / "docs/system-map.md"]
    md_scope.extend(sorted((REPO / "workflows").rglob("*.md")))
    md_scope.extend(sorted((REPO / "skills").rglob("*.md")))

    for md in md_scope:
        if not md.is_file():
            continue
        txt = md.read_text(encoding="utf-8")
        for m in LINK_RX.finditer(txt):
            target = m.group(1)
            if target.startswith(("http://", "https://", "mailto:", "file://")):
                continue
            resolved = (md.parent / target).resolve()
            if not resolved.exists():
                errors.append(f"BROKEN_LINK: {md.relative_to(REPO)} -> {target}")

    # 5. Forbidden regressions in active files (excluding docs/backups, .orig, _archive)
    router_txt = (REPO / "skills/orchestration-router/SKILL.md").read_text(encoding="utf-8")
    if "when possible" in router_txt.lower():
        errors.append("ROUTER_WEAK_GATE_D: 'when possible' still present")
    for req_tok in ("T0", "T1", "T2", "T3", "Gate A", "Gate B", "Gate C", "Gate D", "Gate E", "technical-teacher-v2"):
        if req_tok not in router_txt:
            errors.append(f"ROUTER_MISSING_{req_tok}")
    for old_tier in ("| Trivial |", "| Small |", "| Standard |", "| Large |"):
        if old_tier in router_txt:
            errors.append(f"ROUTER_OLD_TIER: {old_tier}")

    reg_txt = (REPO / "skills/ai-regression-testing/SKILL.md").read_text(encoding="utf-8")
    for bad in (".claude/commands/bug-check.md", "/bug-check", "バグチェック", "削除に失敗"):
        if bad in reg_txt:
            errors.append(f"AI_REGRESSION_RESIDUE: {bad}")
    if re.search(r"(?i)SELECT\s+\*\s+FROM|\.select\(\s*[\"']\*[\"']\s*\)", reg_txt):
        errors.append("AI_REGRESSION_RESIDUE: SELECT * query")

    for s in ("api-security-review", "code-review-security", "mcp-server-review", "sca-audit", "secrets-scan"):
        for tname in ("finding.md", "report.md"):
            tp = REPO / "skills" / s / "references/templates" / tname
            ttxt = tp.read_text(encoding="utf-8")
            for bad in ("data/opencre", "templates/finding.md", "Assessor: Claude Code"):
                if bad in ttxt:
                    errors.append(f"TEMPLATE_RESIDUE: {tp.relative_to(REPO)} -> {bad}")
            for req in ("command", "result", "exit_code", "covered_scope", "classification", "freshness_anchor", "executed-real", "simulated-mocked", "unexecuted", "EXTERNAL ACTION — HUMAN APPROVAL REQUIRED"):
                if req not in ttxt:
                    errors.append(f"TEMPLATE_MISSING_{req}: {tp.relative_to(REPO)}")

    code_rev = (REPO / "skills/code-review-security/SKILL.md").read_text(encoding="utf-8")
    if "data/asvs" in code_rev:
        errors.append("CODE_REVIEW_BROKEN_ASVS")

    # Check personal path leakage in active files
    for p in sorted(REPO.rglob("*.md")):
        rel = str(p.relative_to(REPO))
        if rel.startswith(("docs/backups/", "_archive/")) or rel.endswith(".orig"):
            continue
        if "/home/lainux-mint" in p.read_text(encoding="utf-8"):
            errors.append(f"PERSONAL_PATH_LEAK: {rel}")

    # 6. Mirror SHA-256 parity (skills/ & plugin agents)
    for sp in sorted((REPO / "skills").rglob("*")):
        if not sp.is_file():
            continue
        dp = REPO / "deployment/agent-platform-plugin/skills" / sp.relative_to(REPO / "skills")
        if not dp.is_file() or sha256(sp) != sha256(dp):
            errors.append(f"SKILL_MIRROR_MISMATCH: {sp.relative_to(REPO)}")

    for agent_name in ("hackathon-orchestrator", "personal-orchestrator", "independent-validator"):
        ap = REPO / "agents" / agent_name / "agent.md"
        dp = REPO / "deployment/agent-platform-plugin/agents" / f"{agent_name}.md"
        if not dp.is_file() or sha256(ap) != sha256(dp):
            errors.append(f"PLUGIN_AGENT_MISMATCH: {agent_name}")

    if errors:
        print(f"VALIDATE_ICM=FAIL ({len(errors)} errors)")
        for e in errors:
            print(f"  - {e}")
        return 1

    print("VALIDATE_ICM=PASS (0 errors)")
    print(f"  agents={len(agent_dirs)} | core_hashes=6/6 | skill_files_parity=44/44 | plugin_agents_parity=3/3")
    return 0


if __name__ == "__main__":
    sys.exit(main())
