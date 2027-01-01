#!/usr/bin/env python3
"""Playwright E2E + Visual QA for PaperLab Live Fase 2."""

import os
import subprocess
import time
from pathlib import Path
from playwright.sync_api import sync_playwright

ROOT = Path("/home/antigravity/paperlab-live")
OUT = ROOT / "qa-screenshots" / "phase2"
OUT.mkdir(parents=True, exist_ok=True)
PORT = 4173
URL = f"http://127.0.0.1:{PORT}/"


def check_no_overflow(page, label: str):
    res = page.evaluate(
        "() => ({sw: document.documentElement.scrollWidth, cw: document.documentElement.clientWidth})"
    )
    assert res["sw"] <= res["cw"] + 1, f"Horizontal overflow on {label}: {res}"
    print(f"  [OK] {label}: overflow=False ({res['sw']} <= {res['cw']})")


def run_qa():
    srv = subprocess.Popen(
        ["npx", "vite", "preview", "--host", "127.0.0.1", "--port", str(PORT), "--strictPort"],
        cwd=str(ROOT),
        stdout=subprocess.PIPE,
        stderr=subprocess.PIPE,
    )
    time.sleep(2.2)

    errors = []
    try:
        with sync_playwright() as p:
            browser = p.chromium.launch(args=["--no-sandbox"])

            # ========== DESKTOP 1280x800 ==========
            d_ctx = browser.new_context(viewport={"width": 1280, "height": 800})
            d = d_ctx.new_page()
            d.on("console", lambda m: errors.append(f"D console.{m.type}: {m.text}") if m.type == "error" else None)
            d.on("pageerror", lambda e: errors.append(f"D pageerror: {e}"))

            d.goto(URL, wait_until="networkidle")
            d.wait_for_timeout(700)
            check_no_overflow(d, "Desktop Home")
            d.screenshot(path=str(OUT / "desktop-home.png"))

            # Tap Pip directly!
            d.get_by_role("button", name="Ketuk Pip!").click()
            d.wait_for_timeout(250)

            # Toggle Mute & back
            mute_btn = d.get_by_role("button", name="Suara aktif")
            mute_btn.click()
            d.wait_for_timeout(120)
            d.get_by_role("button", name="Suara mati").click()

            # Open Gallery 6A -> Select 01 Lereng & Tuas
            d.get_by_role("button", name="Coba 5 Foto Kertas Asli").click()
            d.wait_for_timeout(450)
            d.screenshot(path=str(OUT / "desktop-gallery.png"))
            d.get_by_role("button", name="Lereng & Tuas").click()
            d.wait_for_timeout(3100)  # wait transform -> lab
            check_no_overflow(d, "Desktop Lab Mechanics")

            # Tap object prompt to pop Contextual Floating Slider
            d.get_by_role("button", name="Ketuk objek untuk membuka slider").click()
            d.wait_for_timeout(350)
            # Switch to SMA to show Verified by Gemini Python Sandbox + dark equation pill
            d.get_by_role("button", name="SMA", exact=True).click()
            d.wait_for_timeout(300)
            d.screenshot(path=str(OUT / "desktop-lab-mechanics.png"))

            # Switch to 05 Optics & Rainbow Prism
            d.get_by_role("button", name="#01 Lereng & Tuas").click()
            d.wait_for_timeout(300)
            d.get_by_role("button", name="Cermin & Prisma Pelangi").click()
            d.wait_for_timeout(3100)
            # Toggle Normal Ray
            d.get_by_role("button", name="Sinar Normal").click()
            d.wait_for_timeout(350)
            d.screenshot(path=str(OUT / "desktop-lab-optics.png"))

            # Open Share Card 6B & Copy Link
            d.get_by_role("button", name="Bagikan").click()
            d.wait_for_timeout(350)
            d.screenshot(path=str(OUT / "desktop-share-qr.png"))
            d.get_by_role("button", name="Tutup").click()

            # Open Behind the scene drawer
            d.get_by_role("button", name="Behind the scene").click()
            d.wait_for_timeout(350)
            d.screenshot(path=str(OUT / "desktop-behind-scene.png"))
            d_ctx.close()

            # ========== MOBILE 390x844 ==========
            m_ctx = browser.new_context(viewport={"width": 390, "height": 844}, is_mobile=True, has_touch=True)
            m = m_ctx.new_page()
            m.on("console", lambda msg: errors.append(f"M console.{msg.type}: {msg.text}") if msg.type == "error" else None)
            m.on("pageerror", lambda e: errors.append(f"M pageerror: {e}"))

            m.goto(URL, wait_until="networkidle")
            m.wait_for_timeout(650)
            check_no_overflow(m, "Mobile 390 Home")
            m.screenshot(path=str(OUT / "mobile-home.png"))

            # Check key Home button touch targets >= 44px
            scan_box = m.get_by_role("button", name="Scan Paper").bounding_box()
            assert scan_box and scan_box["height"] >= 44, f"Scan Paper tap target too small: {scan_box}"
            print(f"  [OK] Mobile Scan Paper height={scan_box['height']:.0f}px")

            # Test Camera -> Cat Test -> Transform -> Error Screen
            m.get_by_role("button", name="Scan Paper").click()
            m.wait_for_timeout(500)
            check_no_overflow(m, "Mobile Camera")
            m.screenshot(path=str(OUT / "mobile-camera.png"))

            m.get_by_role("button", name="Uji Foto Kucing").click()
            m.wait_for_timeout(250)
            m.get_by_role("button", name="Hidupkan Kertas Ini").click()
            m.wait_for_timeout(950)
            check_no_overflow(m, "Mobile Transform")
            m.screenshot(path=str(OUT / "mobile-transform.png"))
            m.wait_for_timeout(2300)
            check_no_overflow(m, "Mobile Error")
            m.screenshot(path=str(OUT / "mobile-error-pip.png"))

            # From Error screen open Gallery 6A (Bottom Sheet!)
            m.get_by_role("button", name="Coba 5 Foto Kertas Asli").click()
            m.wait_for_timeout(450)
            check_no_overflow(m, "Mobile Gallery 6A")
            m.screenshot(path=str(OUT / "mobile-gallery-oriel.png"))

            # Open 04 Telur & Air Garam!
            m.get_by_role("button", name="Telur & Air Garam").click()
            m.wait_for_timeout(3100)
            check_no_overflow(m, "Mobile Egg-Salt Lab")

            # Press + Tambah Garam 3x so density rises to 1.12 g/cm^3 -> Egg Floats!
            add_salt = m.get_by_role("button", name="+ Tambah Garam")
            for _ in range(3):
                add_salt.click()
                m.wait_for_timeout(180)
            m.wait_for_timeout(1300)  # let Archimedes buoyancy lift egg!
            body_txt = m.inner_text("body")
            assert "1.12" in body_txt and "Mengapung" in body_txt, f"Expected Egg floating at 1.12, got: {body_txt}"
            print("  [OK] Mobile Telur & Air Garam floated smoothly at ρ=1.12 g/cm³!")
            m.get_by_role("button", name="Hint").click()
            m.wait_for_timeout(300)
            m.screenshot(path=str(OUT / "mobile-lab-egg-floating.png"))

            # Mobile Share QR via overflow menu
            m.get_by_role("button", name="More options").click()
            m.wait_for_timeout(220)
            m.get_by_role("button", name="Bagikan").click()
            m.wait_for_timeout(350)
            check_no_overflow(m, "Mobile Share QR")
            m.screenshot(path=str(OUT / "mobile-share-qr.png"))
            m_ctx.close()

            # ========== COMPACT ANDROID 360x800 ==========
            c_ctx = browser.new_context(viewport={"width": 360, "height": 800}, is_mobile=True, has_touch=True)
            c = c_ctx.new_page()
            c.on("console", lambda msg: errors.append(f"C console.{msg.type}: {msg.text}") if msg.type == "error" else None)
            c.goto(URL, wait_until="networkidle")
            c.wait_for_timeout(500)
            check_no_overflow(c, "Compact 360 Home")
            c_ctx.close()

            browser.close()
    finally:
        srv.terminate()
        srv.wait(timeout=5)

    assert not errors, f"Console/page errors detected:\n" + "\n".join(errors)
    print("ALL PLAYWRIGHT E2E CHECKS PASSED WITH 0 ERRORS!")


if __name__ == "__main__":
    run_qa()
