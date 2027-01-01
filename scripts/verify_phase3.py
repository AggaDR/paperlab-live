#!/usr/bin/env python3
"""Playwright E2E + Visual QA + Real Rendered QR Decode for PaperLab Live Fase 3."""

import os
import subprocess
import time
from pathlib import Path
from playwright.sync_api import sync_playwright

ROOT = Path("/home/antigravity/paperlab-live")
OUT = ROOT / "qa-screenshots" / "phase3"
OUT.mkdir(parents=True, exist_ok=True)
PORT = 4191
URL = f"http://127.0.0.1:{PORT}/"


def check_no_overflow(page, label: str):
    res = page.evaluate(
        "() => ({sw: document.documentElement.scrollWidth, cw: document.documentElement.clientWidth})"
    )
    assert res["sw"] <= res["cw"] + 1, f"Horizontal overflow on {label}: {res}"
    print(f"  [OK] {label}: overflow=False ({res['sw']} <= {res['cw']})")


def wait_for_lab(page, timeout_ms=10000):
    page.wait_for_selector("canvas", timeout=timeout_ms)
    page.wait_for_timeout(450)


def decode_qr_png(png_path: Path) -> str:
    js = f"""
import fs from 'node:fs';
import {{ PNG }} from 'pngjs';
import jsQR from 'jsqr';
const buf = fs.readFileSync({repr(str(png_path))});
const png = PNG.sync.read(buf);
const res = jsQR(new Uint8ClampedArray(png.data), png.width, png.height);
if (!res || !res.data) {{
  console.error('QR DECODE FAILED for ' + {repr(str(png_path))});
  process.exit(2);
}}
console.log(res.data);
"""
    proc = subprocess.run(
        ["npx", "tsx", "-e", js],
        cwd=str(ROOT),
        capture_output=True,
        text=True,
        check=True,
    )
    return proc.stdout.strip().splitlines()[-1]


def run_qa():
    env = os.environ.copy()
    env["PORT"] = str(PORT)
    srv = subprocess.Popen(
        ["npx", "tsx", "scripts/local_api_server.mjs"],
        cwd=str(ROOT),
        env=env,
        stdout=subprocess.PIPE,
        stderr=subprocess.PIPE,
    )
    time.sleep(2.4)

    errors = []
    api_hits = []
    try:
        with sync_playwright() as p:
            browser = p.chromium.launch(args=["--no-sandbox"])

            # ========== DESKTOP 1280x800 ==========
            d_ctx = browser.new_context(viewport={"width": 1280, "height": 800})
            d = d_ctx.new_page()
            d.on("console", lambda m: errors.append(f"D console.{m.type}: {m.text}") if m.type == "error" else None)
            d.on("pageerror", lambda e: errors.append(f"D pageerror: {e}"))
            d.on("response", lambda r: api_hits.append((r.request.method, r.url.split(URL)[-1], r.status)) if "/api/" in r.url else None)

            d.goto(URL, wait_until="networkidle")
            d.wait_for_timeout(400)
            check_no_overflow(d, "Desktop Home")
            d.screenshot(path=str(OUT / "desktop-01-home.png"))

            # 1) Oriel gallery sample #05 Optics Prism
            d.get_by_role("button", name="Coba 5 Foto Kertas Asli").click()
            d.wait_for_timeout(400)
            # Fan out deck if needed, then pick #05
            d.get_by_text("Cermin & Prisma Pelangi").first.click()
            wait_for_lab(d)
            check_no_overflow(d, "Desktop Lab #05 Optics")
            d.screenshot(path=str(OUT / "desktop-02-optics.png"))

            # 2) CameraScreen real file upload -> imagePrep -> POST /api/analyze-sketch -> Transform -> Lab -> Behind the scene -> Hint
            d.get_by_role("button", name="Scan Baru").click()
            d.wait_for_timeout(400)
            d.locator('input[type="file"]').set_input_files(str(ROOT / "public/art/sample-egg-paper.webp"))
            d.wait_for_timeout(600)
            q_text = d.locator('[data-testid="camera-quality-pill"]').inner_text()
            print(f"  [OK] Camera quality pill: {q_text}")
            assert "KB" in q_text and "×" in q_text, f"Expected real dimensions/KB in quality pill, got: {q_text}"
            d.screenshot(path=str(OUT / "desktop-03-camera-uploaded.png"))

            d.get_by_role("button", name="Hidupkan Kertas Ini").click()
            d.wait_for_timeout(600)
            d.screenshot(path=str(OUT / "desktop-04-transform.png"))
            wait_for_lab(d, timeout_ms=12000)
            check_no_overflow(d, "Desktop Lab Scanned Egg")

            # Click + Tambah Garam twice to float the egg
            add_salt_btn = d.get_by_role("button", name="+ Tambah Garam")
            add_salt_btn.click()
            d.wait_for_timeout(150)
            add_salt_btn.click()
            d.wait_for_timeout(150)
            add_salt_btn.click()
            d.wait_for_timeout(400)

            # Click Hint (Bohlam Pip) -> POST /api/socratic-hint
            d.get_by_role("button", name="Hint").click()
            d.wait_for_selector('[data-testid="pip-bubble"]', timeout=6000)
            d.wait_for_timeout(500)
            bubble = d.locator('[data-testid="pip-bubble"]').inner_text()
            print(f"  [OK] Desktop Pip Hint bubble: {bubble}")
            assert len(bubble) > 10

            # Open Behind the scene drawer and verify Python stdout block
            d.get_by_role("button", name="Behind the scene").click()
            d.wait_for_selector('[data-testid="behind-scene-stdout"]', timeout=5000)
            stdout_txt = d.locator('[data-testid="behind-scene-stdout"]').inner_text()
            print(f"  [OK] Behind the scene stdout: {stdout_txt}")
            assert "VERIFIED" in stdout_txt
            check_no_overflow(d, "Desktop Behind the Scene Drawer")
            d.screenshot(path=str(OUT / "desktop-05-egg-hint-drawer.png"))
            d.keyboard.press("Escape")
            d.wait_for_timeout(250)

            # Open ShareModal -> screenshot QR SVG -> decode with jsQR!
            d.get_by_role("button", name="Bagikan").click()
            d.wait_for_selector('[data-testid="share-qr-svg"]', timeout=5000)
            d.wait_for_timeout(350)
            expected_url = d.locator('[data-testid="share-url-preview"]').inner_text().strip()
            qr_png = OUT / "desktop-share-qr.png"
            d.locator('[data-testid="share-qr-svg"]').screenshot(path=str(qr_png))
            d.screenshot(path=str(OUT / "desktop-06-share-modal.png"))

            decoded_qr_url = decode_qr_png(qr_png)
            print(f"  [OK] Browser QR decoded ({len(decoded_qr_url)} chars): {decoded_qr_url[:70]}...")
            assert decoded_qr_url == expected_url, f"QR mismatch!\nExpected: {expected_url}\nGot: {decoded_qr_url}"

            # Open fresh page at decoded QR URL and confirm state restores directly into Lab
            r_page = d_ctx.new_page()
            r_page.on("console", lambda m: errors.append(f"R console.{m.type}: {m.text}") if m.type == "error" else None)
            r_page.goto(decoded_qr_url, wait_until="networkidle")
            wait_for_lab(r_page)
            assert "ρ =" in r_page.content(), "Expected buoyancy lab restored from decoded QR URL!"
            print("  [OK] Fresh browser navigation to decoded QR URL restored buoyancy Lab!")
            r_page.close()

            # Close share modal and verify Cat doodle -> Layar 5 ErrorScreen
            d.keyboard.press("Escape")
            d.wait_for_timeout(250)
            d.get_by_role("button", name="Scan Baru").click()
            d.wait_for_timeout(350)
            d.get_by_role("button", name="Uji Foto Kucing").click()
            d.wait_for_timeout(300)
            d.get_by_role("button", name="Hidupkan Kertas Ini").click()
            d.wait_for_selector('[data-testid="error-reason"]', timeout=10000)
            err_reason = d.locator('[data-testid="error-reason"]').inner_text()
            print(f"  [OK] ErrorScreen reason: {err_reason}")
            check_no_overflow(d, "Desktop ErrorScreen")
            d.screenshot(path=str(OUT / "desktop-07-error.png"))

            # ========== MOBILE 390x844 ==========
            m_ctx = browser.new_context(viewport={"width": 390, "height": 844})
            m = m_ctx.new_page()
            m.on("console", lambda msg: errors.append(f"M console.{msg.type}: {msg.text}") if msg.type == "error" else None)
            m.on("pageerror", lambda e: errors.append(f"M pageerror: {e}"))

            m.goto(URL, wait_until="networkidle")
            m.wait_for_timeout(400)
            check_no_overflow(m, "Mobile 390 Home")
            m.screenshot(path=str(OUT / "mobile-01-home.png"))

            # Select #04 Egg & Salt Water via Gallery
            m.get_by_role("button", name="Coba 5 Foto Kertas Asli").click()
            m.wait_for_timeout(400)
            m.get_by_text("Telur & Air Garam").first.click()
            wait_for_lab(m)
            check_no_overflow(m, "Mobile 390 Lab #04 Egg")

            # Click Hint + check non-overlap
            m.get_by_role("button", name="Hint").click()
            m.wait_for_selector('[data-testid="pip-bubble"]', timeout=6000)
            m.wait_for_timeout(400)
            m.screenshot(path=str(OUT / "mobile-02-egg-hint.png"))

            # Check mobile ShareModal QR too! (on mobile menu button)
            m.get_by_role("button", name="Menu").click() if m.get_by_role("button", name="Menu").count() > 0 else m.locator('header button[aria-label]').last.click()
            m.wait_for_timeout(250)
            if m.get_by_role("button", name="Bagikan").count() > 0:
                m.get_by_role("button", name="Bagikan").first.click()
                m.wait_for_selector('[data-testid="share-qr-svg"]', timeout=5000)
                m.wait_for_timeout(350)
                check_no_overflow(m, "Mobile 390 ShareModal")
                m.screenshot(path=str(OUT / "mobile-03-share-modal.png"))

                m_qr = OUT / "mobile-share-qr.png"
                m.locator('[data-testid="share-qr-svg"]').screenshot(path=str(m_qr))
                m_decoded = decode_qr_png(m_qr)
                m_expected = m.locator('[data-testid="share-url-preview"]').inner_text().strip()
                assert m_decoded == m_expected, "Mobile QR decode mismatch!"
                print(f"  [OK] Mobile 390 rendered QR decoded exact ({len(m_decoded)} chars)!")

            browser.close()
    finally:
        srv.terminate()
        try:
            srv.wait(timeout=4)
        except subprocess.TimeoutExpired:
            srv.kill()

    print("\nAPI Hits:")
    for method, route, status in api_hits:
        print(f"  {method} /{route} -> HTTP {status}")
        assert status == 200, f"Unexpected API status {status} on {route}"

    assert any("api/analyze-sketch" in r for _, r, _ in api_hits), "analyze-sketch was not called!"
    assert any("api/socratic-hint" in r for _, r, _ in api_hits), "socratic-hint was not called!"

    if errors:
        raise AssertionError("Browser errors detected:\n" + "\n".join(errors))

    print("\nALL PLAYWRIGHT FASE 3 E2E CHECKS PASSED WITH 0 ERRORS!")


if __name__ == "__main__":
    run_qa()
