'''Share one page (18 Dec 2026). Usage: python test/share.py <address of dist/public/home.html served over http://localhost> [chrome-exe]
Checks: the preview is exactly what is shared, locked lines stay out unless ticked, the photo goes on its own,
sealed letters cannot be shared, a browser with no share menu gets Copy and Email, and nothing leaves the device.'''
import sys, re, json, io, os
from playwright.sync_api import sync_playwright
from PIL import Image, ImageDraw
OUT=os.path.join(os.path.dirname(os.path.abspath(__file__)),'out')+os.sep; os.makedirs(OUT,exist_ok=True)
BASE=(sys.argv[1] if len(sys.argv)>1 else 'http://localhost:8811/public/home.html')
EXE=sys.argv[2] if len(sys.argv)>2 else None
res=[]
def same(a, b):
    '''The preview and the sent words: same lines in the same order (the card adds space between parts, the message adds blank lines).'''
    L=lambda t: [x.strip() for x in (t or '').split('\n') if x.strip()]
    return L(a)==L(b)
def flat(t): return '\n'.join(x.strip() for x in (t or '').split('\n') if x.strip())
def check(n, ok, note=''):
    res.append(bool(ok)); print(('PASS ' if ok else 'FAIL ')+n+((' | '+str(note)) if note else ''), flush=True)
im=Image.new('RGB',(900,600),'white'); d=ImageDraw.Draw(im); d.text((60,60),'VALLEY PAWS ANIMAL HOSPITAL',fill='black'); d.text((60,120),'Patient: Biscuit',fill='black'); im.save(OUT+'paper.jpg')
STUB="""
window.__shared=[];
navigator.share = async (d) => { window.__shared.push({title:d.title||null,text:d.text||null,files:(d.files||[]).map(f=>({name:f.name,type:f.type,size:f.size}))}); };
navigator.canShare = (d) => true;
"""
def setup(pg):
    pg.goto(BASE); pg.wait_for_selector('h1')
    pg.get_by_role('button', name='Start a new In Case').click(); pg.wait_for_selector('ol.words li')
    words=[li.inner_text().split('\n')[-1].strip() for li in pg.locator('ol.words li').all()]
    pg.get_by_role('button', name='I wrote them down').click()
    pg.fill('.wordbox input >> nth=0', ' '.join(words)); pg.get_by_role('button', name='Lock it with these words').click()
    pg.wait_for_selector('h1:has-text("Save your In Case")', timeout=60000)
    with pg.expect_download() as dl: pg.get_by_role('button', name='Save my In Case').click()
    dl.value.path()
    pg.wait_for_timeout(500)
    return words
def gohome(pg):
    for _ in range(4):
        if pg.locator('button.tile').count(): return
        b=pg.locator('header.bar button').first
        b.click(); pg.wait_for_timeout(150)
def add(pg, part, kindbtn, fields):
    gohome(pg)
    pg.get_by_role('button', name=re.compile('^'+part)).first.click(); pg.wait_for_selector('h1')
    pg.get_by_role('button', name='Type it in').click(); pg.wait_for_timeout(200)
    if pg.locator('.fields').count()==0:
        pg.get_by_role('button', name=kindbtn).first.click()
    pg.wait_for_selector('.fields')
    for k,v in fields.items():
        el=pg.locator('#f-'+k)
        tag=el.evaluate('e=>e.tagName')
        if tag=='SELECT': el.select_option(v)
        else: el.fill(v)
with sync_playwright() as p:
    b=p.chromium.launch(**({'executable_path': EXE} if EXE else {}))
    # ---- A: a phone with a share menu
    ctx=b.new_context(viewport={'width':393,'height':852}, device_scale_factor=2, accept_downloads=True)
    ctx.add_init_script('delete window.showSaveFilePicker;'+STUB)
    pg=ctx.new_page(); errs=[]; pg.on('pageerror', lambda e: errs.append(str(e)))
    reqs=[]; pg.on('request', lambda r: reqs.append(r.url))
    setup(pg)

    add(pg,'Pets','Pet',{'name':'Biscuit','kind':'Beagle, 6 years old','food':'One cup of the blue bag at 7 am and 5 pm.\nA walk after each meal.','vet':'Valley Paws','phone':'(805) 555-0123'})
    pg.get_by_role('button', name='Save record', exact=True).click(); pg.wait_for_timeout(400)
    if pg.locator('article.paper').count()==0: pg.get_by_role('button', name='Biscuit').first.click()
    pg.wait_for_selector('article.paper')
    btns=pg.locator('.actions.pair button'); bx=[btns.nth(i).bounding_box() for i in range(2)]
    check('Edit and Share sit together, same size', abs(bx[0]['width']-bx[1]['width'])<0.6 and abs(bx[0]['height']-bx[1]['height'])<0.6 and bx[0]['y']==bx[1]['y'], bx)
    pg.get_by_role('button', name='Share', exact=True).click(); pg.wait_for_selector('.sharecard')
    txt=pg.inner_text('.sharecard')
    check('Preview shows the pet in plain words', flat(txt).startswith('Biscuit\nBeagle, 6 years old') and 'FOOD AND ROUTINE\nOne cup of the blue bag' in flat(txt) and 'VET PHONE\n(805) 555-0123' in flat(txt), txt)
    check('No tick boxes when nothing is locked', pg.locator('.sharetick').count()==0)
    check('No copy or email buttons when the phone has a share menu', not pg.get_by_role('button', name='Copy').is_visible())
    pg.screenshot(path=OUT+'real-phone-share-pet.png', full_page=True)
    pg.get_by_role('button', name='Share', exact=True).click(); pg.wait_for_timeout(200)
    sh=pg.evaluate('window.__shared')
    check('Share hands exactly the preview to the phone', len(sh)==1 and same(sh[0]['text'],txt) and sh[0]['text'].startswith('Biscuit\nBeagle, 6 years old\n\nFOOD AND ROUTINE\nOne cup of the blue bag at 7 am and 5 pm.\nA walk after each meal.\n\nVET\nValley Paws\n\nVET PHONE\n(805) 555-0123') and sh[0]['title']=='Biscuit' and sh[0]['files']==[], sh)
    check('Says it was handed over', 'Handed' in pg.inner_text('.say'))
    pg.get_by_role('button', name='Back', exact=True).click(); pg.wait_for_selector('article.paper')
    check('Back returns to the page', pg.inner_text('article.paper h1')=='Biscuit')
    pg.get_by_role('button', name='Share', exact=True).click(); pg.wait_for_selector('.sharecard')
    check('The name is said once on the Share screen', pg.inner_text('main').count('Biscuit')==1 and pg.inner_text('h1')=='Share')
    pg.get_by_role('button', name='Back', exact=True).click(); pg.wait_for_selector('article.paper')

    # bank with locked lines
    add(pg,'Money','Bank account',{'bank':'Chase','kind':'Checking','last4':'000123456789','routing':'021000021','login':'alex / hunter2-secret','phone':'(800) 555-0199','where':'Office, top drawer','notes':'Bills are paid from this one.'})
    pg.get_by_role('button', name='Save record', exact=True).click(); pg.wait_for_timeout(400)
    if pg.locator('article.paper').count()==0: pg.get_by_role('button', name='Chase').first.click()
    pg.wait_for_selector('article.paper')
    pg.get_by_role('button', name='Share', exact=True).click(); pg.wait_for_selector('.sharecard')
    t0=pg.inner_text('.sharecard')
    check('Account number and sign-in are left out at first', '000123456789' not in t0 and 'hunter2' not in t0 and 'Chase' in t0, t0)
    check('Two tick boxes, both off', pg.locator('.sharetick input').count()==2 and not any(pg.locator('.sharetick input').nth(i).is_checked() for i in range(2)))
    pg.get_by_role('button', name='Share', exact=True).click(); pg.wait_for_timeout(150)
    sh=pg.evaluate('window.__shared')
    check('Sent message holds no locked line', '000123456789' not in sh[-1]['text'] and 'hunter2' not in sh[-1]['text'])
    pg.get_by_label('Include account number').check(); pg.wait_for_timeout(100)
    t1=pg.inner_text('.sharecard')
    check('Ticking adds only that one line', 'ACCOUNT NUMBER\n000123456789' in flat(t1) and 'hunter2' not in t1, t1)
    check('Warning turns strong', 'strong' in pg.locator('.sharewarn').get_attribute('class') and 'trust' in pg.inner_text('.sharewarn'))
    pg.screenshot(path=OUT+'real-phone-share-bank.png', full_page=True)
    pg.get_by_role('button', name='Share', exact=True).click(); pg.wait_for_timeout(150)
    sh=pg.evaluate('window.__shared')
    check('Sent message matches the preview with the ticked line', same(sh[-1]['text'],t1) and 'ACCOUNT NUMBER\n000123456789\n\nROUTING NUMBER\n021000021' in sh[-1]['text'])
    pg.get_by_role('button', name='Back', exact=True).click(); pg.wait_for_selector('article.paper')
    pg.get_by_role('button', name='Share', exact=True).click(); pg.wait_for_selector('.sharecard')
    check('Ticks are off again next time', '000123456789' not in pg.inner_text('.sharecard') and not pg.locator('.sharetick input').first.is_checked())

    # a paper with a photo
    gohome(pg); pg.get_by_role('button', name=re.compile('^Pets')).first.click(); pg.get_by_role('button', name='Biscuit').first.click(); pg.wait_for_selector('article.paper')
    pg.get_by_role('button', name='Edit', exact=True).click(); pg.wait_for_selector('.fields')
    with pg.expect_file_chooser() as fc: pg.get_by_role('button', name='Add a photo').click()
    fc.value.set_files(OUT+'paper.jpg')
    pg.wait_for_selector('.photo img, .photos img', timeout=120000); pg.wait_for_timeout(1500)
    import time; t=time.time()
    while pg.locator('text=Reading').count() and time.time()-t<120: time.sleep(1)
    pg.locator('#f-name').fill('Biscuit')
    pg.get_by_role('button', name='Save record', exact=True).click(); pg.wait_for_timeout(500)
    if pg.locator('article.paper').count()==0: pg.get_by_role('button', name='Biscuit').first.click()
    pg.wait_for_selector('article.paper .pphoto img, .paperphotos img', timeout=20000)
    pg.get_by_role('button', name='Share', exact=True).click(); pg.wait_for_selector('.sharecard')
    pg.wait_for_selector('.sharephotos img')
    pg.screenshot(path=OUT+'real-phone-share-photo.png', full_page=True)
    n=len(pg.evaluate('window.__shared'))
    pg.get_by_role('button', name='Share', exact=True).click(); pg.wait_for_timeout(200)
    sh=pg.evaluate('window.__shared')
    check('Share (words) sends no photo', len(sh)==n+1 and sh[-1]['files']==[] and sh[-1]['text'])
    pg.get_by_role('button', name='Share the photo').click(); pg.wait_for_timeout(500)
    sh=pg.evaluate('window.__shared')
    check('Share the photo sends one JPEG and no words', len(sh)==n+2 and sh[-1]['text'] is None and len(sh[-1]['files'])==1 and sh[-1]['files'][0]['type']=='image/jpeg' and sh[-1]['files'][0]['name']=='Biscuit.jpg' and sh[-1]['files'][0]['size']>1000, sh[-1])

    # letters
    gohome(pg); pg.get_by_role('button', name=re.compile('^Letters')).first.click(); pg.wait_for_selector('h1')
    pg.get_by_role('button', name=re.compile('Write (a|another) letter')).click(); pg.wait_for_selector('textarea.paperw')
    pg.fill('input.toin','Ruth'); pg.fill('textarea.paperw','Dear Ruth,\n\nThe spare key is under the blue pot.\n\nAlex'); pg.fill('input.fromin','Alex')
    pg.get_by_role('button', name='Not sealed').click(); pg.wait_for_timeout(300)
    pg.locator('.actions').get_by_role('button', name='Done').click(); pg.wait_for_timeout(500)
    pg.get_by_role('button', name=re.compile('^Ruth')).click(); pg.wait_for_selector('article.letter')
    pg.screenshot(path=OUT+'real-phone-letter.png', full_page=True)
    bb=[x.bounding_box() for x in pg.locator('.actions.pair button').all()]
    check('Letter: Edit and Share same size', len(bb)==2 and abs(bb[0]['width']-bb[1]['width'])<0.6)
    pg.get_by_role('button', name='Share', exact=True).click(); pg.wait_for_selector('.sharecard')
    lt=pg.inner_text('.sharecard')
    check('Open letter shares as a letter', same(lt,'For Ruth\n\nDear Ruth,\n\nThe spare key is under the blue pot.\n\nAlex'), repr(lt))
    pg.get_by_role('button', name='Back', exact=True).click(); pg.wait_for_selector('article.letter')
    gohome(pg); pg.get_by_role('button', name=re.compile('^Letters')).first.click()
    pg.get_by_role('button', name=re.compile('Write (a|another) letter')).click(); pg.wait_for_selector('textarea.paperw')
    pg.fill('input.toin','Jordan'); pg.fill('textarea.paperw','Dear Jordan,\n\nPrivate words.'); pg.wait_for_timeout(300)
    pg.locator('.actions').get_by_role('button', name='Done').click(); pg.wait_for_timeout(500)
    pg.get_by_role('button', name=re.compile('^Jordan')).click(); pg.wait_for_selector('.sealed')
    check('A sealed letter has no Share button', pg.get_by_role('button', name='Share', exact=True).count()==0)
    check('No page errors (phone)', not errs, errs)
    check('Nothing left the device (only this page was loaded)', all(u.startswith(BASE.rsplit('/',1)[0]) or u.startswith('blob:') or u.startswith('data:') for u in reqs), [u for u in reqs if not u.startswith((BASE.rsplit('/',1)[0],'blob:','data:'))][:5])
    ctx.close()

    # ---- B: a computer browser with no share menu
    ctx=b.new_context(viewport={'width':1440,'height':900}, accept_downloads=True, permissions=['clipboard-read','clipboard-write'])
    ctx.add_init_script('delete window.showSaveFilePicker; try{delete Navigator.prototype.share; delete Navigator.prototype.canShare;}catch(e){}')
    pg=ctx.new_page(); errs=[]; pg.on('pageerror', lambda e: errs.append(str(e)))
    setup(pg)
    check('This browser has no share menu', pg.evaluate('typeof navigator.share')=='undefined')
    add(pg,'Money','Bank account',{'bank':'Chase','kind':'Checking','last4':'000123456789','phone':'(800) 555-0199','notes':'Bills are paid from this one.'})
    pg.get_by_role('button', name='Save record', exact=True).click(); pg.wait_for_timeout(400)
    if pg.locator('article.paper').count()==0: pg.get_by_role('button', name='Chase').first.click()
    pg.wait_for_selector('article.paper'); pg.screenshot(path=OUT+'real-desk-paper.png', full_page=True)
    pg.get_by_role('button', name='Share', exact=True).click(); pg.wait_for_selector('.sharecard')
    check('Computer: Copy and Email shown, no Share button', pg.get_by_role('button', name='Copy').is_visible() and pg.get_by_role('button', name='Email').is_visible() and pg.get_by_role('button', name='Share', exact=True).count()==0)
    bb=[pg.get_by_role('button', name=n).bounding_box() for n in ('Copy','Email')]
    check('Copy and Email same size', abs(bb[0]['width']-bb[1]['width'])<0.6 and abs(bb[0]['height']-bb[1]['height'])<0.6)
    pg.get_by_role('button', name='Copy').click(); pg.wait_for_timeout(300)
    clip=pg.evaluate('navigator.clipboard.readText()')
    check('Copy puts exactly the preview on the clipboard', same(clip,pg.inner_text('.sharecard')) and clip.startswith('Chase\nChecking\n\nPHONE\n(800) 555-0199') and '000123456789' not in clip, clip)
    pg.screenshot(path=OUT+'real-desk-share.png', full_page=True)
    dialogs=[]; pg.on('dialog', lambda d: (dialogs.append(d.type), d.dismiss()))
    pg.get_by_role('button', name='Email').click(); pg.wait_for_timeout(1200)
    check('Email keeps the page open and asks no "leave page?" question', pg.locator('.sharecard').count()==1 and not dialogs, dialogs)
    check('No page errors (computer)', not errs, errs)
    ctx.close()
    b.close()
print('TOTAL', sum(res), 'of', len(res))
