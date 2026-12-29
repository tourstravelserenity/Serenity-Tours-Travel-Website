from playwright.sync_api import sync_playwright
import os
from PIL import Image
Image.frombytes('RGB',(300,300),os.urandom(270000)).save('/tmp/c.jpg','JPEG',quality=60)
X='Ballenas jorobadas + Samaná + Cayo Levantado';ok=lambda t,a,e:print('OK ' if a==e else 'MAL',t,'' if a==e else a)
with sync_playwright() as p:
    n=p.chromium.launch(executable_path='/usr/bin/google-chrome',args=['--no-sandbox']);g=n.new_context(viewport={'width':390,'height':850},locale='es-DO').new_page();g.on('pageerror',lambda e:print('ERR panel',e));g.goto('http://localhost:8799/panel/');g.fill('#clave','prueba-local-123456');g.click('#b-ent');g.wait_for_timeout(900)
    api=lambda u,b,m='POST':g.evaluate("async([u,b,m])=>(await fetch(u,{method:m,headers:{'content-type':'application/json'},body:JSON.stringify(b)})).json()",[u,b,m])
    todo=lambda:next(r for r in g.evaluate("fetch('/api/panel/todo').then(r=>r.json())")['reservas'] if r['id']=='ser-aaaa3')
    api('/api/panel/config/pago',{'texto':'Banco Prueba\nCuenta corriente: 000'},'PUT')
    api('/api/reservar',{'codigo':'SER-AAAA3','reglas':True,'fotos':True,'excursion':X,'fecha':'2027-02-28','personas':1,'nombre':'Ella','telefono':'8095550100','acompanantes':[],'emergencia':'M, 8095550199'})
    g.reload();g.wait_for_timeout(900);g.click('[data-pd=ser-aaaa3]');print(g.input_value('#w-msg')[-230:]);g.click('#w-no')
    api('/api/panel/reservas/ser-aaaa3',{'estado':'confirmada'},'PATCH')
    def web(sube=None,shot=None):
        a=n.new_context(viewport={'width':390,'height':850},locale='es-DO').new_page();a.on('pageerror',lambda e:print('ERR web',e));a.goto('http://localhost:8799/?reserva=SER-AAAA3');a.wait_for_timeout(1000);print('  link:',a.input_value('#y-c'),a.inner_text('#y-a')[:30]);a.fill('#y-t','8095550100');a.click('#y-b');a.wait_for_timeout(900)
        print('  ',a.inner_text('#pg-t'),'|',a.inner_text('#pg-s').replace('\n',' '),'|',a.inner_text('#pg-m').replace('\n',' ') if a.is_visible('#pg-m') else 'sin subir')
        if shot:a.locator('#pag').screenshot(path=shot)
        if sube:
            a.check(f'[name=pg-q][value={sube}]');a.set_input_files('#pg-f','/tmp/c.jpg');a.wait_for_timeout(700);a.click('#pg-e');a.wait_for_timeout(1200);print('   subido:',a.inner_text('#pg-t'),'|',a.inner_text('#pg-s').replace('\n',' '),a.is_visible('.sub'))
    web('deposito','/tmp/u1.png');ok('sigue confirmada',(todo()['estado'],todo()['pend_m']),('confirmada',1000))
    g.reload();g.wait_for_timeout(900);print(g.inner_text('#vers').replace('\n',' | '));g.click('#vers a');g.wait_for_timeout(500);ok('abre foto',g.evaluate("document.getElementById('c-img').naturalWidth>0"),True);g.click('#bc-no')
    g.click('[data-pok]');g.wait_for_timeout(700);ok('anotado',(todo()['abonado'],todo()['pend_t']),(1000,''));print(g.input_value('#w-msg'));g.click('#w-no');ok('vacío arriba',g.is_visible('#s-ver'),False)
    web('total');g.reload();g.wait_for_timeout(900);g.click('[data-pno]');g.wait_for_timeout(500);ok('no llegó',todo()['abonado'],1000);web('total');g.reload();g.wait_for_timeout(900);g.click('[data-pok]');g.wait_for_timeout(600);ok('completo',todo()['abonado'],3600);g.click('#w-no');web()
    print([t for t in g.locator('.rv',has_text='Ella').inner_text().split('\n') if 'comprobante' in t.lower() or 'Pagado' in t]);api('/api/panel/reservas/ser-aaaa3',{},'DELETE');print('borra fotos',g.evaluate("fetch('/api/panel/comprobante/ser-aaaa3__x').then(r=>r.status)"),g.evaluate('document.documentElement.scrollWidth-innerWidth'))
