from pathlib import Path
from playwright.sync_api import sync_playwright
from tempfile import TemporaryDirectory
from os import environ
import zipfile

html=Path('dist/index.html').resolve()
assert html.stat().st_size>10000
with sync_playwright() as pw, TemporaryDirectory(dir='.') as tmp:
    browser=pw.chromium.launch(env={**environ,'XDG_CONFIG_HOME':tmp,'XDG_CACHE_HOME':tmp})
    errors=[]
    def page():
        a=browser.new_page(viewport={'width':390,'height':844})
        a.set_default_timeout(4000)
        a.on('pageerror',lambda e: errors.append(str(e)))
        def dialog(d):
            if d.type=='alert':errors.append(d.message)
            d.accept()
        a.on('dialog',dialog)
        a.goto(html.as_uri())
        a.wait_for_timeout(200)
        return a
    a=page()
    image=a.screenshot(path='dist/home.png')
    a.get_by_text('旅行地图').click()
    assert a.locator('.path button').count()==11
    assert a.locator('.journal a').count()==10
    assert '系统耐心有限' in a.inner_text('main')
    assert a.locator('.journal a').nth(4).get_attribute('href').endswith('3ur0h2E1v7u')
    a.locator('.path button').nth(4).click()
    assert '薄荷岛' in a.inner_text('.caption')
    a.keyboard.press('Escape')
    a.locator('.path button').nth(8).click()
    a.wait_for_timeout(180)
    assert '阿姆斯特丹' in a.inner_text('.caption'),a.inner_text('.caption')
    a.keyboard.press('Escape')
    a.get_by_text('← 首页').click()
    a.get_by_text('编辑旅程').click()
    a.locator('input[type=file]').first.set_input_files([dict(name=str(j)+'.png',mimeType='image/png',buffer=image) for j in range(12)])
    a.wait_for_selector('aside',state='hidden')
    assert a.locator('.strip img').count()==12,errors
    a.get_by_text('☆',exact=True).first.click()
    a.get_by_text('换一版').click()
    a.wait_for_timeout(500)
    a.reload()
    a.get_by_text('编辑旅程').click()
    assert a.locator('.strip img').count()==12
    assert a.get_by_text('★',exact=True).count()==1
    a.click('summary')
    with a.expect_download() as data:a.get_by_text('完整 ZIP').click()
    z=Path(tmp)/'test.zip'
    data.value.save_as(z)
    assert z.stat().st_size and zipfile.ZipFile(z).testzip() is None
    b=page()
    b.get_by_text('编辑旅程').click()
    b.click('summary')
    b.locator('input[accept=".json,.zip"]').set_input_files(z)
    b.wait_for_timeout(700)
    assert b.locator('.strip img').count()==12,errors
    b.get_by_text('▶ 预览本站').click()
    b.wait_for_timeout(1500)
    assert b.locator('.grid img').first.evaluate('img=>img.src.startsWith("blob:") && img.naturalWidth>0'),errors
    b.keyboard.press('Escape')
    b.get_by_text('← 首页').click()
    b.evaluate("""()=>{window.q=[];window.requestAnimationFrame=fn=>q.push(fn)
    window.tick=seconds=>q.splice(0).forEach(fn=>fn(window.base+seconds*1000))}""")
    b.get_by_text('● 录屏模式').click()
    b.evaluate('window.base=performance.now()')
    for t,needle in [(1,'2'),(5.5,'动机分析失败'),(18,'回流票'),(40,'08:00'),(137,'年度通关'),(141.5,'存档成功'),(144,'异常操作'),(148,'你又在干什么'),(150,'换个地方出发'),(153.5,'读取玩家存档')]:
        b.evaluate('t=>tick(t)',t)
        b.wait_for_timeout(400 if t in (18,148) else 60)
        assert needle in b.inner_text('main'),(t,b.inner_text('main'),errors)
        if t in (18,148):
            b.screenshot(path='dist/preview'+str(t)+'.png')
    assert not b.locator('button').count()
    assert not errors,errors
    print('11 stops, highlights, reload, ZIP cross-context restore, playback and recording passed')
