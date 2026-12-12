"""Run with Python Playwright and Chrome; tests the Vite source with a mocked host SDK.

Two isolated browser contexts play Deska's visible panel and its hidden MCP connector.
They share nothing except a Python-side dict standing in for deska.storage (values cross
as JSON), so any state the connector sees must have gone through storage."""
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
(() => {
  const listeners = {}; let sequence = 0;
  const place = window.__deskaPlace || 'panel';
  window.deska = {
    place, visible: place !== 'connector',
    on: (name, fn) => { listeners[name] = fn; return () => {} },
    ready: async () => ({ agent: { tasks: 0 } }),
    storage: {
      get: async key => { const raw = await window.__storeGet(key); return raw === null ? null : JSON.parse(raw) },
      set: async (key, value) => { await window.__storeSet(key, JSON.stringify(value)); return true },
    },
    agent: { respond: async (id, result) => { window.answers[id] = result; return true } },
  };
  window.answers = {};
  window.call = async (action, input, id) => {
    id = id || `${place}-${++sequence}`;
    const started = performance.now();
    await listeners['agent.action']({ callId: id, action, input });
    window.lastMs = performance.now() - started;
    return window.answers[id];
  };
  window.allow = tasks => listeners['agent.connected']({ tasks });
  window.setVisible = visible => listeners['visibility']({ visible, idle: false });
})();
"""

store = {}
MISSION = "ascii-agent-realm/mission"


def mission():
    return json.loads(store[MISSION])


def open_page(browser, url, place):
    context = browser.new_context()  # isolated cookies, localStorage, sessionStorage, IndexedDB
    context.expose_function("__storeGet", lambda key: store.get(key))
    context.expose_function("__storeSet", lambda key, value: store.__setitem__(key, value))
    context.add_init_script(f"window.__deskaPlace = {json.dumps(place)}")
    context.route("**/__deska/sdk.js", lambda route: route.fulfill(body=sdk, content_type="application/javascript"))
    page = context.new_page()
    page.set_default_timeout(5000)
    page.goto(url)
    return page


def launch_mission(panel, call, title):
    panel.locator(".rl-actions").get_by_text("[ modelos ]").click()
    panel.locator(".cm-mode").last.click()
    for index, checkbox in enumerate(panel.locator(".cm-check input").all()):
        checkbox.set_checked(index < 2)
    panel.keyboard.press("Escape")
    prompt = panel.locator("#rl-prompt")
    panel.evaluate("allow(1)")
    prompt.fill(title)
    prompt.press("Enter")
    panel.locator('[data-mission-state="running"]').wait_for()
    state = call()  # answered by the connector context, from storage only
    assert state["running"] and state["prompt"] == title, state
    assert len(state["roles"]) == 2
    return state, [role["role"] for role in state["roles"]]


with socket.socket() as sock:
    sock.bind(("127.0.0.1", 0))
    port = sock.getsockname()[1]
pnpm = "pnpm.cmd" if os.name == "nt" else "pnpm"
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
        url = f"http://127.0.0.1:{port}/#/realm"
        panel = open_page(browser, url, "panel")
        panel.wait_for_selector("#rl-prompt")
        connector = open_page(browser, url, "connector")
        connector.wait_for_function("typeof window.call === 'function'")
        assert connector.locator("#root").inner_html() == "", "connector must stay headless"

        panel.evaluate("""async () => {
          const { startMissionDeadline } = await import('/src/lib/mission-deadline.ts');
          let current = 'old-run', fired = 0, cleared = 0, callback;
          const cancel = startMissionDeadline('old-run', () => current, () => fired++, 10,
            cb => { callback = cb; return 7; }, handle => { if (handle === 7) cleared++; });
          current = 'new-run'; callback();
          window.staleDeadlineFired = fired;
          cancel();
          window.deadlineClearCount = cleared;
        }""")
        assert panel.evaluate("window.staleDeadlineFired") == 0
        assert panel.evaluate("window.deadlineClearCount") == 0

        def call(action="read_world_state", page=connector, call_id=None, **data):
            spec = actions[action]
            check_value(spec["input"], data)
            result = page.evaluate("args => window.call(args[0], args[1], args[2])", [action, data, call_id])
            assert page.evaluate("window.lastMs") < 2000
            if spec["kind"] == "read":
                check_value(spec["output"], result)
            else:
                assert result in ({"ok": True}, {"ok": False, "error": "conflict"}, {"ok": False, "error": "invalid"}), result
            return result

        def role_state(role):
            return next(r for r in call()["roles"] if r["role"] == role)

        def panel_shows(text, timeout=5000):
            panel.wait_for_function("t => document.querySelector('.rl-agent-body').innerText.includes(t)", arg=text, timeout=timeout)

        assert call() == {"running": False, "roles": []}
        state, (king, other) = launch_mission(panel, call, "Bridge: dos contextos")
        assert king == "hackathon-orchestrator", (king, other)
        run = state["runId"]
        assert mission()["runId"] == run and mission()["schemaVersion"] == 1

        # Contract guards.
        assert panel.evaluate("r => window.call('publish_agent_output',{role:r,text:'x',runId:null})", king) == {"ok": False, "error": "conflict"}
        assert call("assign_role_status", role=king, status="thinking", runId="wrong") == {"ok": False, "error": "conflict"}
        assert call("assign_role_status", role="software-engineer", status="thinking", runId=run) == {"ok": False, "error": "invalid"}
        assert call("trigger_agent_spell", role=king, target="software-engineer", runId=run) == {"ok": False, "error": "invalid"}
        assert call("trigger_agent_spell", role=king, target=other, runId=run) == {"ok": True}

        # M-2: a status without note keeps the previous note and every partial.
        assert call("assign_role_status", role=king, status="thinking", note="nota inicial", runId=run) == {"ok": True}
        assert call("publish_agent_output", role=king, text="parcial uno. ", runId=run) == {"ok": True}
        # Idempotency: the same callId twice applies once.
        assert call("publish_agent_output", call_id="dup-1", role=king, text="parcial dos.", runId=run) == {"ok": True}
        assert call("publish_agent_output", call_id="dup-1", role=king, text="parcial dos.", runId=run) == {"ok": True}
        assert call("assign_role_status", role=king, status="casting", runId=run) == {"ok": True}
        stored_king = next(r for r in mission()["roles"] if r["role"] == king)
        assert stored_king["note"] == "nota inicial", stored_king
        assert stored_king["partial"] == "parcial uno. parcial dos.", stored_king
        assert role_state(king)["output"] == "parcial uno. parcial dos."
        panel_shows("parcial uno. parcial dos.")  # connector writes reach the visible panel via storage

        # The other role finishes with status done and no note: its partial becomes its output.
        assert call("publish_agent_output", role=other, text="aporte del validador", runId=run) == {"ok": True}
        assert call("assign_role_status", role=other, status="done", runId=run) == {"ok": True}
        assert role_state(other) == {"role": other, "status": "done", "output": "aporte del validador"}
        assert call("publish_agent_output", role=other, text="tarde", runId=run) == {"ok": False, "error": "conflict"}
        assert call("trigger_agent_spell", role=king, target=other, runId=run) == {"ok": False, "error": "conflict"}

        # Reload and navigation keep the mission (it lives in storage, not in the page).
        panel.reload()
        panel.locator('[data-mission-state="running"]').wait_for()
        panel_shows("parcial uno. parcial dos.")
        panel.evaluate("location.hash = '#/'")
        panel.wait_for_selector("#rl-prompt", state="detached")
        panel.evaluate("location.hash = '#/realm'")
        panel.locator('[data-mission-state="running"]').wait_for()
        panel_shows("parcial uno. parcial dos.")

        # Hidden panel pauses sync; visible again catches up.
        panel.evaluate("setVisible(false)")
        time.sleep(0.3)
        assert call("assign_role_status", role=king, status="thinking", note="mientras oculto", runId=run) == {"ok": True}
        time.sleep(2.5)
        assert "mientras oculto" not in panel.locator(".rl-feed").inner_text()
        panel.evaluate("setVisible(true)")
        panel.wait_for_function("() => document.querySelector('.rl-feed').innerText.includes('mientras oculto')")

        # Concurrent finals on one role: one wins. The final text is the real published one.
        finals = connector.evaluate("""async ([role, runId]) => Promise.all([
          window.call('publish_agent_output', {role, text:'Plan real del Rey', final:true, runId}),
          window.call('publish_agent_output', {role, text:'Plan contradictorio', final:true, runId})
        ])""", [king, run])
        assert finals == [{"ok": True}, {"ok": False, "error": "conflict"}], finals
        panel.locator('[data-mission-state="completed"]').wait_for()
        decree = panel.locator(".rl-decree").inner_text()
        assert "Plan real del Rey" in decree and "Síntesis local" not in decree, decree
        assert mission()["output"] == "Plan real del Rey" and mission()["running"] is False
        assert call()["running"] is False
        assert call("publish_agent_output", role=king, text="tarde", final=True, runId=run) == {"ok": False, "error": "conflict"}

        # Error is terminal; a new run rejects the old runId.
        state, (error_role, rest) = launch_mission(panel, call, "Bridge: error y aislamiento")
        run2 = state["runId"]
        assert run2 != run
        assert call("publish_agent_output", role=error_role, text="replay", final=True, runId=run) == {"ok": False, "error": "conflict"}
        assert call("assign_role_status", role=error_role, status="error", note="fallo de prueba", runId=run2) == {"ok": True}
        assert call("publish_agent_output", role=error_role, text="no reemplaza", final=True, runId=run2) == {"ok": False, "error": "conflict"}
        assert call("assign_role_status", role=rest, status="done", note="fin", runId=run2) == {"ok": True}
        panel.locator('[data-mission-state="completed"]').wait_for()
        assert panel.locator(".rl-decree").count() == 0 or "Plan real" not in panel.locator(".rl-decree").inner_text()

        # Cancellation from the panel closes the stored mission for the connector.
        state, (cancel_role, _) = launch_mission(panel, call, "Bridge: cancelación")
        run3 = state["runId"]
        panel.locator(".rl-command button[type=button]").click()
        panel.locator('[data-mission-state="cancelled"]').wait_for()
        assert mission()["lifecycle"] == "cancelled"
        assert call("publish_agent_output", role=cancel_role, text="tarde", final=True, runId=run3) == {"ok": False, "error": "conflict"}

        # Timeout: enforced from the stored deadline even with the panel closed.
        state, (timed_role, _) = launch_mission(panel, call, "Bridge: timeout")
        run4 = state["runId"]
        panel.context.close()
        time.sleep(12.5)
        assert call() == {"running": False, "roles": []}
        assert call("publish_agent_output", role=timed_role, text="tarde", final=True, runId=run4) == {"ok": False, "error": "conflict"}
        panel = open_page(browser, url, "panel")
        panel.locator('[data-mission-state="timed_out"]').wait_for(timeout=10000)

        # No browser storage besides deska.storage, in either context.
        for page in (panel, connector):
            assert page.evaluate("localStorage.length + sessionStorage.length") == 0
            assert page.evaluate("async () => (await indexedDB.databases()).length") == 0
        browser.close()
        print("PASS: two isolated contexts share only deska.storage; reload/navigation keep the mission; M-2; idempotent callId; visibility pause; real final text; error, cancel, timeout")
finally:
    if os.name == "nt":  # pnpm.cmd leaves Vite's node child alive unless the whole tree goes
        subprocess.run(["taskkill", "/F", "/T", "/PID", str(server.pid)], capture_output=True)
    else:
        server.terminate()
    server.wait(timeout=10)
