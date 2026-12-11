# Copy the latest "窗下" scene from the working folder into the portfolio and make it web-ready.
# Usage:  python -I scripts/sync-under-the-window.py [source-folder]
# - copies every script index.html loads, plus the CC0 ambience audio
# - leaves out the commercial background track (not licensed for public hosting)
# - translates on-screen text to English and builds the portfolio's own index.html
# Fails loudly if a string it translates has changed in the source, so nothing ships half-translated.
import re, shutil, sys
from pathlib import Path

SRC = Path(sys.argv[1] if len(sys.argv) > 1 else 'F:/CodexProjects/窗下习作')
DST = Path(__file__).resolve().parent.parent / 'dist' / 'labs' / 'under-the-window'

src_html = (SRC / 'index.html').read_text(encoding='utf-8')
scripts = re.findall(r'<script src="([^"]+)"', src_html)
DST.mkdir(parents=True, exist_ok=True)
for old in DST.glob('*.js'):
    old.unlink()
for name in scripts:
    shutil.copy2(SRC / name, DST / name)
(DST / 'assets' / 'audio').mkdir(parents=True, exist_ok=True)
shutil.copy2(SRC / 'assets/audio/children-memory.mp3', DST / 'assets/audio/children-memory.mp3')

TRANSLATE = {
 'scene.js': [
  ("name:'远景'", "name:'Wide'"), ("name:'人物近景'", "name:'Close-up'"), ("name:'桌椅中景'", "name:'Desks'"),
  # Embedded in the portfolio, a plain wheel scrolls the page; Ctrl/Cmd + wheel (or a trackpad pinch) zooms.
  ("canvas.addEventListener('wheel',event=>{\n event.preventDefault();",
   "const embedded=window.parent!==window;\ncanvas.addEventListener('wheel',event=>{\n if(embedded&&!event.ctrlKey&&!event.metaKey)return;\n event.preventDefault();"),
 ],
 'goldfish.js': [
  ("'点教室放鱼，点五次可引她起身。'", "'Click the classroom to release goldfish. Five clicks and she gets up.'"),
  ("'场上金鱼 '+fish.length+' 条'+(age<0&&clicks<5?' · 再点 '+(5-clicks)+' 次':'')", "'Goldfish: '+fish.length+(age<0&&clicks<5?' · '+(5-clicks)+' more to go':'')"),
  ("status.textContent+=' · 她看见了鱼群'", "status.textContent+=' · She has seen the fish'"),
  ("status.textContent='她看见了鱼群'", "status.textContent='She has seen the fish'"),
  ("'她坐回了窗下，再点五次放鱼可以重新唤起她。'", "'She sits back under the window. Release five more fish to call her again.'"),
  ("status.textContent='场上金鱼 '+fish.length+' 条'", "status.textContent='Goldfish: '+fish.length"),
 ],
 'paper-plane.js': [
  ("'一只纸飞机从窗外飘了进来'", "'A paper plane drifts in through the window'"),
  ("'她捡起了纸飞机'", "'She picks up the paper plane'"),
  ("'纸飞机飞了出去，经过的地方露出了教室原来的样子'", "'She throws it back, and the room it passes turns into the classroom it used to be'"),
  ("'教室又回到了现在的样子'", "'The classroom returns to the way it is now'"),
 ],
 'scene-audio.js': [
  ("audible?'声音 开':'声音 关'", "audible?'Sound on':'Sound off'"),
  ("audible?'关闭背景音乐和音效':'开启背景音乐和音效'", "audible?'Turn sound off':'Turn sound on'"),
  ("button.title='音频未能播放，点击重试';", "button.title='Sound could not start. Click to try again.';"),
  # The music element has no source on the web build; only play tracks that have one.
  ("for(const track of [music,children]){\n      if(track.paused)", "for(const track of [music,children]){\n      if(!track.getAttribute('src'))continue;\n      if(track.paused)"),
 ],
 'decode-bake.js': [("'点片资源不完整'", "'Point-splat data is incomplete'")],
}
for name, pairs in TRANSLATE.items():
    path = DST / name
    if not path.exists():
        continue
    text = path.read_text(encoding='utf-8')
    for old, new in pairs:
        if old not in text:
            sys.exit(f'{name}: source changed, update this script: {old[:60]!r}')
        text = text.replace(old, new)
    path.write_text(text, encoding='utf-8')

# Any Chinese left outside comments is on-screen text this script does not know yet.
# The chalkboard text in paper-plane.js is part of the artwork and stays.
for path in DST.glob('*.js'):
    if path.stat().st_size > 400_000:
        continue
    for n, line in enumerate(path.read_text(encoding='utf-8').splitlines(), 1):
        if re.search('[\u4e00-\u9fff]', line) and not line.strip().startswith('//') and 'fillText' not in line and path.name not in ('paper-plane-motion.js', 'paper-plane-timeline.js', 'actor-timeline.js'):
            print(f'warning: untranslated text in {path.name}:{n}')

page = '''<!doctype html><html lang="en"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>Under the Window — live scene</title>
<style>
*{box-sizing:border-box}html,body{height:100%}body{margin:0;color:#e1dfce;background:#333541;font:13px/1.4 Arial,sans-serif;display:flex;flex-direction:column}
.stage{flex:1;min-height:0;display:grid;place-items:center;padding:12px 12px 0}
canvas{display:block;height:100%;max-height:100%;max-width:100%;aspect-ratio:1/1;image-rendering:pixelated;touch-action:none;cursor:grab}
.bar{display:flex;align-items:center;gap:8px;flex-wrap:wrap;padding:12px 14px;border-top:1px solid #454756}
button{background:transparent;border:1px solid #5d6070;color:inherit;padding:7px 12px;border-radius:999px;font:inherit;cursor:pointer}
button:hover{border-color:#d9c995}button[aria-pressed=true]{background:#d9c995;border-color:#d9c995;color:#17211e}
.sep{width:1px;height:20px;background:#454756;margin:0 4px}
label{display:flex;align-items:center;gap:8px;margin-left:auto;color:#a8b1a3}input{accent-color:#d5c590;width:110px}
#loading{position:fixed;inset:0;display:grid;place-items:center;background:#333541;color:#a8b1a3;letter-spacing:.08em;transition:opacity .4s}#loading.done{opacity:0;pointer-events:none}
#status{min-height:1.4em;margin:0;padding:0 14px 12px;color:#a8b1a3}
</style>
<div class="stage"><canvas width="640" height="640" aria-label="An abandoned classroom. Drag to orbit."></canvas></div>
<div class="bar"><button id="fish" aria-pressed="false" title="Then click the classroom to release goldfish">Goldfish</button><button id="plane" aria-pressed="false" title="A paper plane drifts in">Paper plane</button><span class="sep"></span><button data-shot="0" aria-pressed="true">Wide</button><button data-shot="1">Close-up</button><button data-shot="2">Desks</button><span class="sep"></span><button id="sound" aria-pressed="false" title="Turn sound on">Sound off</button><label>Light <input type="range" min="-90" max="90" value="-35" aria-label="Window light direction"></label></div>
<p id="status" role="status">Drag to orbit · scroll to zoom</p><div id="loading">Loading the classroom…</div>
<audio id="bg-music" preload="none" loop hidden></audio><audio id="memory-voices" src="assets/audio/children-memory.mp3" preload="auto" loop hidden></audio>
'''
page += ''.join(f'<script src="{s}"></script>' for s in scripts)
page += "<script>if(parent!==window)document.querySelector('#status').textContent='Drag to orbit · Ctrl + scroll to zoom';requestAnimationFrame(()=>document.querySelector('#loading').classList.add('done'));</script></html>\n"
(DST / 'index.html').write_text(page, encoding='utf-8')
print(f'synced {len(scripts)} scripts from {SRC}')
