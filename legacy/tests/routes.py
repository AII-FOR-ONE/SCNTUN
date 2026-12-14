"""Exercise the school team's authoring workflow without writing to the live DB."""
import os
from playwright.sync_api import sync_playwright
base=os.environ.get("NTUN_TEST_ORIGIN","http://localhost:3000")
with sync_playwright() as pw:
    b=pw.chromium.launch(executable_path='/usr/bin/chromium',args=['--no-sandbox'])
    p=b.new_page()
    root=base+'/#'
    p.goto(root+'admin')
    p.get_by_text('ทดลองแก้ในเครื่องนี้').click()
    p.get_by_text('＋ เพิ่มรายการ').wait_for()
    def add(kind,title,body,category='',link=''):
        p.goto(root+'edit/new')
        p.locator('#kind').select_option(kind)
        p.locator('[name=title]').fill(title)
        p.locator('[name=body]').fill(body)
        if kind=='template':
            p.locator('select[name=category]').select_option('โปสเตอร์')
        else:
            p.locator('[name=category]').fill(category)
        p.locator('[name=url]').fill(link)
        p.locator('#record button').click()
        p.wait_for_url('**/#admin')
    for kind,route,tab in [('sheet','study','ชีทสรุป'),('camp','portfolio','ค่ายและการแข่งขัน'),('portfolio','portfolio','พอร์ตรุ่นพี่'),('map','campus','แผนผังอาคาร'),('game','campus','Roblox'),('person','people',None),('contact','contact',None)]:
        title='ทดสอบ '+kind
        add(kind,title,'ตัวอย่าง','หมวดทดสอบ','https://example.com/')
        p.goto(root+route)
        if tab:p.get_by_role('button',name=tab,exact=True).click()
        p.locator('#filter').select_option('หมวดทดสอบ')
        assert p.get_by_role('heading',name=title).is_visible()
    add('template','แม่แบบกิจกรรม','รายละเอียดจากแม่แบบ')
    p.goto(root+'edit/new')
    p.locator('#kind').select_option('page')
    p.locator('#template').select_option(label='แม่แบบกิจกรรม')
    assert p.locator('[name=body]').input_value()=='รายละเอียดจากแม่แบบ'
    p.locator('[name=title]').fill('หน้าใหม่')
    p.locator('[name=published]').select_option('true')
    p.locator('#record button').click()
    p.wait_for_url('**/#admin')
    p.goto(root+'home')
    p.get_by_role('link',name='หน้าใหม่').click()
    assert p.locator('.custom.poster').get_by_role('heading',name='หน้าใหม่').is_visible()
    for kind,tab in [('lost','ของหาย'),('found','เก็บของได้'),('team','หาเพื่อนร่วมทีม')]:
        title='ทดสอบ '+kind
        p.goto(root+'board')
        p.get_by_role('button',name=tab,exact=True).click()
        p.locator('[name=title]').fill(title)
        p.locator('[name=body]').fill('ข้อมูลทดสอบ')
        p.locator('#record button').click()
        p.goto(root+'admin')
        card=p.locator('article').filter(has_text=title)
        assert 'รอตรวจ' in card.inner_text()
        card.get_by_text('แก้ไข').click()
        p.locator('[name=published]').select_option('true')
        p.locator('#record button').click()
        p.wait_for_url('**/#admin')
        p.goto(root+'board')
        p.get_by_role('button',name=tab,exact=True).click()
        assert p.get_by_role('heading',name=title).is_visible()
    print('Passed resource filters, campus, contact, directory, template cloning, page creation and all three moderation flows')
    b.close()
