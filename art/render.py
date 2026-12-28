# python3 art/render.py -> src/poster.jpg
import base64,subprocess
from playwright.sync_api import sync_playwright
subprocess.run(['npx','esbuild','art/poster.js','--bundle','--format=iife','--outfile=/tmp/poster.js','--log-level=error'],check=True)
with sync_playwright() as p:
    b=p.chromium.launch(executable_path='/usr/bin/google-chrome',args=['--use-angle=swiftshader','--enable-unsafe-swiftshader','--ignore-gpu-blocklist'])
    g=b.new_page(); g.on('pageerror',lambda e:print('ERR',e)); g.on('console',lambda m:print(m.text) if m.type=='error' else None)
    g.add_script_tag(path='/tmp/poster.js'); g.wait_for_function('window.__png',timeout=120000)
    open('src/poster.jpg','wb').write(base64.b64decode(g.evaluate("__png.split(',')[1]")))
