"""Run with Python Playwright and Chrome; tests the Vite source with a mocked host SDK."""
import json
import os
import socket
import subprocess
import time
from pathlib import Path

from playwright.sync_api import sync_playwright

root = Path(__file__).resolve().parents[1]
manifest = json.loads((root / "public" / "panel.json").read_text(encoding="utf8"))
actions = {action["name"]: action for action in manifest["agent"]["actions"]}


def check_schema(schema, depth=1):
    assert depth <= 4
    kind = schema["type"]
    keys = {"object": {"properties", "required", "additionalProperties"},
            "string": {"maxLength", "enum"}, "array": {"items", "maxItems"}, "boolean": set()}
    assert set(schema) <= keys[kind] | {"type"}
    if kind == "object":
        for field in schema["properties"].values():
            check_schema(field, depth + 1)
    elif kind == "array":
        assert 1 <= schema["maxItems"] <= 100
        check_schema(schema["items"], depth + 1)
    elif kind == "string":
        assert 1 <= schema["maxLength"] <= 4000


def check_value(schema, value):
    kind = schema["type"]
    if kind == "object":
        assert isinstance(value, dict)
        assert set(schema.get("required", [])) <= value.keys() <= schema["properties"].keys()
        for key, child in value.items():
            check_value(schema["properties"][key], child)
    elif kind == "string":
        assert isinstance(value, str) and len(value) <= schema["maxLength"]
        assert "enum" not in schema or value in schema["enum"]
    elif kind == "array":
        assert isinstance(value, list) and len(value) <= schema["maxItems"]
        for item in value:
            check_value(schema["items"], item)
    else:
        assert kind == "boolean" and isinstance(value, bool)


for action in actions.values():
    check_schema(action["input"])
    if action["kind"] == "read":
        check_schema(action["output"])
assert len(actions) == 4
assert len(json.dumps(manifest["agent"]).encode()) < 8192

sdk = """
const listeners = {}; let sequence = 0;
window.deska = {
  place:'panel', on:(name,fn)=>listeners[name]=fn,
  ready:async()=>({agent:{tasks:0}}), storage:{get:async()=>null,set:async()=>{}},
  agent:{respond:async(id,result)=>{window.answers[id]=result}}
};
window.answers = {};
window.call = async (action,input) => {
  const id = `call-${++sequence}`;
  await listeners['agent.action']({callId:id,action,input});
  return window.answers[id];
};
window.allow = tasks => listeners['agent.connected']({tasks});
"""


def launch_mission(page, call, title):
    page.locator(".rl-actions").get_by_text("[ modelos ]").click()
    page.locator(".cm-mode").last.click()
    for index, checkbox in enumerate(page.locator(".cm-check input").all()):
        checkbox.set_checked(index < 2)
    page.keyboard.press("Escape")
    prompt = page.locator("#rl-prompt")
    page.evaluate("allow(1)")
    prompt.fill(title)
    prompt.press("Enter")
    state = call()
    assert state["running"] and state["prompt"] == title, state
    assert len(state["roles"]) == 2
    page.locator('[data-mission-state="running"]').wait_for()
    return state, [role["role"] for role in state["roles"]]


with socket.socket() as sock:
    sock.bind(("127.0.0.1", 0))
    port = sock.getsockname()[1]
pnpm = "pnpm.cmd" if __import__("os").name == "nt" else "pnpm"
vite_env = os.environ.copy()
vite_env["VITE_MISSION_TIMEOUT_MS"] = "12000"
server = subprocess.Popen([pnpm, "exec", "vite", "--host", "127.0.0.1", "--port", str(port), "--strictPort"], cwd=root, env=vite_env)
try:
    for _ in range(100):
        try:
            with socket.create_connection(("127.0.0.1", port), timeout=0.2):
                break
        except OSError:
            time.sleep(0.1)
    else:
        raise RuntimeError("Vite dev server did not start")

    with sync_playwright() as playwright:
        browser = playwright.chromium.launch(channel="chrome")
        page = browser.new_page()
        page.set_default_timeout(5000)
        page.route("**/__deska/sdk.js", lambda route: route.fulfill(body=sdk, content_type="application/javascript"))
        page.goto(f"http://127.0.0.1:{port}/#/realm")
        page.wait_for_selector("#rl-prompt")
        page.evaluate("""async () => {
          const { bus } = await import('/src/lib/bus.ts');
          const { ClosedRunIds } = await import('/src/lib/closed-run-ids.ts');
          const { startMissionDeadline } = await import('/src/lib/mission-deadline.ts');
          window.runEndedEvents = [];
          bus.on(message => { if (message.type === 'run-ended') window.runEndedEvents.push(message.runId); });
          let current = 'old-run', fired = 0, cleared = 0, callback;
          const cancel = startMissionDeadline('old-run', () => current, () => fired++, 10,
            cb => { callback = cb; return 7; }, handle => { if (handle === 7) cleared++; });
          current = 'new-run'; callback();
          window.staleDeadlineFired = fired;
          cancel();
          window.deadlineClearCount = cleared;
          let normalFired = 0, normalCleared = 0, normalCallback;
          const clearNormal = startMissionDeadline('live-run', () => 'live-run', () => normalFired++, 10,
            cb => { normalCallback = cb; return 8; }, handle => { if (handle === 8) normalCleared++; });
          clearNormal(); clearNormal(); normalCallback();
          window.normalDeadlineFired = normalFired;
          window.normalDeadlineClearCount = normalCleared;
          const closed = new ClosedRunIds();
          for (let i = 0; i < 5000; i++) closed.add(`closed-run-${i}`);
          window.closedRunFilterNoFalseNegatives = Array.from({length:5000}, (_,i) => closed.has(`closed-run-${i}`)).every(Boolean);
          window.closedRunFilterBytes = closed.bits?.byteLength ?? 32768 * 4;
        }""")
        assert page.evaluate("window.staleDeadlineFired") == 0
        assert page.evaluate("window.deadlineClearCount") == 0  # stale callback self-disarmed
        assert page.evaluate("window.normalDeadlineFired") == 0
        assert page.evaluate("window.normalDeadlineClearCount") == 1
        assert page.evaluate("window.closedRunFilterNoFalseNegatives") is True
        assert page.evaluate("window.closedRunFilterBytes") == 131072

        def call(action="read_world_state", **data):
            spec = actions[action]
            check_value(spec["input"], data)
            result = page.evaluate("args => window.call(args[0], args[1])", [action, data])
            if spec["kind"] == "read":
                check_value(spec["output"], result)
            else:
                assert result in ({"ok": True}, {"ok": False, "error": "conflict"}, {"ok": False, "error": "invalid"}), result
            return result

        assert call() == {"running": False, "roles": []}
        state, (first, second) = launch_mission(page, call, "T30 integridad terminal")
        run = state["runId"]
        assert page.evaluate("role => window.call('publish_agent_output',{role,text:'null run id',final:true,runId:null})", first) == {"ok": False, "error": "conflict"}
        assert call("assign_role_status", role=first, status="thinking", runId="wrong") == {"ok": False, "error": "conflict"}
        assert call("assign_role_status", role="software-engineer", status="thinking", runId=run) == {"ok": False, "error": "invalid"}
        assert call("assign_role_status", role=first, status="thinking", runId=run) == {"ok": True}
        assert call("trigger_agent_spell", role=first, target="software-engineer", runId=run) == {"ok": False, "error": "invalid"}
        assert call("trigger_agent_spell", role=first, target=second, runId=run) == {"ok": True}

        # Concurrent same-role finals: exactly one reservation wins; original output survives.
        concurrent_same = page.evaluate("""async ([role,runId]) => Promise.all([
          window.call('publish_agent_output',{role,text:'original concurrent final',final:true,runId}),
          window.call('publish_agent_output',{role,text:'contradictory concurrent final',final:true,runId})
        ])""", [first, run])
        assert concurrent_same.count({"ok": True}) == 1, concurrent_same
        assert concurrent_same.count({"ok": False, "error": "conflict"}) == 1, concurrent_same
        first_state = call()["roles"][0]
        assert first_state["output"] in ("original concurrent final", "contradictory concurrent final"), first_state
        original = first_state["output"]
        assert call("publish_agent_output", role=first, text="late partial", runId=run) == {"ok": False, "error": "conflict"}
        assert call("publish_agent_output", role=first, text="overwrite", final=True, runId=run) == {"ok": False, "error": "conflict"}
        assert call("assign_role_status", role=first, status="thinking", runId=run) == {"ok": False, "error": "conflict"}
        assert call("trigger_agent_spell", role=first, target=second, runId=run) == {"ok": False, "error": "conflict"}
        assert call("trigger_agent_spell", role=second, target=first, runId=run) == {"ok": False, "error": "conflict"}
        state = call()
        assert state["running"] and next(r for r in state["roles"] if r["role"] == first)["output"] == original
        assert call("publish_agent_output", role=second, text="segundo rol sigue", final=True, runId=run) == {"ok": True}
        page.wait_for_selector(".rl-command button[type=submit]")
        assert call()["running"] is False
        assert page.evaluate("id => window.runEndedEvents.filter(runId => runId === id).length", run) == 1
        assert page.evaluate("role => window.call('publish_agent_output',{role,text:'null run after close',final:true,runId:null})", second) == {"ok": False, "error": "conflict"}
        assert call("publish_agent_output", role=second, text="closed late", final=True, runId=run) == {"ok": False, "error": "conflict"}

        # Two distinct active roles can finish concurrently; mission closes after both.
        state, (role_a, role_b) = launch_mission(page, call, "T30 finalización concurrente")
        run2 = state["runId"]
        concurrent_roles = page.evaluate("""async ([a,b,runId]) => Promise.all([
          window.call('publish_agent_output',{role:a,text:'A final',final:true,runId}),
          window.call('publish_agent_output',{role:b,text:'B final',final:true,runId})
        ])""", [role_a, role_b, run2])
        assert concurrent_roles == [{"ok": True}, {"ok": True}], concurrent_roles
        page.wait_for_selector(".rl-command button[type=submit]")
        closed = call()
        assert closed["running"] is False
        assert page.evaluate("id => window.runEndedEvents.filter(runId => runId === id).length", run2) == 1
        assert call("publish_agent_output", role=role_a, text="late after close", final=True, runId=run2) == {"ok": False, "error": "conflict"}

        # A new run has an independent terminal set; error is a terminal completion too.
        state, (error_role, remaining_role) = launch_mission(page, call, "T30 aislamiento por runId")
        run3 = state["runId"]
        assert run3 != run2
        assert call("publish_agent_output", role=error_role, text="old run replay", final=True, runId=run2) == {"ok": False, "error": "conflict"}
        assert call("assign_role_status", role=error_role, status="error", note="error terminal de prueba", runId=run3) == {"ok": True}
        assert call("publish_agent_output", role=error_role, text="no debe reemplazar error", final=True, runId=run3) == {"ok": False, "error": "conflict"}
        assert call("assign_role_status", role=remaining_role, status="done", note="fin del rol restante", runId=run3) == {"ok": True}
        page.wait_for_selector(".rl-command button[type=submit]")
        assert call()["running"] is False
        assert page.evaluate("id => window.runEndedEvents.filter(runId => runId === id).length", run3) == 1

        # Manual cancellation is visible, closes the MCP mission, and a new run is isolated.
        state, (cancel_role, next_role) = launch_mission(page, call, "T31 cancelaciÃ³n")
        cancelled_id = state["runId"]
        immediate_after_cancel = page.evaluate("""async ([role,runId]) => {
          const button = document.querySelector('.rl-command button[type=button]');
          button.click(); button.click();
          return await window.call('publish_agent_output',{role,text:'race after cancel',final:true,runId});
        }""", [cancel_role, cancelled_id])
        assert immediate_after_cancel == {"ok": False, "error": "conflict"}
        page.locator('[data-mission-state="cancelled"]').wait_for()
        page.wait_for_function("runId => window.runEndedEvents.filter(id => id === runId).length === 1", arg=cancelled_id)
        assert call("publish_agent_output", role=cancel_role, text="late after cancel", final=True, runId=cancelled_id) == {"ok": False, "error": "conflict"}
        page.evaluate("""async ([runId,role]) => {
          const { bus } = await import('/src/lib/bus.ts');
          bus.emit({type:'run-started',runId,prompt:'stale replay',roles:[role]});
        }""", [cancelled_id, cancel_role])
        assert page.locator('[data-mission-state="cancelled"]').count() == 1
        assert call("publish_agent_output", role=cancel_role, text="reopened after cancel", final=True, runId=cancelled_id) == {"ok": False, "error": "conflict"}
        page.evaluate("""async ([role]) => {
          const { bus } = await import('/src/lib/bus.ts');
          bus.emit({type:'run-event',runId:null,event:{type:'chunk',role,text:'late global event'}});
        }""", [cancel_role])
        assert "late global event" not in page.locator(".rl-agent-body").inner_text()
        page.wait_for_selector(".rl-command button[type=submit]")

        # A new external run may start after cancellation; only the closed ID stays invalid.
        external_id = "fresh-external-run"
        page.evaluate("""async ([runId,role]) => {
          const { bus } = await import('/src/lib/bus.ts');
          bus.emit({type:'run-started',runId,prompt:'external fresh run',roles:[role]});
        }""", [external_id, cancel_role])
        assert call()["runId"] == external_id
        assert call("publish_agent_output", role=cancel_role, text="external result", final=True, runId=external_id) == {"ok": True}
        page.locator(".rl-command button[type=button]").click()
        page.locator('[data-mission-state="cancelled"]').wait_for()
        assert call("publish_agent_output", role=cancel_role, text="late external result", final=True, runId=external_id) == {"ok": False, "error": "conflict"}
        page.wait_for_selector(".rl-command button[type=submit]")

        # A start/end pair queued before the bridge's deferred start check cannot reopen a closed run.
        closed_before_adopt = "closed-before-adopt"
        page.evaluate("""async ([runId,role]) => {
          const { bus } = await import('/src/lib/bus.ts');
          bus.emit({type:'run-started',runId,prompt:'already closed',roles:[role]});
          bus.emit({type:'run-ended',runId});
        }""", [closed_before_adopt, cancel_role])
        assert call()["running"] is False
        assert call("publish_agent_output", role=cancel_role, text="closed before adopt", final=True, runId=closed_before_adopt) == {"ok": False, "error": "conflict"}

        new_state, (new_role, other_new_role) = launch_mission(page, call, "T31 nuevo run")
        new_id = new_state["runId"]
        assert new_id != cancelled_id
        page.evaluate("""async () => {
          const { bus } = await import('/src/lib/bus.ts');
          bus.emit({type:'run-started',runId:'stale-start',prompt:'stale',roles:['hackathon-orchestrator']});
        }""")
        assert call()["runId"] == new_id
        assert call("publish_agent_output", role=new_role, text="survived stale start", final=True, runId=new_id) == {"ok": True}
        page.evaluate("""async ([role]) => {
          const { bus } = await import('/src/lib/bus.ts');
          bus.emit({type:'run-event',runId:null,event:{type:'chunk',role,text:'null id contamination'}});
        }""", [new_role])
        assert "null id contamination" not in page.locator(".rl-agent-body").inner_text()
        assert call("publish_agent_output", role=cancel_role, text="old cancel run replay", final=True, runId=cancelled_id) == {"ok": False, "error": "conflict"}
        assert call("publish_agent_output", role=other_new_role, text="complete new run", final=True, runId=new_id) == {"ok": True}
        page.locator('[data-mission-state="completed"]').wait_for()
        assert page.locator(".rl-command button[type=button]").count() == 0

        # A mission with no responses reaches its configured deadline and rejects late writes.
        timed_state, (timed_role, _) = launch_mission(page, call, "T31 timeout")
        timed_id = timed_state["runId"]
        page.locator('[data-mission-state="timed_out"]').wait_for(timeout=20000)
        page.wait_for_function("runId => window.runEndedEvents.filter(id => id === runId).length === 1", arg=timed_id)
        assert call("publish_agent_output", role=timed_role, text="late after timeout", final=True, runId=timed_id) == {"ok": False, "error": "conflict"}
        browser.close()
        print("PASS: T30 terminal/concurrent/contract checks; T31 deterministic stale deadline, cancellation, timeout, late writes and new-run isolation")
finally:
    server.terminate()
    server.wait(timeout=10)
