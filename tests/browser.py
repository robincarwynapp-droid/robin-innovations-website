"""Run against the static production build with Python Playwright and Chromium."""
import os
from playwright.sync_api import sync_playwright, expect

url = os.getenv("SHOWCASE_URL", "http://localhost:4173")
with sync_playwright() as api:
    browser = api.chromium.launch(executable_path=os.getenv("CHROMIUM"))
    for width, height in [(390, 844), (768, 1024), (1440, 900)]:
        page = browser.new_page(viewport={"width": width, "height": height}, has_touch=width < 1000)
        page.set_default_timeout(4000)
        errors = []
        page.on("pageerror", lambda error: errors.append(str(error)))
        page.on("request", lambda r: errors.append(r.url) if
                r.method != "GET" or not r.url.startswith(url + "/") or
                r.resource_type in ("xhr", "fetch", "eventsource") else None)
        page.on("websocket", lambda ws: errors.append(ws.url))
        page.on("popup", lambda p: errors.append(p.url))
        page.on("download", lambda d: errors.append(d.url))
        page.goto(url + "/")
        page.click("#learn")
        page.wait_for_url("**/experience-robin.html")
        if width < 650:
            page.click(".menu")
        expect(page.locator('.links a[href="index.html#products"]')).to_be_visible()
        page.click('.links a[href="index.html#products"]')
        page.wait_for_url("**/index.html#products")
        page.click("#learn")
        frame = page.frame_locator("#appHost iframe")
        dialog = page.locator("#demoDialog")

        def check():
            assert not errors, errors
            assert frame.locator('input,textarea,select:enabled,[contenteditable],a,form').count() == 0
            for node in [dialog, frame.locator('html')]:
                sizes = node.evaluate("e=>[e.scrollWidth,e.clientWidth]")
                assert sizes[0] <= sizes[1]+1, (width, sizes, frame.locator("body").inner_text()[:90])

        def click(label):
            frame.get_by_text(label, exact=True).first.click()
            check()

        def start():
            if width < 1000:
                page.tap("#openDemoDevice img")
            else:
                page.click("#openDemoDevice img")
            expect(page.locator("#tourCount")).to_have_text("1 of 4")
            expect(frame.locator("[data-dashboard-widget]")).to_have_count(9)

        def close():
            page.click("#demoDialog .close")
            expect(page.locator("iframe")).to_have_count(0)

        start()
        for count in [2, 3, 4]:
            page.click("#tourNext")
            expect(page.locator("#tourCount")).to_have_text(f"{count} of 4")
        page.click("#tourNext")
        click("Clients")
        before = frame.locator("body").inner_text()
        frame.get_by_text("Dana Whitfield", exact=True).first.click()
        page.keyboard.type("Unauthorized edit")
        page.keyboard.press("Delete")
        assert frame.locator("body").inner_text() == before
        click("Save sample client")
        click("Start estimate for Dana")
        click("Add materials and labor")
        expect(frame.locator("body")).to_contain_text("Interior paint")
        click("Show approved job")
        click("Complete job and generate invoice")
        for value in ["Dana Whitfield", "44 Maple Ave", "Balance due $834.29", "Invoice #1000"]:
            expect(frame.locator("body")).to_contain_text(value)
        assert "margin" not in frame.locator("body").inner_text().lower()
        close()
        start()
        page.click("#tourClose")
        expect(frame.locator("table")).to_have_count(0)
        for widget, action, result in [
            ("New Estimates", "Add materials and labor", "Detailed estimate"),
            ("Quick Quote", "Preview quick quote", "$225.00"),
            ("RobIndex", "View Ana Torres’s assignments", "Kitchen repaint"),
            ("Calendar", "Open kitchen job ticket", "Job ticket"),
            ("Updates", "View deck repair", "Luis Ortega"),
            ("Assignments", "Review accepted assignments", "Accepted"),
            ("Settings", "Preview invoice header", "Invoice #1000"),
            ("Messages", "Show sample reply", "miter saw"),
        ]:
            click(widget)
            if widget == "Calendar":
                frame.get_by_label("Next month").click()
                frame.get_by_label("Previous month").click()
                assert frame.locator("select:enabled").count() == 0
            if widget == "RobIndex":
                click("T")
            click(action)
            expect(frame.locator("body")).to_contain_text(result)
            click("← Dashboard")
        click("View Job Ticket")
        page.keyboard.press("Escape")
        expect(page.locator("iframe")).to_have_count(0)
        start()
        page.click("#tourClose")
        for shortcut in ["clients","estimate","invoice","schedule","overview"]:
            page.click(f'[data-view="{shortcut}"]')
            expect(frame.locator("body")).to_contain_text({
                "clients":"Save sample client","estimate":"Add materials","invoice":"Balance due",
                "schedule":"Open kitchen job ticket","overview":"Coming Up"}[shortcut])
        check()
        close()
        assert page.evaluate("localStorage.length + sessionStorage.length") == 0
        print(width, "passed", flush=True)
        page.close()
    browser.close()
