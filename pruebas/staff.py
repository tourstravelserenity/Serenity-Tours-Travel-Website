import re
from playwright.sync_api import sync_playwright
X='Ballenas jorobadas + Samaná + Cayo Levantado';ok=lambda t,a,e:print('OK ' if a==e else 'MAL',t,'' if a==e else a)
with sync_playwright() as p:
    n=p.chromium.launch(executable_path='/usr/bin/google-chrome',args=['--no-sandbox']);c=n.new_context(viewport={'width':390,'height':850},locale='es-DO',permissions=['clipboard-read','clipboard-write']);g=c.new_page();g.on('pageerror',lambda e:print('ERR panel',e));g.goto('http://localhost:8799/panel/');g.fill('#clave','prueba-local-123456');g.click('#b-ent');g.wait_for_timeout(900)
    api=lambda u,b,m='POST':g.evaluate("async([u,b,m])=>(await fetch(u,{method:m,headers:{'content-type':'application/json'},body:JSON.stringify(b)})).json()",[u,b,m])
    SID='ballenas-jorobadas-samana-cayo-levantado_2027-02-28';oc=lambda:g.evaluate("fetch('/api/cupos').then(r=>r.json()).then(d=>d.salidas[0].ocupados)")
    def crea(tip,nom,pct,usos=1):
        g.click('#b-cod');g.select_option('#d-tip',tip);
        if nom:g.fill('#d-nom',nom)
        if tip=='0':g.fill('#d-pct',str(pct))
        g.fill('#d-uso',str(usos));g.click('#d-ok');g.wait_for_timeout(600);print(' err:',repr(g.inner_text('#d-err')));k=g.locator('.cdg').first.locator('b').inner_text();g.locator('.cdg').first.locator('[data-cc]').click();g.wait_for_timeout(200);m=g.input_value('#w-msg');g.click('#w-no');g.click('#d-no');return k,m
    k25,m=crea('0','Ana Pérez',25);ks,m=crea('1','','',5);k100,m=crea('0','Rifa',100);print(m,'\n=======')
    a0=oc()
    def web(cod,nom,tel):
        a=n.new_context(viewport={'width':390,'height':850},locale='es-DO').new_page();a.on('pageerror',lambda e:print('ERR web',e));a.goto('http://localhost:8799/?codigo='+cod);a.wait_for_timeout(1100);pre=a.inner_text('#d-pre');y=a.evaluate('scrollY')
        a.fill('#r-num','1');a.dispatch_event('#r-num','change');a.select_option('#r-par',index=1);a.click('#b-sig');a.fill('#r-nom',nom);a.fill('#r-tel',tel);a.fill('#r-emn','M');a.fill('#r-emt','8095550101');a.select_option('#r-sas','no');a.click('#b-sig');a.wait_for_timeout(600);r=(a.inner_text('#i-tot b'),a.inner_text('#b-sig'));
        if cod==ks and nom=='Staff Uno':a.evaluate("document.querySelector('#d-pre').scrollIntoView()");a.screenshot(path='/tmp/s1.png')
        a.check('#r-reg');a.check('#r-fot');a.click('#b-sig');a.wait_for_timeout(1000);print(nom,pre,y>300,r,a.inner_text('#pg-t'))
    web(ks,'Staff Uno','8095550111');ok('staff no ocupa',oc(),a0);web(ks,'Staff Dos','8095550112');ok('sigue igual',oc(),a0)
    api('/api/panel/salidas/'+SID,{'cupo':a0},'PATCH');print('salida LLENA');web(ks,'Staff Tres','8095550113');web(k25,'Ana','8095550114');api('/api/panel/salidas/'+SID,{'cupo':44},'PATCH')
    web(k100,'Rifa','8095550115');ok('100% cliente ocupa',oc(),a0+1)
    g.reload();g.wait_for_timeout(1000);g.click('#b-cod');g.locator('.cdg',has_text=k100).locator('[data-cs]').click();g.wait_for_timeout(600);print(g.locator('.cdg',has_text=k100).inner_text().replace('\n',' | '));ok('pasar a staff libera cupo',oc(),a0);g.screenshot(path='/tmp/s2.png');g.click('#d-no')
    print(g.inner_text('#s-exc').replace('\n',' | '));print(g.inner_text('.est').replace('\n',' '));print('kpi',g.inner_text('#k-per'));g.locator('[data-li]').click();g.wait_for_timeout(200);print(g.evaluate('navigator.clipboard.readText()')[:420]);print(g.evaluate('document.documentElement.scrollWidth-innerWidth'))
