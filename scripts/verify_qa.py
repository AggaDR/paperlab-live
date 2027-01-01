import os
import subprocess
import sys
import time
import urllib.request
from playwright.sync_api import sync_playwright

PORT = 4173
BASE_URL = f"http://127.0.0.1:{PORT}"
SHOT_DIR = "/home/antigravity/paperlab-live/qa-screenshots"
os.makedirs(SHOT_DIR, exist_ok=True)


def wait_for_server(url: str, timeout: float = 15.0) -> None:
    deadline = time.time() + timeout
    while time.time() < deadline:
        try:
            with urllib.request.urlopen(url, timeout=1.5) as resp:
                if resp.status == 200:
                    return
        except Exception:
            time.sleep(0.25)
    raise RuntimeError(f"Preview server did not respond at {url} within {timeout}s")


def main() -> int:
    proc = subprocess.Popen(
        ["npx", "vite", "preview", "--port", str(PORT), "--host", "127.0.0.1", "--strictPort"],
        cwd="/home/antigravity/paperlab-live",
        stdout=subprocess.PIPE,
        stderr=subprocess.PIPE,
        text=True,
    )

    console_errors: list[str] = []
    page_errors: list[str] = []

    try:
        wait_for_server(BASE_URL)
        print(f"[OK] Preview server listening at {BASE_URL}")

        with sync_playwright() as p:
            browser = p.chromium.launch(headless=True, args=["--no-sandbox"])

            # --- 1. DESKTOP 1280x800 ---
            ctx = browser.new_context(viewport={"width": 1280, "height": 800})
            page = ctx.new_page()
            page.on(
                "console",
                lambda msg: console_errors.append(f"[desktop] {msg.text}")
                if msg.type == "error"
                else None,
            )
            page.on("pageerror", lambda err: page_errors.append(f"[desktop] {err}"))

            page.goto(BASE_URL, wait_until="networkidle")
            page.wait_for_timeout(450)

            overflow = page.evaluate(
                "document.documentElement.scrollWidth > window.innerWidth"
            )
            assert not overflow, "Desktop 1280x800 has horizontal overflow!"
            print("[OK] Desktop 1280x800: 0 horizontal overflow")

            # Circuit FAIL
            page.get_by_test_id("run-sketch-btn").click()
            page.wait_for_timeout(550)
            page.evaluate("window.scrollTo(0, 0)")
            page.wait_for_timeout(120)
            telem = page.get_by_test_id("telemetry-bar").inner_text()
            mood = page.get_by_test_id("pip-mascot").get_attribute("data-pip-mood")
            assert "9.0V" in telem and "SHORT CIRCUIT" in telem and "0.0W" in telem, (
                f"Circuit fail telemetry mismatch: {telem}"
            )
            assert mood == "shocked", f"Expected Pip shocked, got {mood}"
            page.screenshot(path=f"{SHOT_DIR}/desktop-01-circuit-failed.png", full_page=False)
            print(f"[OK] Desktop Circuit FAIL verified ({telem.replace(chr(10), ' | ')}, pip={mood})")

            # Circuit REPAIR & FIXED
            page.get_by_test_id("circuit-repair-btn").click()
            page.wait_for_timeout(200)
            page.get_by_test_id("run-sketch-btn").click()
            page.wait_for_timeout(550)
            page.evaluate("window.scrollTo(0, 0)")
            page.wait_for_timeout(120)
            telem = page.get_by_test_id("telemetry-bar").inner_text()
            mood = page.get_by_test_id("pip-mascot").get_attribute("data-pip-mood")
            assert "9.0V" in telem and "CIRCUIT OK" in telem and "4.5W" in telem, (
                f"Circuit fixed telemetry mismatch: {telem}"
            )
            assert mood == "celebrating", f"Expected Pip celebrating, got {mood}"
            page.screenshot(path=f"{SHOT_DIR}/desktop-01-circuit-fixed.png", full_page=False)
            print(f"[OK] Desktop Circuit FIXED verified ({telem.replace(chr(10), ' | ')}, pip={mood})")

            # Pulley FAIL
            page.get_by_test_id("tab-pulley").click()
            page.wait_for_timeout(300)
            page.get_by_test_id("run-sketch-btn").click()
            page.wait_for_timeout(1300)
            page.evaluate("window.scrollTo(0, 0)")
            page.wait_for_timeout(120)
            telem = page.get_by_test_id("telemetry-bar").inner_text()
            mood = page.get_by_test_id("pip-mascot").get_attribute("data-pip-mood")
            assert "29.4N" in telem and "UNBALANCED" in telem, (
                f"Pulley fail telemetry mismatch: {telem}"
            )
            assert mood == "shocked", f"Expected Pip shocked, got {mood}"
            page.screenshot(path=f"{SHOT_DIR}/desktop-02-pulley-failed.png", full_page=False)
            print(f"[OK] Desktop Pulley FAIL verified ({telem.replace(chr(10), ' | ')}, pip={mood})")

            # Pulley REPAIR (2.0 -> 5.0 kg) & FIXED
            for _ in range(3):
                page.get_by_test_id("pulley-right-plus").click()
            right_val = page.get_by_test_id("pulley-right-value").inner_text()
            assert "5.0 kg" in right_val, f"Expected 5.0 kg right mass, got {right_val}"
            page.get_by_test_id("run-sketch-btn").click()
            page.wait_for_timeout(650)
            page.evaluate("window.scrollTo(0, 0)")
            page.wait_for_timeout(120)
            telem = page.get_by_test_id("telemetry-bar").inner_text()
            mood = page.get_by_test_id("pip-mascot").get_attribute("data-pip-mood")
            assert "0.0N" in telem and "BALANCED!" in telem, (
                f"Pulley fixed telemetry mismatch: {telem}"
            )
            assert mood == "celebrating", f"Expected Pip celebrating, got {mood}"
            page.screenshot(path=f"{SHOT_DIR}/desktop-02-pulley-fixed.png", full_page=False)
            print(f"[OK] Desktop Pulley FIXED verified ({telem.replace(chr(10), ' | ')}, pip={mood})")

            # Projectile FAIL
            page.get_by_test_id("tab-projectile").click()
            page.wait_for_timeout(300)
            page.get_by_test_id("run-sketch-btn").click()
            page.wait_for_selector('[data-sim-status="failed"]', timeout=5000)
            page.wait_for_timeout(350)
            page.evaluate("window.scrollTo(0, 0)")
            page.wait_for_timeout(120)
            telem = page.get_by_test_id("telemetry-bar").inner_text()
            mood = page.get_by_test_id("pip-mascot").get_attribute("data-pip-mood")
            assert "15.3m" in telem and "MISSED TARGET" in telem, (
                f"Projectile fail telemetry mismatch: {telem}"
            )
            assert mood == "shocked", f"Expected Pip shocked, got {mood}"
            page.screenshot(path=f"{SHOT_DIR}/desktop-03-projectile-failed.png", full_page=False)
            print(f"[OK] Desktop Projectile FAIL verified ({telem.replace(chr(10), ' | ')}, pip={mood})")

            # Projectile REPAIR (angle=45, speed=15.5) & FIXED
            page.get_by_test_id("projectile-angle-slider").fill("45")
            page.get_by_test_id("projectile-speed-slider").fill("15.5")
            page.wait_for_timeout(150)
            page.get_by_test_id("run-sketch-btn").click()
            page.wait_for_selector('[data-sim-status="fixed"]', timeout=5000)
            page.wait_for_timeout(400)
            page.evaluate("window.scrollTo(0, 0)")
            page.wait_for_timeout(120)
            telem = page.get_by_test_id("telemetry-bar").inner_text()
            mood = page.get_by_test_id("pip-mascot").get_attribute("data-pip-mood")
            assert "BULLSEYE!" in telem and "TARGET HIT!" in telem, (
                f"Projectile fixed telemetry mismatch: {telem}"
            )
            assert mood == "celebrating", f"Expected Pip celebrating, got {mood}"
            page.screenshot(path=f"{SHOT_DIR}/desktop-03-projectile-fixed.png", full_page=False)
            print(f"[OK] Desktop Projectile FIXED verified ({telem.replace(chr(10), ' | ')}, pip={mood})")

            # Scan Sketch modal
            page.get_by_test_id("scan-sketch-btn").click()
            page.wait_for_selector('[data-testid="scan-sketch-modal"]', timeout=3000)
            page.wait_for_timeout(200)
            page.screenshot(path=f"{SHOT_DIR}/desktop-04-scan-modal.png", full_page=False)
            page.get_by_test_id("close-scan-modal-btn").click()
            print("[OK] Desktop Scan Sketch modal verified")
            ctx.close()

            # --- 2. MOBILE 390x844 ---
            m_ctx = browser.new_context(viewport={"width": 390, "height": 844})
            m_page = m_ctx.new_page()
            m_page.on(
                "console",
                lambda msg: console_errors.append(f"[mobile-390] {msg.text}")
                if msg.type == "error"
                else None,
            )
            m_page.on("pageerror", lambda err: page_errors.append(f"[mobile-390] {err}"))

            m_page.goto(BASE_URL, wait_until="networkidle")
            m_page.wait_for_timeout(400)

            m_overflow = m_page.evaluate(
                "document.documentElement.scrollWidth > window.innerWidth"
            )
            assert not m_overflow, "Mobile 390x844 has horizontal overflow!"
            print("[OK] Mobile 390x844: 0 horizontal overflow")

            # Verify segmented toggle + Pin 01 badge
            assert m_page.get_by_test_id("mobile-tab-sketch").is_visible()
            assert m_page.get_by_test_id("mobile-tab-sim").is_visible()
            assert m_page.get_by_test_id("mobile-pin-jump").is_visible()

            # Run circuit fail on mobile
            m_page.get_by_test_id("run-sketch-btn").click()
            m_page.wait_for_timeout(550)
            m_page.evaluate("window.scrollTo(0, 0)")
            m_page.wait_for_timeout(120)
            m_page.screenshot(path=f"{SHOT_DIR}/mobile-01-circuit-failed.png", full_page=False)
            print("[OK] Mobile Circuit FAIL screenshot captured")

            # Jump to Pin 01 on Paper Sketch tab
            m_page.get_by_test_id("mobile-pin-jump").click()
            m_page.wait_for_timeout(300)
            m_page.evaluate("window.scrollTo(0, 0)")
            m_page.wait_for_timeout(120)
            assert m_page.get_by_test_id("pin-callout").is_visible(), "Pin 01 callout not visible!"
            m_page.screenshot(path=f"{SHOT_DIR}/mobile-02-sketch-pin.png", full_page=False)
            print("[OK] Mobile Paper Sketch + Pin 01 callout verified")

            # Back to sim, repair, and verify success
            m_page.get_by_test_id("mobile-tab-sim").click()
            m_page.wait_for_timeout(200)
            m_page.get_by_test_id("circuit-repair-btn").click()
            m_page.wait_for_timeout(150)
            m_page.get_by_test_id("run-sketch-btn").click()
            m_page.wait_for_timeout(550)
            m_page.evaluate("window.scrollTo(0, 0)")
            m_page.wait_for_timeout(120)
            m_telem = m_page.get_by_test_id("telemetry-bar").inner_text()
            m_mood = m_page.get_by_test_id("pip-mascot").get_attribute("data-pip-mood")
            assert "CIRCUIT OK" in m_telem and "4.5W" in m_telem, f"Mobile circuit fixed mismatch: {m_telem}"
            assert m_mood == "celebrating", f"Mobile expected Pip celebrating, got {m_mood}"
            m_page.screenshot(path=f"{SHOT_DIR}/mobile-03-circuit-fixed.png", full_page=False)
            print(f"[OK] Mobile Circuit FIXED verified ({m_telem.replace(chr(10), ' | ')}, pip={m_mood})")
            m_ctx.close()

            # --- 3. SMALL MOBILE 360x800 OVERFLOW CHECK ---
            s_ctx = browser.new_context(viewport={"width": 360, "height": 800})
            s_page = s_ctx.new_page()
            s_page.on(
                "console",
                lambda msg: console_errors.append(f"[mobile-360] {msg.text}")
                if msg.type == "error"
                else None,
            )
            s_page.on("pageerror", lambda err: page_errors.append(f"[mobile-360] {err}"))
            s_page.goto(BASE_URL, wait_until="networkidle")
            s_page.wait_for_timeout(300)
            s_overflow = s_page.evaluate(
                "document.documentElement.scrollWidth > window.innerWidth"
            )
            assert not s_overflow, "Mobile 360x800 has horizontal overflow!"
            print("[OK] Mobile 360x800: 0 horizontal overflow")
            s_ctx.close()

            browser.close()

        assert len(console_errors) == 0, f"Console errors detected: {console_errors}"
        assert len(page_errors) == 0, f"Page errors detected: {page_errors}"
        print("[PASS] 0 console errors, 0 page errors, all QA checks passed!")
        return 0
    finally:
        proc.terminate()
        try:
            proc.wait(timeout=5)
        except subprocess.TimeoutExpired:
            proc.kill()


if __name__ == "__main__":
    sys.exit(main())
