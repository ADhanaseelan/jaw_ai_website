"""Screenshots every page at phone / tablet / laptop / monitor sizes and checks for sideways scrolling and console errors.
Usage: python3 tools/shots.py OUT_DIR   (needs: pip install playwright; playwright install chromium)"""
import functools, http.server, os, sys, threading
from playwright.sync_api import sync_playwright

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
OUT = sys.argv[1] if len(sys.argv) > 1 else "/tmp/shots"
os.makedirs(OUT, exist_ok=True)
class Quiet(http.server.SimpleHTTPRequestHandler):
    def log_message(self, *a):
        pass
handler = functools.partial(Quiet, directory=os.path.join(ROOT, "dist"))

srv = http.server.ThreadingHTTPServer(("127.0.0.1", 8777), handler)
threading.Thread(target=srv.serve_forever, daemon=True).start()

SIZES = {"phone": (375, 812), "tablet": (768, 1024), "laptop": (1280, 800), "monitor": (1920, 1080), "wide": (2560, 1440)}
PAGES = ["", "plants", "plants/p1", "plants/p1/machines/m1", "reports", "alerts", "registry", "users", "settings"]
problems = []
with sync_playwright() as p:
    b = p.chromium.launch()
    for name, (w, h) in SIZES.items():
        only = os.environ.get("ONLY")
        if only and name not in only.split(","):
            continue
        for theme in ("light", "dark"):
            ctx = b.new_context(viewport={"width": w, "height": h})
            page = ctx.new_page()
            page.on("pageerror", lambda e: problems.append(f"ERR {e}"))
            page.on("console", lambda m: m.type == "error" and "fonts" not in m.text and problems.append(f"CONSOLE {m.text}"))
            page.goto("http://127.0.0.1:8777/#/login")
            page.evaluate(f"localStorage.setItem('theme','{theme}')")
            page.reload()
            page.fill('input[autocomplete=username]', "admin"); page.fill('input[type=password]', "x"); page.click("button[type=submit]")
            page.wait_for_selector("main")
            for pg in PAGES:
                if theme == "dark" and pg not in ("", "reports") :
                    continue
                page.goto(f"http://127.0.0.1:8777/#/{pg}"); page.wait_for_timeout(350)
                over = page.evaluate("document.documentElement.scrollWidth - window.innerWidth")
                if over > 1: problems.append(f"OVERFLOW {name} {theme} /{pg}: {over}px")
                page.screenshot(path=f"{OUT}/{name}-{theme}-{pg.replace('/', '_') or 'dashboard'}.png", full_page=True)
            ctx.close()
    b.close()
print("\n".join(problems) or "NO PROBLEMS")
