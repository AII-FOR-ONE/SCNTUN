"""Run against npm start. All edits use browser-local demo storage."""
import os
from playwright.sync_api import sync_playwright
base=os.environ.get("NTUN_TEST_ORIGIN","http://localhost:3000")
with sync_playwright() as p:
    b=p.chromium.launch(executable_path="/usr/bin/chromium",args=["--no-sandbox"])
    page=b.new_page(viewport={"width":1280,"height":820})
    errors=[]
    page.on("pageerror",lambda e:errors.append(str(e)))
    page.goto(base,wait_until="domcontentloaded")
    page.locator(".service").first.wait_for()
    page.screenshot(path="/tmp/ntun-home.png")
    for w,h in [(320,568),(390,844),(768,1024),(1024,768),(1366,768)]:
        page.set_viewport_size({"width":w,"height":h})
        for route in ["home","study","portfolio","board","air","campus","people","contact","admin"]:
            page.evaluate("(r)=>location.hash=r",route)
            page.wait_for_timeout(30)
            assert page.evaluate("document.documentElement.scrollWidth<=innerWidth"),(w,route)
    page.get_by_text("ทดลองแก้ในเครื่องนี้").click()
    page.get_by_text("＋ เพิ่มรายการ").click()
    page.locator("#kind").select_option("quiz")
    page.locator("[name=title]").fill("ควิซทดสอบ")
    page.locator("[name=body]").fill("1 + 1?\n1\n*2")
    page.locator("#record button").click()
    page.wait_for_url("**/#admin")
    page.goto(base+"/#study")
    page.locator("#score").fill("55")
    assert "25 จาก 30" in page.locator("output").inner_text()
    page.get_by_role("button",name="ควิซท้ายบท").click()
    page.get_by_role("button",name="2",exact=True).click()
    assert "ถูกต้อง" in page.locator("output").inner_text()
    page.goto(base+"/#admin")
    page.get_by_text("โลโก้และธีม").click()
    page.locator("[name=category]").select_option("ฮาโลวีน")
    page.locator("#record button").click()
    page.wait_for_url("**/#admin")
    page.locator("article").filter(has_text="ควิซทดสอบ").get_by_text("แก้ไข").click()
    page.on("dialog",lambda d:d.accept())
    page.get_by_role("button",name="ลบรายการ").click()
    page.wait_for_url("**/#admin")
    assert "ควิซทดสอบ" not in page.locator("main").inner_text()
    assert not errors,errors
    print("Responsive navigation, local authoring, quiz, score, theme, deletion passed")
    b.close()
