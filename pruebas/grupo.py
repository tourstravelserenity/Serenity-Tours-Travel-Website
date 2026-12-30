# Grupo de WhatsApp obligatorio: quién ve el enlace, el paso en la web y la lista del panel. El enlace de aquí es inventado.
from playwright.sync_api import sync_playwright
import os
from urllib.parse import unquote
from PIL import Image
Image.frombytes('RGB',(300,300),os.urandom(270000)).save('/tmp/c.jpg','JPEG',quality=60)
B='http://localhost:8799';X='Ballenas jorobadas + Samaná + Cayo Levantado';L='https://chat.whatsapp.com/PruebaPruebaPrueba1234'
ok=lambda t,a,e=True:print('OK ' if a==e else 'MAL',t,'' if a==e else (a,e))
with sync_playwright() as p:
    n=p.chromium.launch(executable_path='/usr/bin/google-chrome',args=['--no-sandbox'])
    def nueva(w=390,h=850):
        c=n.new_context(viewport={'width':w,'height':h},locale='es-DO');c.route('https://*.whatsapp.com/**',lambda r:r.fulfill(body='grupo'));a=c.new_page();a.on('pageerror',lambda e:print('ERR',e));return a
    g=nueva();g.goto(B+'/panel/');g.fill('#clave','prueba-local-123456');g.click('#b-ent');g.wait_for_timeout(900)
    api=lambda u,b,m='POST':g.evaluate("async([u,b,m])=>{const r=await fetch(u,{method:m,headers:{'content-type':'application/json'},body:JSON.stringify(b)});return{...await r.json(),s:r.status}}",[u,b,m])
    todo=lambda:g.evaluate("fetch('/api/panel/todo').then(r=>r.json())");una=lambda i:next(r for r in todo()['reservas'] if r['id']==i)
    pide=lambda c,t,k=1,**z:api('/api/reservar',{'codigo':c,'reglas':True,'fotos':True,'excursion':X,'fecha':'2027-02-28','personas':k,'nombre':'Ana Prueba','telefono':t,'acompanantes':[{'n':'Acompa '+str(i)} for i in range(k-1)],'emergencia':'M, 8095550199',**z})
    # --- el panel guarda el enlace limpio y rechaza otros
    ok('avisa que falta el enlace',g.locator('text=Falta el enlace del grupo de WhatsApp').count(),1)
    pide('SER-AAAA3','8095550100',3);api('/api/panel/reservas/ser-aaaa3',{'estado':'confirmada'},'PATCH');ok('sin enlace no hay paso','grupo' in api('/api/estado',{'codigo':'SER-AAAA3','telefono':'8095550100'}),False);api('/api/panel/reservas/ser-aaaa3',{'estado':'nueva'},'PATCH')
    g.click('[data-sa]:has-text("Editar salida")');g.fill('#s_wa_grupo','https://otra.com/PruebaPruebaPrueba1234');g.click('#bs-ok');g.wait_for_timeout(500);ok('rechaza otro enlace','no es válido' in g.inner_text('#s-err'));g.fill('#s_wa_grupo',L+'?s=cl&p=i');g.click('#bs-ok');g.wait_for_timeout(700)
    s=todo()['salidas'][0];ok('enlace limpio',s['wa_grupo'],L);ok('no se borró nada más',(s['cupo'],s['adulto'],s['pv_precio']),(44,3800,3600))
    api('/api/panel/salidas/'+s['id'],{k:v for k,v in s.items() if k not in('id','wa_grupo','pv_libres','pv_abierta')},'PUT');ok('un guardado viejo no lo borra',todo()['salidas'][0]['wa_grupo'],L)
    # --- quién lo ve
    ok('no sale en cupos','whatsapp' in g.evaluate("fetch('/api/cupos').then(r=>r.text())").lower(),False);ok('no sale en la web',L[:26] in g.evaluate("fetch('/').then(r=>r.text())"),False)
    ok('sin pagar no lo ve','grupo' in api('/api/estado',{'codigo':'SER-AAAA3','telefono':'8095550100'}),False);ok('sin pagar no puede marcar',api('/api/grupo',{'van':[True]*3,'codigo':'SER-AAAA3','telefono':'8095550100'})['s'],409);ok('otro teléfono no',api('/api/grupo',{'codigo':'SER-AAAA3','telefono':'8095550999'})['s'],404)
    # --- el cliente
    a=nueva();a.goto(B+'/?reserva=SER-AAAA3');a.wait_for_timeout(900);a.fill('#y-t','8095550100');a.click('#y-b');a.wait_for_timeout(800);ok('antes de pagar no hay grupo',a.is_visible('#pg-g'),False)
    a.set_input_files('#pg-f','/tmp/c.jpg');a.wait_for_timeout(700);a.click('#pg-e');a.wait_for_timeout(1200)
    ok('sale al subir el comprobante',(a.inner_text('#pg-t'),a.is_visible('#pg-g'),a.is_visible('#pg-s')),('Recibimos tu comprobante. Falta un paso',True,False));ok('lista de viajeros',a.locator('#pg-gl label').all_inner_texts(),['Yo','Acompa 0','Acompa 1']);ok('enlace correcto',a.get_attribute('#pg-gu','href'),L);ok('mensaje a acompañantes',L in unquote(a.get_attribute('#pg-gc','href')))
    a.locator('#pag').screenshot(path='/tmp/gr1.png')
    a.goto(B+'/');a.wait_for_timeout(1000);ok('si vuelve, sigue pendiente',a.is_visible('#pg-g'));q=a.context.new_page();q.goto(B+'/');q.wait_for_timeout(700);ok('aviso arriba','grupo de WhatsApp' in q.inner_text('#pend'));q.close()
    with a.expect_popup() as z:a.click('#pg-gu')
    z.value.close();a.check('#pg-gl [data-g="0"]');a.wait_for_timeout(500);ok('con uno solo no termina',(a.is_visible('#pg-gl'),una('ser-aaaa3').get('wa_t'),una('ser-aaaa3')['wa_f']),(True,None,['Acompa 0','Acompa 1']))
    a.goto(B+'/');a.wait_for_timeout(1000);ok('recuerda quién entró',(a.inner_text('#pg-gt'),a.is_checked('#pg-gl [data-g="0"]'),a.is_checked('#pg-gl [data-g="1"]')),('Falta que entren los que viajan contigo',True,False));a.locator('#pag').screenshot(path='/tmp/gr4.png')
    ok('casillas cuadradas y con su marca',a.evaluate("(()=>{const c=document.querySelector('#pg-gl input'),r=c.getBoundingClientRect();return[Math.round(r.width)===Math.round(r.height),getComputedStyle(c).appearance]})()"),[True,'auto'])
    g.reload();g.wait_for_timeout(900);x=g.locator('#grus .rec',has_text='Ana Prueba');ok('panel dice quién falta','Faltan 2 personas' in x.inner_text() and 'Acompa 0, Acompa 1' in x.inner_text());print(unquote(x.locator('a').get_attribute('href').split('text=')[1]))
    ok('lista equivocada',api('/api/grupo',{'codigo':'SER-AAAA3','telefono':'8095550100','van':[True]})['s'],409)
    a.check('#pg-gl [data-g="1"]');a.wait_for_timeout(500);a.check('#pg-gl [data-g="2"]');a.wait_for_timeout(700);ok('termina',(a.inner_text('#pg-t'),a.is_visible('#pg-gy'),a.is_visible('#pg-s'),a.inner_text('#pg-gu')),('Recibimos tu comprobante',False,True,'Abrir el grupo'));ok('queda anotado',bool(una('ser-aaaa3').get('wa_t')));a.locator('#pag').screenshot(path='/tmp/gr2.png')
    api('/api/panel/reservas/ser-aaaa3',{'nota':'x'},'PATCH');ok('editar no lo borra',bool(una('ser-aaaa3').get('wa_t')))
    api('/api/panel/reservas/ser-aaaa3',{'personas':4,'acompanantes':'Acompa 0\nAcompa 1\nNueva Persona'},'PATCH');ok('si se agrega alguien, solo falta esa persona',(una('ser-aaaa3').get('wa_t'),una('ser-aaaa3')['wa_f']),(None,['Nueva Persona']));api('/api/panel/reservas/ser-aaaa3',{'personas':3,'acompanantes':'Acompa 0\nAcompa 1','wa_t':'2026-12-30'},'PATCH')
    pide('SER-CCCC3','8095550102',2,acompanantes=[{'n':'Bebo Niño','e':5}]);api('/api/panel/reservas/ser-cccc3',{'estado':'confirmada'},'PATCH');ok('los niños no cuentan',una('ser-cccc3')['wa_f'],['Ana Prueba']);api('/api/panel/reservas/ser-cccc3',{'estado':'cancelada'},'PATCH')
    # --- confirmada con balance: puede pagar aunque le falte el grupo
    pide('SER-BBBB3','8095550101');api('/api/panel/reservas/ser-bbbb3',{'estado':'confirmada','abonado':1000},'PATCH');a=nueva();a.goto(B+'/?reserva=SER-BBBB3');a.wait_for_timeout(900);a.fill('#y-t','8095550101');a.click('#y-b');a.wait_for_timeout(800);ok('confirmada: grupo y pago a la vez',(a.inner_text('#pg-t'),a.is_visible('#pg-g'),a.is_visible('#pg-p'),a.is_visible('#pg-gc')),('Tu cupo está confirmado. Falta un paso',True,True,False));ok('quien va solo no puede saltarlo',(a.is_disabled('#pg-gy'),a.is_visible('#pg-gl')),(True,False))
    # --- el panel
    g.reload();g.wait_for_timeout(900);t=g.inner_text('#s-gru');ok('lista de los que faltan',('Ana Prueba' in t,g.locator('#grus .rec').count()),(True,3));ok('el enlace va en el mensaje',L in unquote(g.locator('#grus .rec',has_text='Ana Prueba').locator('a').get_attribute('href')));g.screenshot(path='/tmp/gr3.png',full_page=True)
    g.click('[data-av=ser-bbbb3]');ok('va en el aviso de pago',L in g.input_value('#w-msg'));g.click('#w-no');g.click('[data-gru=ser-bbbb3]');g.wait_for_timeout(700);ok('Ya está lo quita',g.locator('#grus .rec').count(),2);ok('ancho panel',g.evaluate('document.documentElement.scrollWidth-innerWidth'),0)
    api('/api/panel/reservas/ser-bbbb3',{'estado':'cancelada'},'PATCH');ok('cancelada no lo ve','grupo' in api('/api/estado',{'codigo':'SER-BBBB3','telefono':'8095550101'}),False)
    for w in(320,1366):a=nueva(w,800);a.goto(B+'/?reserva=SER-AAAA3');a.wait_for_timeout(700);a.fill('#y-t','8095550100');a.click('#y-b');a.wait_for_timeout(700);ok(f'ancho {w}',a.evaluate('document.documentElement.scrollWidth<=innerWidth'))
