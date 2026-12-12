"""Run after npm run build with Python Playwright and Chrome. Only the host SDK is simulated."""
import json
from pathlib import Path
from urllib.parse import urlparse
from playwright.sync_api import sync_playwright

dist = Path(__file__).resolve().parents[1] / "dist"
manifest = json.loads((dist / "panel.json").read_text(encoding="utf8"))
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
assert len(json.dumps(manifest["agent"]).encode()) < 8192

sdk = """
const listeners = {}
window.deska = {
  place: 'panel', on: (name, fn) => listeners[name] = fn,
  ready: async () => ({agent:{tasks:0}}),
  storage:{get:async()=>null, set:async()=>{}},
  agent:{respond:async (id,result)=>{window.answer=result}}
}
window.call = async ([action,input]) => {
  window.answer = undefined
  await listeners['agent.action']({callId:'test',action,input})
  return window.answer
}
window.allow = tasks => listeners['agent.connected']({tasks})
"""


def serve(route):
    path = urlparse(route.request.url)
    if path.hostname != "realm.test":
        return route.abort()
    if path.path == "/__deska/sdk.js":
        return route.fulfill(body=sdk, content_type="application/javascript")
    file = (dist / (path.path.lstrip("/") or "index.html")).resolve()
    if file.is_relative_to(dist) and file.is_file():
        return route.fulfill(path=file)
    route.abort()


with sync_playwright() as playwright:
    browser = playwright.chromium.launch(channel="chrome")
    page = browser.new_page()
    page.set_default_timeout(5000)
    page.route("**/*", serve)
    page.goto("http://realm.test/#/realm")
    page.wait_for_selector("#rl-prompt")

    def call(action="read_world_state", **data):
        spec = actions[action]
        check_value(spec["input"], data)
        result = page.evaluate("args => window.call(args)", [action, data])
        if spec["kind"] == "read":
            check_value(spec["output"], result)
        else:
            assert result == {"ok": True} or result == {"ok": False, "error": "conflict"}
        return result

    assert call() == {"running": False, "roles": []}
    page.locator(".rl-actions").get_by_text("[ modelos ]").click()
    page.locator(".cm-mode").last.click()
    for label in page.locator(".cm-check").all()[2:]:
        label.click()
    page.keyboard.press("Escape")
    prompt = page.locator("#rl-prompt")
    assert prompt.is_disabled()
    page.evaluate("allow(1)")
    prompt.fill("Prueba de contrato MCP")
    prompt.press("Enter")
    state = call()
    assert state["running"] and state["prompt"] == "Prueba de contrato MCP", state
    assert len(state["roles"]) == 2
    first, second = [r["role"] for r in state["roles"]]
    run = state["runId"]
    assert call("assign_role_status", role=first, status="thinking", runId="old")["error"] == "conflict"
    assert call("assign_role_status", role=first, status="thinking", runId=run)["ok"]
    assert call()["roles"][0]["status"] == "thinking"
    assert call("trigger_agent_spell", role=first, target=second, runId=run)["ok"]
    assert call("publish_agent_output", role=first, text="aporte real de prueba", final=True, runId=run)["ok"]
    assert call()["roles"][0]["output"] == "aporte real de prueba"
    assert call("publish_agent_output", role=second, text="segunda respuesta", final=True, runId=run)["ok"]
    page.wait_for_selector(".rl-command button[type=submit]")
    assert not call()["running"]
    assert not call("publish_agent_output", role=second, text="late", final=True, runId=run)["ok"]
    browser.close()
    print("PASS: manifest subset, MCP permission, four actions, two roles, stale and closed missions (mock SDK)")
