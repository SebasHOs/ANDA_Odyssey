"""Exporta el Piso Pilot v4 y sus colisiones junto a este archivo. Requiere Pillow y NumPy.

Uso: python src/assets/pilot/render.py  (escribe piso.webp y piso.json en esta carpeta)."""
import json, math, random
from pathlib import Path
import numpy as np
from PIL import Image, ImageDraw, ImageFont, ImageFilter
S=6.6
SEED=5
random.seed(SEED)
# ================= GEOMETRIA (pixeles del croquis) =================
OUT=(2.8,3.0,168.2,560.0)                      # contorno del edificio (paredes exteriores)
X0,Y0,X1,Y1=OUT
ZONES={  # nombre: (x0,y0,x1,y1, etiqueta)  -- lineas amarillas
 'paqueteria':(5,3,70,45,['PAQUETERÍA']), 'z2':(82,3,139,51,None), 'strip':(5,63,139,77,None),
 'smting':(20,79,69,124,['SMT INGENIERÍA']), 'rd':(71,77,137,124,['R&D']),
 'dataio':(5,137,40,166,['DATA IO']), 'ar1':(40,137,71,166,['A&R']), 'fa':(5,166,71,199,['FA SERVICIOS']), 'pa':(5,199,71,229,['PA SERVICIOS']),
 'test':(82,136,152,184,['TEST']), 'final':(82,190,152,229,['FINAL ASSEMBLY']),
 'servicios':(6,237,71,308,['SERVICIOS']), 'selectiva':(82,236,153,308,['SELECTIVA']),
 'ar2':(5,314,44,369,['A&R']), 'warroom':(145,314,168,424,['WAR ROOM']),
 'warehouse':(3,369,45,481,['WAREHOUSE','ELECTRÓNICOS']), 'mant':(3,481,45,540,['MANTENIMIENTO'])}
CENTER=[(53,314),(134,314),(134,499),(130,503),(127,508),(127,551),(53,551)]   # zona central sin nombre (lineas SMT)
WALLS0=[('h',OUT[0],OUT[2],OUT[1]),('v',OUT[2],OUT[1],OUT[3]),('h',OUT[0],OUT[2],OUT[3]),('v',OUT[0],3.0,77),('v',OUT[0],87,545),
        ('h',OUT[0],140,77),('v',71,77,124),('v',137,77,124),('h',71,137,124),
        ('h',OUT[0],45,369),('h',OUT[0],45,481),('h',OUT[0],45,540),('v',45,369,540),('v',135,453,499),
        ('h',131,OUT[2],513),('v',131,513,OUT[3])]
DOORS=[('v',427,440,OUT[2]),('h',102,116,124),('v',381,395,45),('h',18,32,540),('h',151,165,513)]   # lineas rojas: (tipo, inicio, fin, linea) en px del croquis
RAIL=[(151,425),(151,443),(143,443),(143,501)]                 # barandal metal+vidrio (linea verde)
SPAWN=(154.8,542.1)                                            # pies del jugador (posicion del texto "Spawn" en su boceto)
# ---- bocetos de detalle por zona (coordenadas en pixeles de cada boceto; 'frame' = recuadro de la zona en el boceto)
# gris = modulo de maquina, amarillo = mesa, morado = elemento con nombre, verde = escalera, negro = pared, rojo = puerta
SKETCHES={
 'selectiva':dict(frame=(24,82,517,575),label_y=None,
   mods=[((68,166,122,311),'tower'),((65,311,180,523),'selectiva'),((342,150,417,260),'small'),((335,346,450,533),'selectiva')]),
 'final':dict(frame=(0,0,485,328),label_y=0.47,
   mods=[((17,11,169,76),'bench_test'),((187,9,274,76),'cab'),((285,10,467,77),'assembly'),((16,250,112,317),'small'),((145,250,476,317),'assembly')]),
}
SPAWN_SKETCH=dict(frame=(13,13,514,514),   # escalera en L: tramo vertical pegado a la pared izquierda, giro y tramo corto sobre la pared inferior
   flight_v=(30,15,152,392), winder=(30,392,152,495), flight_h=(152,392,300,495))
# ================= CONFIG de arte (no viene del croquis) =================
NPCS=[('lyra',76.5,226),('dante',160,198),('atlas',160,470)]; PLAYER='nova'
# Juego: los cinco personajes del martes (Super Powers 1 a 5, un set de siete preguntas cada uno) desde la
# escalera hacia el noroeste, y los tres secretos del piso (src/challenges/eggs/catalog.js, floor 'pilot').
NPC_SPOTS=[(159,472),(156,338),(112,270),(72,186),(40,56)]
EGG_SPOTS=[(33,532),(76.5,526),(95,118)]   # patito (Mantenimiento), robot (SMT), placa (R&D)
EXTINGUISHERS=[(76,18,True),(12,92,True),(76.5,138.5,True),(165,150,False),(165,262,False),(164.5,410,False)]   # (x, y, letrero en muro al norte)
def cut_walls(walls,doors):
    out=[]
    for w in walls:
        pieces=[(w[1],w[2])] if w[0]=='h' else [(w[2],w[3])]
        for dd in doors:
            if dd[0]!=w[0]: continue
            if w[0]=='h' and abs(dd[3]-w[3])<2.5: a,b=dd[1],dd[2]
            elif w[0]=='v' and abs(dd[3]-w[1])<2.5: a,b=dd[1],dd[2]
            else: continue
            new=[]
            for p0,p1 in pieces:
                if b<=p0 or a>=p1: new.append((p0,p1)); continue
                if a>p0: new.append((p0,a))
                if b<p1: new.append((b,p1))
            pieces=new
        for p0,p1 in pieces:
            if p1-p0>1: out.append(('h',p0,p1,w[3]) if w[0]=='h' else ('v',w[1],p0,p1))
    return out
WALLS=cut_walls(WALLS0,DOORS)
OX=34; W=int(OX+(X1-X0)*S+OX)+2; H=int(OX+(Y1-Y0)*S+OX)+2
def PX(x): return int(OX+(x-X0)*S)
def PY(y): return int(OX+(y-Y0)*S)
def P(x0,y0,x1,y1): return PX(x0),PY(y0),PX(x1),PY(y1)
img=Image.new('RGBA',(W,H),(10,19,48,255)); d=ImageDraw.Draw(img)
# lineas SMT dentro de la zona central (cadena de 932 px de alto; tuberias N2 a los lados)
_cw=120/S; _x0=53+(31+32)/S; _y0=314+150/S
SMT1=(_x0,_y0,_x0+_cw,_y0+932/S); SMT2=(SMT1[2]+150/S,_y0,SMT1[2]+150/S+_cw,_y0+932/S)

NAVY=(10,19,48); B1=(47,123,234); B2=(31,79,176); B3=(16,44,120); CYAN=(96,208,255)
WH=(246,249,254); W2=(224,233,246); W3=(198,212,234); LB=(150,190,245); MID=(92,140,214); STEEL=(150,168,196)
WHP=(240,246,254); YEL=(250,206,40); ORG=(255,140,40); PIPE_SH=(150,176,220)
FB=next((str(p) for p in (Path('C:/Windows/Fonts/arialbd.ttf'),Path('/usr/share/fonts/truetype/dejavu/DejaVuSans-Bold.ttf')) if p.exists()),'DejaVuSans.ttf')
def font(s): return ImageFont.truetype(FB,s)
GL=[]   # fuentes de luz propias (pantallas, torres)
def R(x0,y0,x1,y1,fill,ol=NAVY,w=3):
    d.rectangle([x0,y0,x1,y1],fill=ol); d.rectangle([x0+w,y0+w,x1-w,y1-w],fill=fill)
def HL(x0,y0,x1,y1,c,w=3):
    d.line([(x0+w,y0+w),(x1-w,y0+w)],fill=c,width=2); d.line([(x0+w,y0+w),(x0+w,y1-w)],fill=c,width=2)
def overlay(fn):
    o=Image.new('RGBA',(W,H),(0,0,0,0)); fn(ImageDraw.Draw(o)); img.alpha_composite(o)
def glass(x0,y0,x1,y1,a=70):
    def f(g):
        g.rectangle([x0,y0,x1,y1],fill=(120,205,255,a))
        for k in range(0,max(1,int(x1-x0)),60):
            g.polygon([(x0+k+10,y1),(x0+k+34,y1),(x0+k+70,y0),(x0+k+46,y0)],fill=(255,255,255,45))
    overlay(f)
def led(x,y,c=CYAN): d.rectangle([x,y,x+3,y+3],fill=c)
def monitor(x,y,w=48,h=32,scr=(80,160,255)):
    R(x,y,x+w,y+h,(26,34,56),NAVY,2); d.rectangle([x+4,y+4,x+w-4,y+h-4],fill=scr)
    d.polygon([(x+6,y+h-6),(x+20,y+4),(x+30,y+4),(x+16,y+h-6)],fill=tuple(min(255,c+60) for c in scr))
    d.rectangle([x+w//2-4,y+h,x+w//2+4,y+h+6],fill=(26,34,56)); d.rectangle([x+w//2-13,y+h+5,x+w//2+13,y+h+9],fill=(40,50,76))
    GL.append((x+w//2,y+h//2,'scr'))
def screen_panel(x,y,w=40,h=26):
    R(x,y,x+w,y+h,(20,30,60),NAVY,2); d.rectangle([x+4,y+4,x+w-4,y+h-4],fill=(70,170,255))
    for i in range(3): d.line([(x+6,y+8+i*5),(x+w-8-i*4,y+8+i*5)],fill=B3,width=1)
    GL.append((x+w//2,y+h//2,'scr'))
def pcb(x,y,w=34,h=18):
    R(x,y,x+w,y+h,(40,92,176),B3,2)
    for i in range(3): d.rectangle([x+5+i*9,y+4,x+9+i*9,y+8],fill=WH)
    d.rectangle([x+w-12,y+h-8,x+w-5,y+h-4],fill=NAVY)
def crate(x,y,w,h):
    R(x,y,x+w,y+h,LB,B3,3); HL(x,y,x+w,y+h,WH,3); d.rectangle([x+w//2-4,y+3,x+w//2+4,y+h-3],fill=WH); d.rectangle([x+w-22,y+h-16,x+w-8,y+h-8],fill=WH)
def stack(x,y):
    d.rectangle([x+3,y+22,x+5,y+30],fill=NAVY)
    for i,c in enumerate([B1,CYAN,WH]): R(x,y+i*7,x+8,y+i*7+7,c,NAVY,1)
    GL.append((x+4,y+10,'stk'))
def soft_shadows(rects,dx=9,dy=12,alpha=85,blur=4):
    o=Image.new('RGBA',(W,H),(0,0,0,0)); g=ImageDraw.Draw(o)
    for x0,y0,x1,y1 in rects: g.rectangle([x0+dx,y0+dy,x1+dx,y1+dy],fill=(10,19,48,alpha))
    img.alpha_composite(o.filter(ImageFilter.GaussianBlur(blur)))
def tiles(x0,y0,x1,y1,base,line,hi,step=46):
    d.rectangle([x0,y0,x1,y1],fill=base)
    for x in range(x0,x1,step): d.line([(x,y0),(x,y1)],fill=line,width=2); d.line([(x+2,y0),(x+2,y1)],fill=hi,width=1)
    for y in range(y0,y1,step): d.line([(x0,y),(x1,y)],fill=line,width=2); d.line([(x0,y+2),(x1,y+2)],fill=hi,width=1)
def tiled_rect(x0,y0,x1,y1,base,line,hi):
    t=Image.new('RGBA',(x1-x0+1,y1-y0+1),base+(255,)); g=ImageDraw.Draw(t)
    for x in range(0,x1-x0,46): g.line([(x,0),(x,y1-y0)],fill=line,width=2); g.line([(x+2,0),(x+2,y1-y0)],fill=hi,width=1)
    for y in range(0,y1-y0,46): g.line([(0,y),(x1-x0,y)],fill=line,width=2); g.line([(0,y+2),(x1-x0,y+2)],fill=hi,width=1)
    img.paste(t,(x0,y0))
# ---------- paredes de tablaroca (solo donde lo marca el croquis)
def wrect(x0,y0,x1,y1):
    d.rectangle([x0,y0,x1,y1],fill=NAVY)
    if x1-x0>y1-y0: d.rectangle([x0,y0+2,x1,y1-2],fill=(226,236,252)); d.line([(x0,(y0+y1)//2),(x1,(y0+y1)//2)],fill=B1,width=2)
    else: d.rectangle([x0+2,y0,x1-2,y1],fill=(226,236,252)); d.line([((x0+x1)//2,y0),((x0+x1)//2,y1)],fill=B1,width=2)
def wall_rect(w,th=10):
    if w[0]=='v': return PX(w[1])-th//2,PY(w[2])-th//2,PX(w[1])+th//2,PY(w[3])+th//2
    return PX(w[1])-th//2,PY(w[3])-th//2,PX(w[2])+th//2,PY(w[3])+th//2
# ---------- puerta corrediza de cristal (un solo modelo)
def door_model(L,T=46):
    w=L; im=Image.new('RGBA',(w,T),(0,0,0,0)); g=ImageDraw.Draw(im)
    g.rectangle([0,0,w-1,T-1],fill=(232,240,252,255))
    for x0 in (0,w-8): g.rectangle([x0,0,x0+7,T-1],fill=NAVY); g.rectangle([x0+2,2,x0+5,T-3],fill=STEEL); g.rectangle([x0+2,2,x0+3,T-3],fill=(230,238,250))
    g.rectangle([8,0,w-9,11],fill=NAVY); g.rectangle([8,2,w-9,10],fill=(214,226,246)); g.rectangle([8,2,w-9,4],fill=WH)
    g.rectangle([w//2-10,4,w//2+10,9],fill=NAVY); g.rectangle([w//2-7,5,w//2+7,8],fill=CYAN)
    pw=(w-16)//2
    for i,px0 in enumerate((8,8+pw)):
        px1=px0+pw-1; yy0=14 if i==0 else 17; yy1=T-9
        g.rectangle([px0,yy0,px1,yy1],fill=NAVY); g.rectangle([px0+1,yy0+1,px1-1,yy1-1],fill=(205,220,244))
        g.rectangle([px0+3,yy0+3,px1-3,yy1-3],fill=(80,185,255)); g.rectangle([px0+3,yy0+3,px1-3,yy0+8],fill=(170,226,255)); g.rectangle([px0+3,yy1-9,px1-3,yy1-3],fill=(50,140,235))
        for k in range(0,pw,22): g.polygon([(px0+3+k,yy1-3),(px0+13+k,yy1-3),(px0+36+k,yy0+3),(px0+26+k,yy0+3)],fill=(255,255,255,150))
        g.rectangle([px0+4,yy0+4,px1-4,yy1-4],outline=(60,130,220),width=1)
        hx=px1-6 if i==0 else px0+5; g.rectangle([hx-1,yy0+6,hx+1,max(yy0+7,yy1-6)],fill=NAVY)
    g.rectangle([8,T-8,w-9,T-4],fill=(120,140,176)); g.rectangle([8,T-7,w-9,T-5],fill=CYAN)
    for sx in (-1,1):
        cx_=w//2+sx*22; g.polygon([(cx_-sx*5,T-20),(cx_+sx*5,T-20),(cx_+sx*5,T-26)],fill=WH) if False else None
    ccx=w//2; 
    for sx in (-1,1): g.polygon([(ccx+sx*30,T-19),(ccx+sx*38,T-19),(ccx+sx*34,T-23)],fill=WH) if False else None
    return im
def place_door(kind,a,b,c):
    if kind=='h':
        x0,x1,y=PX(a),PX(b),PY(c); m=door_model(x1-x0); img.alpha_composite(m,(x0,y-23))
    else:
        x,y0,y1=PX(c),PY(a),PY(b); m=door_model(y1-y0).rotate(90,expand=True); img.alpha_composite(m,(x-23,y0))
# ---------- mobiliario
def table(x0,y0,x1,y1):     # cubierta de metal blanco cepillado con canto biselado
    R(x0,y0,x1,y1,(232,238,248),NAVY,3)
    for yy in range(y0+5,y1-4,3): d.line([(x0+5,yy),(x1-5,yy)],fill=(222,230,243) if (yy//3)%2 else (240,245,252),width=1)
    d.rectangle([x0+3,y0+3,x1-3,y0+5],fill=WH); d.rectangle([x0+3,y0+3,x0+5,y1-3],fill=WH)
    d.rectangle([x1-6,y0+4,x1-4,y1-4],fill=(186,198,220))
    if y1-y0>14: d.rectangle([x0+5,y1-8,x1-5,y1-5],fill=LB)
    for lx,ly in [(x0+2,y0+2),(x1-8,y0+2),(x0+2,y1-8),(x1-8,y1-8)]: d.rectangle([lx,ly,lx+5,ly+5],fill=STEEL,outline=NAVY)
def fan(cx,cy,r=12):
    d.ellipse([cx-r,cy-r,cx+r,cy+r],fill=(40,66,110),outline=NAVY,width=2)
    for a in range(4):
        t=a*math.pi/2+0.5
        d.polygon([(cx,cy),(cx+r*0.85*math.cos(t-0.4),cy+r*0.85*math.sin(t-0.4)),(cx+r*0.85*math.cos(t+0.4),cy+r*0.85*math.sin(t+0.4))],fill=CYAN)
def pallet(x0,y0,x1,y1):
    R(x0,y0,x1,y1,(190,206,232),NAVY,3)
    for i in range(1,4): d.line([(x0+3,y0+i*(y1-y0)//4),(x1-3,y0+i*(y1-y0)//4)],fill=(120,142,184),width=2)
    d.rectangle([x0,y0,x1,y0+3],fill=WH)
def pallet_stack(x0,y0,x1,y1):
    pallet(x0,y1-20,x1,y1); w=x1-x0; hh=y1-y0-22
    crate(x0+4,y0+4,w//2-5,hh//2-2); crate(x0+w//2+1,y0+4,w//2-5,hh//2-2); crate(x0+4,y0+hh//2+4,w//2-5,hh//2-2); crate(x0+w//2+1,y0+hh//2+4,w//2-5,hh//2-2)
    def f(g):
        g.rectangle([x0,y0,x1,y1-18],fill=(255,255,255,40))
    overlay(f)
def cart(x0,y0,x1,y1):
    for wx,wy in [(x0-5,y0-4),(x1-3,y0-4),(x0-5,y1-6),(x1-3,y1-6)]: R(wx,wy,wx+8,wy+10,(30,36,52),NAVY,1)
    R(x0,y0,x1,y1,(206,220,242),NAVY,3); HL(x0,y0,x1,y1,WH,3); d.rectangle([x0,y0,x1,y0+6],fill=STEEL)
    for i in range((x1-x0-12)//14):
        for j in range((y1-y0-22)//16):
            c=[WH,LB,CYAN,W2][(i+j)%4]; d.rectangle([x0+7+i*14,y0+12+j*16,x0+17+i*14,y0+24+j*16],fill=c,outline=B3,width=1)
    d.line([(x0+6,y1-5),(x1-6,y1-5)],fill=NAVY,width=4)
def rack(x,y,w,h):
    R(x,y,x+w,y+h,(60,76,110),NAVY,3); rows=3; rh=(h-10)//rows
    for r in range(rows):
        yy=y+6+r*rh; d.rectangle([x+6,yy+rh-9,x+w-6,yy+rh-4],fill=W3); xx=x+10
        while xx<x+w-30:
            c=random.choice([WH,CYAN,LB,B1,W2]); bw=random.choice([18,22,26]); d.rectangle([xx,yy+4,xx+bw,yy+rh-10],fill=c,outline=NAVY,width=2); xx+=bw+6
def elec_panel(x0,y0,x1,y1):
    R(x0,y0,x1,y1,(206,218,238),NAVY,3); HL(x0,y0,x1,y1,WH,3)
    midx=(x0+x1)//2; d.line([(midx,y0+4),(midx,y1-4)],fill=(120,140,176),width=2)
    for k in range(5): d.rectangle([x0+6,y0+34+k*12,x0+(x1-x0)//2-6,y0+40+k*12],fill=(40,66,110))
    cx=x0+(x1-x0)//4+2; cy=y0+16
    d.polygon([(cx,cy-9),(cx-10,cy+8),(cx+10,cy+8)],fill=B1,outline=NAVY); d.polygon([(cx+1,cy-3),(cx-3,cy+3),(cx,cy+3),(cx-1,cy+7),(cx+4,cy+1),(cx+1,cy+1)],fill=WH)
    for k in range(4): led(midx+8+(k%2)*10,y0+14+(k//2)*10,[WH,CYAN,B1,WH][k])
def extinguisher(cx,by,sign=True):
    sh=Image.new('RGBA',(W,H),(0,0,0,0)); g=ImageDraw.Draw(sh); g.ellipse([cx-18,by-4,cx+22,by+8],fill=(0,0,0,80)); img.alpha_composite(sh)
    for k in range(5): d.rectangle([cx-24+k*10,by+6,cx-18+k*10,by+14],fill=B2 if k%2==0 else WH)
    d.rectangle([cx-24,by+6,cx+24,by+14],outline=NAVY,width=2)
    d.rounded_rectangle([cx-11,by-52,cx+11,by-2],radius=6,fill=NAVY); d.rounded_rectangle([cx-9,by-50,cx+9,by-4],radius=5,fill=WH)
    d.rectangle([cx-9,by-36,cx+9,by-18],fill=B1); d.polygon([(cx,by-34),(cx-4,by-24),(cx+4,by-24)],fill=WH)
    d.rectangle([cx-9,by-50,cx-5,by-4],fill=(255,255,255)); d.rectangle([cx+5,by-50,cx+9,by-4],fill=PIPE_SH)
    d.rectangle([cx-5,by-60,cx+5,by-52],fill=NAVY); d.rectangle([cx-3,by-60,cx+3,by-53],fill=STEEL)
    d.polygon([(cx-12,by-64),(cx+10,by-64),(cx+6,by-58),(cx-8,by-58)],fill=NAVY); d.line([(cx-9,by-62),(cx+7,by-62)],fill=B1,width=2)
    d.ellipse([cx+6,by-60,cx+14,by-52],fill=WH,outline=NAVY,width=2)
    d.line([(cx+10,by-54),(cx+17,by-44),(cx+15,by-30),(cx+9,by-24)],fill=NAVY,width=3); d.line([(cx+10,by-54),(cx+16,by-44),(cx+14,by-30),(cx+9,by-24)],fill=CYAN,width=1)
    if not sign: return
    R(cx-14,by-96,cx+14,by-70,WH,B2,3); d.rounded_rectangle([cx-4,by-90,cx+4,by-76],radius=3,fill=B1); d.rectangle([cx-2,by-93,cx+2,by-90],fill=NAVY); d.line([(cx+4,by-88),(cx+9,by-83)],fill=NAVY,width=2)   # letrero pegado al muro
# ---------- tuberias de N2 y ducto (solo en las lineas)
def pipe_h(x0,x1,y,r=8,body=WHP,sh=PIPE_SH):
    d.rectangle([x0,y-r,x1,y+r],fill=NAVY); d.rectangle([x0,y-r+2,x1,y+r-2],fill=body)
    d.rectangle([x0,y+r//3,x1,y+r-2],fill=sh); d.rectangle([x0,y-r+3,x1,y-r+3+max(1,r//4)],fill=(255,255,255))
def pipe_v(x,y0,y1,r=8,body=WHP,sh=PIPE_SH):
    d.rectangle([x-r,y0,x+r,y1],fill=NAVY); d.rectangle([x-r+2,y0,x+r-2,y1],fill=body)
    d.rectangle([x+r//3,y0,x+r-2,y1],fill=sh); d.rectangle([x-r+3,y0,x-r+3+max(1,r//4),y1],fill=(255,255,255))
def valve(cx,cy,r=8):
    d.line([(cx,cy),(cx,cy+12)],fill=NAVY,width=3)
    d.ellipse([cx-r,cy-r,cx+r,cy+r],fill=NAVY); d.ellipse([cx-r+2,cy-r+2,cx+r-2,cy+r-2],fill=B1)
    d.line([(cx-r+2,cy),(cx+r-2,cy)],fill=WH,width=2); d.line([(cx,cy-r+2),(cx,cy+r-2)],fill=WH,width=2); d.ellipse([cx-3,cy-3,cx+3,cy+3],fill=NAVY)
def bracket_v(x,y,r=8): R(x-r-6,y-4,x+r+6,y+4,STEEL,NAVY,1)
def tag(cx,cy,txt,s=11):
    f=font(s); tw=int(d.textlength(txt,font=f)); R(cx-tw//2-5,cy-8,cx+tw//2+5,cy+8,(14,30,80),NAVY,1); d.text((cx-tw//2,cy-s//2-1),txt,font=f,fill=CYAN)
def tape(x0,y0,x1,y1):
    w,h=x1-x0,y1-y0; t=Image.new('RGB',(w,h),YEL); g=ImageDraw.Draw(t); s=max(h,8)
    for sx in range(-s,w,22): g.polygon([(sx,h),(sx+10,h),(sx+10+s,0),(sx+s,0)],fill=(20,22,30))
    img.paste(t,(x0,y0)); d.rectangle([x0,y0,x1,y1],outline=NAVY,width=2)
def cone(cx,cy):
    sh=Image.new('RGBA',(W,H),(0,0,0,0)); g=ImageDraw.Draw(sh); g.ellipse([cx-12,cy+6,cx+16,cy+16],fill=(0,0,0,90)); img.alpha_composite(sh)
    d.rectangle([cx-12,cy+8,cx+12,cy+13],fill=NAVY); d.rectangle([cx-10,cy+8,cx+10,cy+11],fill=(30,40,70))
    d.polygon([(cx-9,cy+9),(cx+9,cy+9),(cx+4,cy-14),(cx-4,cy-14)],fill=ORG,outline=NAVY)
    d.polygon([(cx-6,cy+1),(cx+6,cy+1),(cx+5,cy-5),(cx-5,cy-5)],fill=WH); d.line([(cx-3,cy-12),(cx-6,cy+7)],fill=(255,190,120),width=2)

# ================= MAQUINAS =================
def body(x0,y0,x1,y1):
    R(x0,y0,x1,y1,W2,NAVY,3); HL(x0,y0,x1,y1,WH,3); d.rectangle([x0+4,y0+4,x1-4,y0+9],fill=B1)
def m_bench(x0,y0,x1,y1,kind):
    R(x0,y0,x1,y1,W2,NAVY,3); HL(x0,y0,x1,y1,WH,3); w=x1-x0; h=y1-y0
    if kind=='packing':
        d.rectangle([x0+6,y1-8,x1-6,y1-5],fill=LB); crate(x0+8,y0+6,22,h-16); crate(x0+34,y0+8,18,h-20); crate(x0+56,y0+6,22,h-16)
        R(x1-26,y0+7,x1-8,y1-8,WH,NAVY,2); d.rectangle([x1-23,y0+10,x1-11,y0+14],fill=B1)
    elif kind=='test':
        ex=x1-34; R(x0+16,y0+6,ex,y1-6,(40,66,110),NAVY,2); glass(x0+18,y0+8,ex-2,y1-8)
        for k in range(3): pcb(x0+24+k*((ex-x0-70)//2),(y0+y1)//2-5,22,10)
        d.rectangle([x0+5,y0+5,x0+11,y1-5],fill=B1); screen_panel(ex+5,y0+6,24,h-12)
    else:
        n=max(2,(w-50)//20)
        for i in range(n):
            sx=x0+10+i*20; R(sx,y0+6,sx+16,y1-8,(40,66,110),NAVY,2); d.rectangle([sx+3,y0+12,sx+13,y0+16],fill=LB); led(sx+6,y1-14,[WH,CYAN,B1][i%3])
        monitor(x1-38,y0+6,28,18,(70,160,255))
def m_assembly(x0,y0,x1,y1):
    R(x0,y0,x1,y1,W2,NAVY,3); HL(x0,y0,x1,y1,WH,3); w=x1-x0; h=y1-y0
    d.rectangle([x0+4,y1-9,x1-4,y1-5],fill=(70,130,225)); nb=max(2,(w-24)//30)
    for i in range(nb):
        bx=x0+8+i*30; R(bx,y0+6,bx+24,y0+6+min(h-18,22),WH,B3,2); d.rectangle([bx+3,y0+10,bx+9,y0+14],fill=[LB,CYAN,B1][i%3]); d.rectangle([bx+15,y0+10,bx+21,y0+14],fill=[B1,LB,CYAN][i%3])
    if w>120:
        jx=x1-62; R(jx,y0+5,jx+52,y1-12,(214,226,246),NAVY,2); d.rectangle([jx+6,y0+9,jx+46,y1-16],fill=(28,52,110)); d.rectangle([jx+9,y0+12,jx+43,y1-19],fill=(70,150,250))
def m_cab(x0,y0,x1,y1):
    R(x0,y0,x1,y1,W2,NAVY,3); HL(x0,y0,x1,y1,WH,3); w=x1-x0; h=y1-y0; d.rectangle([x0+4,y0+4,x0+11,y1-4],fill=B1)
    n=max(1,(w-12)//30)
    for i in range(n):
        cx0=x0+16+i*((w-22)//n); R(cx0,y0+6,cx0+(w-22)//n-5,y1-6,(40,66,110),NAVY,2); glass(cx0+1,y0+7,cx0+(w-22)//n-6,y1-7,60)
        for k in range(3): led(cx0+5+k*8,y1-14,[WH,CYAN,B1][k])
def m_small(x0,y0,x1,y1):
    R(x0,y0,x1,y1,W2,NAVY,3); HL(x0,y0,x1,y1,WH,3); d.rectangle([x0+4,y0+4,x1-4,y0+9],fill=B1)
    R(x0+7,y0+14,x1-7,y1-14,(40,66,110),NAVY,2); glass(x0+9,y0+16,x1-9,y1-16); led(x0+8,y1-10,CYAN); led(x0+16,y1-10,WH); led(x0+24,y1-10,B1); stack(x1-18,y0-14)
def m_selectiva(x0,y0,x1,y1):
    R(x0,y0,x1,y1,W2,NAVY,4); HL(x0,y0,x1,y1,WH,4); d.rectangle([x0+6,y0+6,x1-6,y0+14],fill=B1); w=x1-x0; h=y1-y0
    cy1=y0+int(h*0.58); R(x0+14,y0+26,x1-14,cy1,(24,44,96),NAVY,3); glass(x0+16,y0+28,x1-16,cy1-2,60)
    d.rectangle([x0+22,y0+50,x1-22,y0+58],fill=W3); d.rectangle([(x0+x1)//2-6,y0+50,(x0+x1)//2+6,y0+86],fill=WH,outline=NAVY)
    R(x0+26,cy1-34,x1-26,cy1-12,(60,120,210),NAVY,2); d.rectangle([x0+32,cy1-28,x1-32,cy1-22],fill=CYAN)
    screen_panel(x0+16,cy1+18,min(64,w-32),38)
    for k in range(4): led(x0+20+k*12,y1-30,[WH,CYAN,B1,WH][k])
    for k in range(4): d.line([(x1-56,cy1+22+k*9),(x1-20,cy1+22+k*9)],fill=STEEL,width=3)
    stack(x1-22,y0-10)
def m_auto(x0,y0,x1,y1):
    body(x0,y0,x1,y1); w=x1-x0
    R(x0+10,y0+14,x1-96,y0+40,(60,90,170),NAVY,2); glass(x0+12,y0+16,x1-98,y0+38,80)
    d.rectangle([x0+30,y0+22,x1-118,y0+26],fill=(190,206,236)); d.rectangle([x0+w//2-30,y0+16,x0+w//2-22,y0+38],fill=(190,206,236))
    for i in range((w-120)//20):
        cx=x0+12+i*20; R(cx,y1-26,cx+17,y1-6,(60,160,255),NAVY,2); d.rectangle([cx+3,y1-22,cx+14,y1-18],fill=WH); d.ellipse([cx+5,y1-15,cx+12,y1-8],fill=(190,230,255),outline=NAVY)
    R(x1-86,y0+14,x1-8,y1-8,(206,218,238),NAVY,2); screen_panel(x1-80,y0+20,40,24)
    for i in range(3): led(x1-80+i*10,y1-22,[WH,CYAN,B1][i])
    for k in range(3): d.line([(x1-34,y0+22+k*9),(x1-16,y0+22+k*9)],fill=STEEL,width=3)
    stack(x1-24,y0-18)
def m_manual(x0,y0,x1,y1):
    R(x0+44,y0+6,x1,y1-2,W2,NAVY,3); HL(x0+44,y0+6,x1,y1-2,WH,3)
    d.rectangle([x0+54,y0+16,x1-8,y0+22],fill=(62,76,108)); d.rectangle([x0+54,y1-18,x1-8,y1-12],fill=(62,76,108))
    for x in range(x0+56,x1-10,12): d.line([(x,y0+16),(x,y1-12)],fill=(104,122,160),width=2)
    pcb(x0+66,y0+26,30,16); pcb(x0+116,y0+26,30,16)
    for xx in (x0+104,x0+140): R(xx,y1-15,xx+14,y1-6,LB,NAVY,1)
    R(x0+2,y0+2,x0+40,y1-2,W2,NAVY,3); HL(x0+2,y0+2,x0+40,y1-2,WH,3)
    screen_panel(x0+7,y0+9,26,20); d.rectangle([x0+8,y0+34,x0+34,y0+40],fill=LB)
    for i in range(3): led(x0+10+i*8,y1-10,[WH,CYAN,B1][i])
    stack(x0+16,y0-20)
def m_depan(x0,y0,x1,y1):
    body(x0,y0,x1,y1); R(x0+10,y0+16,x1-34,y1-8,(40,66,110),NAVY,2); glass(x0+12,y0+18,x1-36,y1-10)
    cx=(x0+x1-24)//2; d.ellipse([cx-14,y0+24,cx+14,y0+52],fill=(210,222,242),outline=NAVY,width=2)
    for a in range(0,360,45): d.line([(cx,y0+38),(cx+int(12*math.cos(math.radians(a))),y0+38+int(12*math.sin(math.radians(a))))],fill=(90,110,150),width=1)
    d.ellipse([cx-3,y0+35,cx+3,y0+41],fill=NAVY); pcb(x0+16,y1-20,26,12); screen_panel(x1-30,y0+14,22,18)
    for i in range(3): led(x1-30+i*7,y1-22,[WH,CYAN,B1][i])
    stack(x1-22,y0-18)
def m_wave(x0,y0,x1,y1):
    R(x0+2,y0+16,x0+132,y1-2,W2,NAVY,3); HL(x0+2,y0+16,x0+132,y1-2,WH,3); d.rectangle([x0+6,y0+20,x0+128,y0+25],fill=B1)
    for hx in (x0+10,x0+70):
        R(hx,y0+28,hx+54,y1-10,(40,70,120),NAVY,2); glass(hx+2,y0+30,hx+52,y1-12,100); d.line([(hx+8,y0+34),(hx+46,y0+34)],fill=WH,width=2); d.rectangle([hx+22,y1-24,hx+32,y1-14],fill=(255,160,80))
    d.rectangle([x0-10,y1-18,x0+4,y1-10],fill=(62,76,108)); d.rectangle([x0+130,y1-18,x0+144,y1-10],fill=(62,76,108))
    R(x0+148,y0+22,x1-2,y1-2,W2,NAVY,3); HL(x0+148,y0+22,x1-2,y1-2,WH,3); monitor(x0+154,y0+4,34,22,(70,170,255))
    d.ellipse([x1-34,y0+34,x1-14,y0+54],fill=(210,222,242),outline=NAVY,width=2); d.ellipse([x1-28,y0+40,x1-20,y0+48],fill=CYAN); d.line([(x1-24,y0+34),(x1-24,y0+22),(x1-12,y0+22)],fill=NAVY,width=3)
    stack(x0+112,y0-12)
def m_select(x0,y0,x1,y1):
    body(x0,y0,x1,y1); R(x0+10,y0+14,x1-38,y1-8,(40,66,110),NAVY,2); glass(x0+12,y0+16,x1-40,y1-10,80)
    cx=(x0+x1-28)//2; d.rectangle([cx-3,y0+18,cx+3,y0+40],fill=WH,outline=NAVY); d.ellipse([cx-5,y0+38,cx+5,y0+48],fill=(255,160,80)); pcb(cx-15,y1-22,30,12)
    d.line([(x0+10,(y0+y1)//2+6),(x1-38,(y0+y1)//2+6)],fill=(80,96,130),width=2); screen_panel(x1-34,y0+14,24,18)
    for i in range(3): led(x1-34+i*8,y1-22,[WH,CYAN,B1][i])
    stack(x1-14,y0-18)
def m_conf(x0,y0,x1,y1):
    R(x0+2,y0+6,x0+74,y1-2,W2,NAVY,3); HL(x0+2,y0+6,x0+74,y1-2,WH,3); d.rectangle([x0+6,y0+10,x0+70,y0+15],fill=B1)
    R(x0+8,y0+20,x0+68,y1-8,(24,44,96),NAVY,2)
    o=Image.new('RGBA',(W,H),(0,0,0,0)); g=ImageDraw.Draw(o); g.ellipse([x0+14,y0+26,x0+62,y1-12],fill=(110,225,255,170)); img.alpha_composite(o.filter(ImageFilter.GaussianBlur(5)))
    d.rectangle([x0+34,y0+22,x0+42,y0+40],fill=WH,outline=NAVY); d.line([(x0+38,y0+40),(x0+38,y0+48)],fill=CYAN,width=2); glass(x0+8,y0+20,x0+68,y1-8,50)
    R(x0+76,y0+14,x1-2,y1-2,(214,224,242),NAVY,3); HL(x0+76,y0+14,x1-2,y1-2,WH,3); d.rectangle([x0+80,y0+18,x1-6,y0+23],fill=B1)
    zw=(x1-x0-92)//3
    for i in range(3):
        zx=x0+82+i*zw; R(zx,y0+28,zx+zw-5,y1-8,(110,128,166),NAVY,2)
        for k in range(3): d.line([(zx+5,y0+34+k*8),(zx+zw-12,y0+34+k*8)],fill=(60,72,104),width=2)
    screen_panel(x0+8,y0-12,28,16); stack(x1-20,y0-14)
# ---- cadena SMT
lx0,lx1,mx0,mx1=PX(SMT1[0]),PX(SMT1[2]),PX(SMT2[0]),PX(SMT2[2]); LY0,LY1=PY(SMT1[1]),PY(SMT1[3])
HEIGHTS={'loader':60,'conv':22,'printer':86,'spi':86,'mounter':104,'reflow':210,'aoi':86,'unloader':60,'gap':86}
LINE1=['loader','conv','printer','conv','spi','conv','mounter','conv','reflow','conv','aoi','conv','aoi','conv','unloader']
LINE2=['loader','conv','printer','conv','gap','conv','mounter','conv','reflow','conv','gap','conv','aoi','conv','unloader']
def layout(seq):
    y=LY0; out=[]
    for k in seq: out.append((k,y,y+HEIGHTS[k])); y+=HEIGHTS[k]
    return out
L1=layout(LINE1); L2=layout(LINE2)
def vbody(x0,y0,x1,y1):
    R(x0,y0,x1,y1,W2,NAVY,3); HL(x0,y0,x1,y1,WH,3); d.rectangle([x0+5,y0+5,x1-5,y0+10],fill=B1)
def magazine(x0,y0,x1,y1):
    vbody(x0,y0,x1,y1); R(x0+10,y0+16,x0+70,y1-6,(214,224,242),NAVY,2)
    for i in range(5): d.rectangle([x0+14,y0+20+i*(y1-y0-34)//5,x0+66,y0+20+i*(y1-y0-34)//5+5],fill=(120,140,176))
    pcb(x0+20,y0+(y1-y0)//2-6,28,12); screen_panel(x1-44,y0+16,34,22); d.ellipse([x1-34,y1-24,x1-20,y1-10],fill=WH,outline=NAVY,width=2); d.ellipse([x1-30,y1-20,x1-24,y1-14],fill=B1); stack(x1-14,y0-6)
def dome(x0,y0,x1,y1,mon=False):
    vbody(x0,y0,x1,y1); R(x0+10,y0+16,x1-30,y1-12,(40,66,110),NAVY,2); glass(x0+12,y0+18,x1-32,y1-14,70)
    for k in range(5): d.line([(x0+16,y0+26+k*8),(x1-38,y0+26+k*8)],fill=(190,206,236),width=3)
    d.rectangle([x0+22,y1-24,x1-46,y1-18],fill=(150,170,210))
    if mon: monitor(x1-34,y0+14,26,20,(70,170,255))
    else: screen_panel(x1-28,y0+16,18,16)
    for i in range(3): led(x1-30+i*7,y1-18,[WH,CYAN,B1][i])
    stack(x1-12,y0-6)
def mounter(x0,y0,x1,y1):
    vbody(x0,y0,x1,y1); R(x0+10,y0+16,x1-10,y0+62,(110,180,255),NAVY,2); glass(x0+12,y0+18,x1-12,y0+60,60)
    d.rectangle([x0+14,y0+30,x1-14,y0+35],fill=(80,96,130)); d.rectangle([x0+50,y0+18,x0+58,y0+60],fill=(80,96,130)); d.rectangle([x0+46,y0+34,x0+62,y0+46],fill=B1,outline=NAVY)
    for i in range((x1-x0-20)//14): d.ellipse([x0+10+i*14,y0+68,x0+22+i*14,y0+80],fill=[WH,CYAN,LB,B1][i%4],outline=NAVY,width=2)
    for i in range((x1-x0-20)//14): R(x0+10+i*14,y0+82,x0+22+i*14,y1-8,(170,186,212),NAVY,1)
    stack(x1-14,y0-6)
def reflow(x0,y0,x1,y1):
    d.rectangle([x0,y0,x1,y1],fill=NAVY); d.rectangle([x0+3,y0+3,x1-3,y1-3],fill=(118,134,170)); HL(x0,y0,x1,y1,(190,206,232),3); d.rectangle([x0+5,y0+5,x1-5,y0+10],fill=B1)
    for cy in (y0+22,y0+70): d.ellipse([x0+22,cy-9,x0+40,cy+9],fill=(70,86,126),outline=NAVY,width=2); d.ellipse([x1-40,cy-9,x1-22,cy+9],fill=(70,86,126),outline=NAVY,width=2)
    nz=5; zh=(y1-y0-100)//nz
    for i in range(nz):
        zy=y0+92+i*zh; R(x0+10,zy,x1-10,zy+zh-5,(70,86,126),NAVY,2)
        for k in range(3): d.line([(x0+18,zy+9+k*8),(x1-44,zy+9+k*8)],fill=(40,50,80),width=2)
        d.text((x1-40,zy+8),str(150+i*25),font=font(11),fill=(150,225,255)); d.rectangle([x0+14,zy+zh-12,x0+20,zy+zh-8],fill=CYAN)
    fan(x0+24,y1-14,9); fan(x1-24,y1-14,9); stack(x1-14,y0-6)

# ---- acabado metalico gris (zocalo, riel superior y remaches) para todas las maquinas
MET=(138,148,166); MET2=(104,114,134); METH=(196,205,220)
def metal(x0,y0,x1,y1):
    if x1-x0<24 or y1-y0<12: return
    d.rectangle([x0+3,y1-7,x1-3,y1-3],fill=MET); d.rectangle([x0+3,y1-7,x1-3,y1-6],fill=METH); d.rectangle([x0+3,y1-4,x1-3,y1-3],fill=MET2)
    d.rectangle([x0+3,y0+2,x1-3,y0+3],fill=METH)
    for rx in (x0+7,x1-8):
        d.ellipse([rx-2,y1-6,rx+1,y1-3],fill=MET2)
    if y1-y0>50:
        d.rectangle([x0+2,y0+14,x0+4,y1-14],fill=MET); d.rectangle([x1-4,y0+14,x1-2,y1-14],fill=MET)
def _wrap(f):
    def g(x0,y0,x1,y1,*a):
        r=f(x0,y0,x1,y1,*a); metal(x0,y0,x1,y1); return r
    return g
for _n in ('m_bench','m_assembly','m_cab','m_small','m_selectiva','m_auto','m_manual','m_depan','m_wave','m_select','m_conf','magazine','dome','mounter','reflow'):
    globals()[_n]=_wrap(globals()[_n])
def conv(x0,y0,x1,y1):
    cx=(x0+x1)//2; a,b=cx-40,cx+40
    R(a,y0+2,b,y1-2,W2,NAVY,2); HL(a,y0+2,b,y1-2,WH,2)
    d.rectangle([a+6,y0+6,a+10,y1-6],fill=(62,76,108)); d.rectangle([b-10,y0+6,b-6,y1-6],fill=(62,76,108)); R(b-26,y0+4,b-14,y1-4,(40,66,110),NAVY,1)
def gap(x0,y0,x1,y1):
    crate(x0+6,y0+26,34,24); crate(x1-42,y0+34,34,24); crate(x0+10,y0+54,26,18)
KIND={'loader':magazine,'unloader':magazine,'printer':lambda a,b,c,e:dome(a,b,c,e,False),'spi':lambda a,b,c,e:dome(a,b,c,e,True),'aoi':lambda a,b,c,e:dome(a,b,c,e,True),
      'mounter':mounter,'reflow':reflow,'conv':conv,'gap':gap}
def line_shadow_rects(x0,x1,L):
    cx=(x0+x1)//2
    return [(x0,a,x1,b) for k,a,b in L if k not in ('conv','gap')]+[(cx-40,a,cx+40,b) for k,a,b in L if k=='conv']
def draw_line(x0,x1,L):
    cx=(x0+x1)//2; yA=L[0][1]-14; yB=L[-1][2]+14
    R(cx-16,yA,cx+16,yB,(62,76,108),NAVY,3)
    for y in range(yA+6,yB-4,13): d.line([(cx-11,y),(cx+11,y)],fill=(104,122,160),width=3)
    d.rectangle([cx-16,yA,cx-12,yB],fill=W3); d.rectangle([cx+12,yA,cx+16,yB],fill=W3)
    for k,a,b in L: KIND[k](x0,a,x1,b-(0 if k in('conv','gap') else 6))
    pcb(cx-17,yA-4,34,18)
# ---- escaleras del spawn (rediseno)



# ================= ESCENA =================
def wrect(x0,y0,x1,y1):   # (se redefine: paredes oscuras de panel blanco-azul)
    d.rectangle([x0,y0,x1,y1],fill=NAVY)
    if x1-x0>y1-y0: d.rectangle([x0,y0+2,x1,y1-2],fill=(226,236,252)); d.line([(x0,(y0+y1)//2),(x1,(y0+y1)//2)],fill=B1,width=2)
    else: d.rectangle([x0+2,y0,x1-2,y1],fill=(226,236,252)); d.line([((x0+x1)//2,y0),((x0+x1)//2,y1)],fill=B1,width=2)
for (a,b_,c_,e) in [(8,8,W-9,22),(8,H-23,W-9,H-9),(8,8,22,H-9),(W-23,8,W-9,H-9)]: d.rectangle([a,b_,c_,e],fill=B2)
tiles(PX(X0),PY(Y0),PX(X1),PY(Y1),W2,W3,WH)
d.rectangle([14,14,W-15,17],fill=CYAN); d.rectangle([14,H-18,W-15,H-15],fill=CYAN); d.rectangle([14,14,17,H-15],fill=CYAN); d.rectangle([W-18,14,W-15,H-15],fill=CYAN)
# suelos por recinto (los cerrados por paredes)
tiled_rect(*P(71,77,137,124),(190,214,244),(166,194,232),(214,230,250))
tiled_rect(*P(3,369,45,481),(238,244,254),W3,WH); tiled_rect(*P(3,481,45,540),(214,228,248),(186,206,238),WH)
tiled_rect(*P(131,513,OUT[2],OUT[3]),(150,186,240),(124,164,226),(176,206,246))
# ---- piso realista: cada loseta con un tono ligeramente distinto + desgaste suave en pasillos
_a=np.asarray(img).astype(np.float32); _rng=np.random.default_rng(SEED)
_fx0,_fy0,_fx1,_fy1=PX(X0),PY(Y0),PX(X1),PY(Y1)
for ty in range(_fy0,_fy1,46):
    for tx in range(_fx0,_fx1,46):
        _a[ty:ty+46,tx:tx+46,:3]*=1+_rng.normal(0,0.011)
_lo=Image.fromarray((_rng.random((H//60+2,W//60+2))*255).astype(np.uint8)).resize((W,H),Image.BICUBIC).filter(ImageFilter.GaussianBlur(30))
_a[...,:3]*=(0.985+0.03*np.asarray(_lo)[...,None]/255)
img=Image.fromarray(np.clip(_a,0,255).astype(np.uint8)); d=ImageDraw.Draw(img)
# ---- zonas (lineas amarillas del croquis) -> marcas de piso
ZC=(47,123,234)
def zone_mark(pts):
    pp=[(PX(x),PY(y)) for x,y in pts]
    o=Image.new('RGBA',(W,H),(0,0,0,0)); g=ImageDraw.Draw(o); g.polygon(pp,fill=ZC+(22,)); img.alpha_composite(o)
    for (a,b_) in zip(pp,pp[1:]+pp[:1]):
        L=math.hypot(b_[0]-a[0],b_[1]-a[1]); n=max(1,int(L//34))
        for k in range(n):
            t0=k/n; t1=(k+0.65)/n
            d.line([(a[0]+(b_[0]-a[0])*t0,a[1]+(b_[1]-a[1])*t0),(a[0]+(b_[0]-a[0])*t1,a[1]+(b_[1]-a[1])*t1)],fill=ZC,width=4)
def rpts(b_): return [(b_[0],b_[1]),(b_[2],b_[1]),(b_[2],b_[3]),(b_[0],b_[3])]
for k,v in ZONES.items():
    if k=='rd': continue
    zone_mark(rpts(v[:4]))
zone_mark(CENTER)
# ---- plan de objetos (relativo a cada zona, en px de lienzo)
PLAN=[]
def put(fn,z,dx,dy,w,h,*a):
    b_=ZONES[z]; x0=PX(b_[0])+dx; y0=PY(b_[1])+dy; PLAN.append((fn,(x0,y0,x0+w,y0+h),a))
def rackf(x0,y0,x1,y1): rack(x0,y0,x1-x0,y1-y0)
def tank(x0,y0,x1,y1):
    w=x1-x0; cx=(x0+x1)//2
    d.ellipse([x0,y1-22,x1,y1+6],fill=NAVY); R(x0,y0+14,x1,y1-6,W2,NAVY,3); HL(x0,y0+14,x1,y1-6,WH,3)
    d.ellipse([x0,y0,x1,y0+28],fill=(214,226,246),outline=NAVY,width=3); d.rectangle([x0+5,y0+40,x1-5,y0+46],fill=B1); d.rectangle([x0+5,y1-34,x1-5,y1-28],fill=(138,148,166))
    d.ellipse([cx-13,y0+58,cx+13,y0+84],fill=WH,outline=NAVY,width=3); d.line([(cx,y0+71),(cx+7,y0+63)],fill=(255,140,40),width=3)
    d.rectangle([cx-6,y0-12,cx+6,y0+4],fill=(138,148,166),outline=NAVY)
# Paqueteria
put(m_bench,'paqueteria',20,60,183,56,'packing'); put(m_bench,'paqueteria',226,60,183,56,'packing')
put(pallet_stack,'paqueteria',24,128,110,130); put(cart,'paqueteria',170,130,100,130); put(pallet_stack,'paqueteria',290,128,110,130)
# zona 2 (sin nombre): maquinas de la referencia
put(m_conf,'z2',20,40,209,71); put(m_select,'z2',245,40,119,71); put(m_manual,'z2',20,150,193,71); put(cart,'z2',250,150,100,130)
# franja de pasillo (sin nombre)
put(m_auto,'strip',10,6,321,70); put(m_wave,'strip',365,6,209,70); put(m_depan,'strip',620,6,119,70)
# SMT ingenieria
put(m_small,'smting',20,66,83,83); put(m_small,'smting',115,66,83,83); put(m_cab,'smting',208,66,102,71); put(table,'smting',20,190,300,52)
# R&D
put(m_bench,'rd',24,56,183,56,'test'); put(m_bench,'rd',229,56,183,56,'test'); put(m_cab,'rd',24,150,102,71); put(m_small,'rd',150,140,83,83); put(table,'rd',270,150,142,66)
# Data IO / A&R / FA / PA
put(m_small,'dataio',20,58,83,83); put(m_cab,'dataio',120,58,102,71)
put(m_small,'ar1',16,58,83,83); put(cart,'ar1',112,48,84,120)
put(m_assembly,'fa',20,56,167,46); put(m_assembly,'fa',220,56,167,46); put(m_assembly,'fa',20,122,167,46); put(m_assembly,'fa',220,122,167,46)
put(m_cab,'pa',20,58,102,71); put(m_cab,'pa',140,58,102,71); put(m_cab,'pa',260,58,102,71); put(table,'pa',20,150,260,50)
# Test / Final Assembly
for rx in (20,250):
    put(m_bench,'test',rx,58,183,56,'test'); put(m_bench,'test',rx,140,183,56,'test')
put(m_small,'test',40,230,83,83-6); put(m_small,'test',160,230,83,83-6); put(m_cab,'test',300,232,102,71)
# Servicios (aire comprimido, tableros)
for tx in (25,120,215): put(tank,'servicios',tx,70,80,170)
for ex_ in (330,): put(elec_panel,'servicios',ex_,70,54,150)
put(m_cab,'servicios',30,290,102,71); put(m_cab,'servicios',150,290,102,71); put(pallet_stack,'servicios',290,280,126,150)
# Selectiva
def m_tower(x0,y0,x1,y1):   # modulo angosto vertical (alimentador / torre de control)
    R(x0,y0,x1,y1,W2,NAVY,3); HL(x0,y0,x1,y1,WH,3); d.rectangle([x0+4,y0+4,x1-4,y0+9],fill=B1); h=y1-y0
    R(x0+7,y0+16,x1-7,y0+int(h*0.5),(40,66,110),NAVY,2); glass(x0+9,y0+18,x1-9,y0+int(h*0.5)-2,70)
    for k in range(3): d.rectangle([x0+12,y0+26+k*14,x1-12,y0+30+k*14],fill=(150,170,210))
    screen_panel(x0+8,y0+int(h*0.56),x1-x0-16,22)
    for i in range(3): led(x0+10+i*8,y1-16,[WH,CYAN,B1][i])
    stack(x1-14,y0-12)
m_tower=_wrap(m_tower)
SKFN={'tower':m_tower,'selectiva':m_selectiva,'small':m_small,'cab':m_cab,'assembly':m_assembly,'auto':m_auto,'wave':m_wave,'depan':m_depan,
      'manual':m_manual,'select':m_select,'conf':m_conf,'bench_test':lambda *b_:m_bench(*b_,'test'),'bench_packing':lambda *b_:m_bench(*b_,'packing'),
      'bench_flash':lambda *b_:m_bench(*b_,'flash'),'table':table}
def sk_map(zone,frame,r):
    zx0,zy0,zx1,zy1=P(*ZONES[zone][:4]); fx0,fy0,fx1,fy1=frame
    fx=lambda x:int(zx0+(x-fx0)/(fx1-fx0)*(zx1-zx0)); fy=lambda y:int(zy0+(y-fy0)/(fy1-fy0)*(zy1-zy0))
    return fx(r[0]),fy(r[1]),fx(r[2]),fy(r[3])
for zn,sk in SKETCHES.items():
    for r,kind in sk['mods']: PLAN.append((SKFN[kind],sk_map(zn,sk['frame'],r),()))
    for r in sk.get('tables',[]): PLAN.append((table,sk_map(zn,sk['frame'],r),()))
# A&R inferior
put(m_small,'ar2',20,60,83,83); put(rackf,'ar2',130,34,110,86); put(cart,'ar2',20,200,100,130); put(m_cab,'ar2',140,200,102,71)
# Warehouse electronicos (estanterias)
for yy in (70,175,280,385): put(rackf,'warehouse',20,yy,110,90)
for yy in (215,320,425): put(rackf,'warehouse',150,yy,107,90)
put(pallet_stack,'warehouse',20,560,110,130); put(cart,'warehouse',160,550,90,130)
# Mantenimiento
put(table,'mant',20,60,200,62); put(m_cab,'mant',20,150,102,71); put(cart,'mant',150,140,100,130); put(rackf,'mant',20,250,110,70)
# Sala war room: mesa de metal blanco
put(table,'warroom',26,260,100,210)
# Zona central: staging bajo las lineas SMT
_cz=PY(SMT1[3])+110
for bx_ in (20,180,340): PLAN.append((pallet_stack,(PX(53)+bx_,_cz+50,PX(53)+bx_+126,_cz+200),()))
# ---- sombras
SH=[b_ for _,b_,_a in PLAN]+line_shadow_rects(lx0,lx1,L1)+line_shadow_rects(mx0,mx1,L2)
soft_shadows(SH,3,4,60,10); soft_shadows(SH,10,14,80,4); soft_shadows([wall_rect(w,12) for w in WALLS],6,8,70,4)
for w in WALLS: wrect(*wall_rect(w,12))
def face(x0,y0,x1,y1,dp):
    if dp<=0: return
    t=Image.new('RGB',(1,dp)); 
    for i in range(dp): k=i/max(1,dp-1); t.putpixel((0,i),(int(150-48*k),int(162-46*k),int(184-40*k)))
    d.rectangle([x0+1,y1-3,x1-1,y1+dp],fill=NAVY); img.paste(t.resize((x1-x0-5,dp)),(x0+3,y1-1))
    d.line([(x0+3,y1-1),(x1-3,y1-1)],fill=(214,224,240),width=1)
def depth_of(fn):
    if fn in (pallet_stack,cart,tank): return 0
    if fn is table: return 6
    if fn in (rackf,elec_panel): return 7
    return 11
for fn,b_,a in PLAN:
    face(*b_,depth_of(fn)); fn(*b_,*a)
# ---- lineas SMT (con volumen)
for xa,xb,LL in ((lx0,lx1,L1),(mx0,mx1,L2)):
    for k,a,b_ in LL:
        if k not in ('conv','gap'): face(xa,a,xb,b_-6,9)
draw_line(lx0,lx1,L1); draw_line(mx0,mx1,L2)
def tape_v(x0,y0,x1,y1):
    t=Image.new('RGB',(y1-y0,x1-x0),YEL); g=ImageDraw.Draw(t); hh=x1-x0
    for sx in range(-hh,y1-y0,22): g.polygon([(sx,hh),(sx+10,hh),(sx+10+hh,0),(sx+hh,0)],fill=(20,22,30))
    img.paste(t.rotate(90,expand=True),(x0,y0)); d.rectangle([x0,y0,x1,y1],outline=NAVY,width=2)
TX0,TX1,TY0,TY1=mx0-30,mx1+30,LY0-24,LY1+27          # perimetro completo de la linea 2
tape(TX0,TY0,TX1,TY0+9); tape(TX0,TY1-9,TX1,TY1); tape_v(TX0,TY0,TX0+9,TY1); tape_v(TX1-9,TY0,TX1,TY1)
for cx_,cy_ in ((TX0+4,TY0+4),(TX1-4,TY0+4),(TX0+4,TY1-4),(TX1-4,TY1-4)): cone(cx_,cy_)
for k,a,b_ in L2:
    if k=='gap': cone(TX0+4,(a+b_)//2); cone(TX1-4,(a+b_)//2)
X806=lx0-32; X937=mx1+50; X870=(lx1+mx0)//2
SENS=('printer','spi','mounter','reflow','aoi')
pipe_v(X806,LY0-6,LY1+6,8); pipe_v(X937,LY0-6,LY1+6,8)
for xx in (X806,X937):
    R(xx-12,LY0-14,xx+12,LY0-4,(120,140,176),NAVY,1); tag(xx,LY0-30,'N2')
    for yy in range(LY0+70,LY1-30,160): bracket_v(xx,yy,8)
    for yy in range(LY0+40,LY1-20,120): d.rectangle([xx-7,yy,xx+7,yy+10],fill=B1)
for k,a,b_ in L1:
    if k in SENS: yc=(a+b_)//2; pipe_h(X806,lx0,yc,4); valve(X806+(lx0-X806)//2,yc-2,8)
for k,a,b_ in L2:
    if k in SENS: yc=(a+b_)//2; pipe_h(mx1,X937,yc,4); valve(mx1+(X937-mx1)//2,yc-2,8)
# (los extintores se dibujan despues de las tuberias de muro, en PROPS2)
def stairs_L(rx0,ry0,rx1,ry1,sk=SPAWN_SKETCH):
    fx0,fy0,fx1,fy1=sk['frame']
    X=lambda x:int(rx0+(x-fx0)/(fx1-fx0)*(rx1-rx0)); Y=lambda y:int(ry0+(y-fy0)/(fy1-fy0)*(ry1-ry0))
    vx0,vy0,vx1,vy1=sk['flight_v']; wx0,wy0,wx1,wy1=sk['winder']; hx0,hy0,hx1,hy1=sk['flight_h']
    vx0,vy0,vx1,vy1=X(vx0)+6,Y(vy0)+6,X(vx1),Y(vy1); wx0,wy0,wx1,wy1=X(wx0)+6,Y(wy0),X(wx1),Y(wy1)-6; hx0,hy0,hx1,hy1=X(hx0),Y(hy0),X(hx1),Y(hy1)-6
    soft_shadows([(vx0,vy0,vx1,vy1),(wx0,wy0,hx1,hy1)],6,8,70,4)
    def tread(x0,y0,x1,y1,t,horiz=True):     # t: 0 = parte alta (oscura) .. 1 = parte baja (clara)
        sh=int(118+t*112); d.rectangle([x0,y0,x1,y1],fill=(sh-16,sh-2,min(255,sh+16)))
        if horiz: d.rectangle([x0,y1-4,x1,y1-2],fill=CYAN); d.rectangle([x0,y1-2,x1,y1],fill=WH); d.rectangle([x0,y0,x1,y0+2],fill=(120,140,180))
        else: d.rectangle([x0,y0,x0+2,y1],fill=WH); d.rectangle([x0+2,y0,x0+4,y1],fill=CYAN); d.rectangle([x1-2,y0,x1,y1],fill=(120,140,180))
    # tramo horizontal (abajo): sube de derecha (piso) a izquierda
    nh=4; sw=(hx1-hx0)/nh
    for i in range(nh): tread(int(hx0+i*sw),hy0,int(hx0+(i+1)*sw),hy1,0.55+0.45*(i+1)/nh,False)
    # giro (peldanos compensados en abanico desde la esquina interior)
    pv=(wx1,wy0); pts=[(wx1,wy1),(wx0+(wx1-wx0)//2,wy1),(wx0,wy1),(wx0,wy0+(wy1-wy0)//2),(wx0,wy0)]
    for i in range(len(pts)-1):
        t=0.55-0.12*(i+1); sh=int(118+t*112)
        d.polygon([pv,pts[i],pts[i+1]],fill=(sh-14,sh-2,min(255,sh+14)),outline=(120,140,180)); d.line([pv,pts[i+1]],fill=CYAN,width=3)
    # tramo vertical (pegado a la pared izquierda): sube hacia arriba
    nv=9; sh_=(vy1-vy0)/nv
    for i in range(nv): tread(vx0,int(vy0+i*sh_),vx1,int(vy0+(i+1)*sh_),0.07+0.4*i/nv,True)
    for bb in ((vx0,vy0,vx1,vy1),(wx0,wy0,wx1,wy1),(hx0,hy0,hx1,hy1)): d.rectangle(bb,outline=NAVY,width=2)
    def f(g):
        for i in range(40): g.rectangle([vx0,vy0+i,vx1,vy0+i+1],fill=(10,19,48,int(140*(1-i/40))))
    overlay(f)
    cx=(vx0+vx1)//2; d.polygon([(cx-9,vy0+52),(cx,vy0+38),(cx+9,vy0+52)],fill=WH,outline=NAVY)
    # largueros / barandal (lineas verdes del boceto)
    d.rectangle([vx0-5,vy0,vx0-1,wy1],fill=STEEL); d.rectangle([wx0,hy1+1,hx1,hy1+5],fill=STEEL)
    o=Image.new('RGBA',(W,H),(0,0,0,0)); g=ImageDraw.Draw(o)
    for a_,b2 in (((vx1,vy0),(vx1,vy1)),((vx1,hy0),(hx1,hy0))): g.line([a_,b2],fill=(120,205,255,120),width=16)
    img.alpha_composite(o)
    for a_,b2 in (((vx1,vy0),(vx1,vy1)),((vx1,hy0),(hx1,hy0))):
        d.line([a_,b2],fill=NAVY,width=7); d.line([a_,b2],fill=(176,186,204),width=4); d.line([a_,b2],fill=(226,232,242),width=1)
    STAIR_RECTS[:]=[(vx0-6,vy0,vx1+6,vy1),(wx0-6,wy0,wx1+6,wy1+6),(hx0,hy0-6,hx1+6,hy1+6)]
    for px_,py_ in [(vx1,vy0+4)]+[(vx1,int(vy0+k*(vy1-vy0)/4)) for k in (1,2,3)]+[(vx1,hy0),(hx0+(hx1-hx0)//2,hy0),(hx1,hy0)]:
        d.rectangle([px_-5,py_-5,px_+5,py_+5],fill=NAVY); d.rectangle([px_-3,py_-3,px_+3,py_+3],fill=(150,160,180))
STAIR_RECTS=[]
stairs_L(*P(131,513,OUT[2],OUT[3]))
# ---- barandal de metal y vidrio (linea verde)
def railing(pts):
    for (xa,ya),(xb,yb) in zip(pts,pts[1:]):
        a=(PX(xa),PY(ya)); b_=(PX(xb),PY(yb)); L=math.hypot(b_[0]-a[0],b_[1]-a[1]); n=max(1,int(L//70))
        o=Image.new('RGBA',(W,H),(0,0,0,0)); g=ImageDraw.Draw(o)
        sh=[(a[0]+8,a[1]+10),(b_[0]+8,b_[1]+10)]; g.line(sh,fill=(0,0,0,70),width=10); img.alpha_composite(o.filter(ImageFilter.GaussianBlur(4)))
        o=Image.new('RGBA',(W,H),(0,0,0,0)); g=ImageDraw.Draw(o)
        g.line([a,b_],fill=(120,205,255,120),width=22); g.line([a,b_],fill=(220,244,255,150),width=8); img.alpha_composite(o)
        d.line([a,b_],fill=NAVY,width=9); d.line([a,b_],fill=(176,186,204),width=5); d.line([a,b_],fill=(226,232,242),width=2)
        for k in range(n+1):
            px=int(a[0]+(b_[0]-a[0])*k/n); py=int(a[1]+(b_[1]-a[1])*k/n)
            d.rectangle([px-6,py-6,px+6,py+6],fill=NAVY); d.rectangle([px-4,py-4,px+4,py+4],fill=(150,160,180)); d.rectangle([px-4,py-4,px,py],fill=(226,232,242))
railing(RAIL)
# ---- puertas corredizas de cristal (mismo modelo en todas)
for dd in DOORS:
    if dd[0]=='h': place_door('h',dd[1],dd[2],dd[3])
    else: place_door('v',dd[1],dd[2],dd[3])

# ================= PROPS2: mobiliario, instalaciones y seguridad (solo agrega; no mueve nada) =================
# (zona, tipo, x, y, ancho_px, alto_px, variante, giro_grados)   x,y = esquina sup. izq. en px del croquis; tamanos en px del lienzo (1x)
# zona '-' = montado en muro fuera de zonas. Tipos de muro/encima no bloquean el paso; el resto es solido.
PROPS2=[
 # Paqueteria
 ('paqueteria','impresora_escaner',25.0,13.4,60,22,0,0),
 ('paqueteria','silla',14.0,7.0,30,30,0,186),
 ('paqueteria','silla',47.0,7.0,30,30,1,172),
 # zona 2 (sin nombre)
 ('z2','carro_magazines',87.0,42.0,80,46,1,0),
 ('z2','bote_esd',103.0,45.0,24,24,0,0),
 # SMT ingenieria
 ('smting','tapete_esd',23.0,107.8,300,52,0,0),
 ('smting','silla',33.0,116.6,30,30,0,8),
 ('smting','silla',52.0,116.6,30,30,1,-10),
 # R&D
 ('rd','silla',86.0,79.6,30,30,1,190),
 ('rd','silla',120.0,79.6,30,30,0,168),
 ('rd','bote_esd',128.5,113.0,24,24,1,0),
 # Data IO / A&R / FA / PA
 ('dataio','silla',12.0,160.5,30,30,0,-6),
 ('dataio','contenedores',27.0,159.0,40,30,0,0),
 ('ar1','silla',46.0,160.5,30,30,1,9),
 ('fa','silla',16.0,193.6,30,30,0,-12),
 ('fa','silla',47.0,193.6,30,30,1,7),
 ('pa','torre_carretes',62.3,207.0,46,46,0,0),
 ('pa','bote_esd',50.0,222.5,24,24,0,0),
 # Test / Final Assembly / Selectiva
 ('test','silla',92.0,139.4,30,30,0,176),
 ('test','silla',128.0,139.4,30,30,1,194),
 ('test','banquito',120.6,175.0,24,24,0,0),
 ('final','silla',93.0,201.3,30,30,1,-8),
 ('final','silla',133.0,201.3,30,30,0,11),
 ('final','banquito',89.0,214.5,24,24,1,0),
 ('selectiva','carro_magazines',107.0,285.0,46,90,0,0),
 ('selectiva','bote_esd',144.0,299.0,34,22,1,0),
 # Servicios / A&R inferior / Warehouse / Mantenimiento
 ('servicios','patin',29.0,296.0,96,30,0,0),
 ('ar2','silla',12.0,338.0,30,30,0,-14),
 ('ar2','bote_esd',36.0,359.0,24,24,1,0),
 ('warehouse','refri_pasta',26.0,382.5,56,48,0,0),
 ('warehouse','tarima',6.5,474.0,100,40,1,0),
 ('mant','botiquin',42.6,507.0,10,24,1,0),
 ('mant','lavaojos',41.8,524.0,16,40,0,0),
 # zona central (SMT): material de linea pegado al limite inferior
 ('center','gabinete_stencils',56.0,541.0,80,48,0,0),
 ('center','carro_feeders',73.0,538.0,44,70,0,0),
 ('center','torre_carretes',84.0,541.0,86,46,1,0),
 # ---- en muros (decorativos)
 ('-','tuberia_h',72.0,3.0,0,0,0,166.0),            # muro norte: aire + N2 (x de 72 a 166)
 ('-','tuberia_v',168.2,5.0,0,0,1,300.0),           # muro este: y de 5 a 300
 ('-','tuberia_v',2.8,90.0,0,0,0,365.0),            # muro oeste: y de 90 a 365
 ('-','charola_v',168.2,10.0,0,0,0,140.0),          # charola portacables elevada (muro este)
 ('-','tablero',148.0,3.9,40,50,0,0),
 ('-','paro_emergencia',156.0,4.3,14,14,0,0),
 ('-','letrero',160.0,4.3,20,20,0,0),
 ('-','tablero',137.9,92.0,14,56,1,0),
 ('-','botiquin',137.9,108.0,10,24,1,0),
 ('-','paro_emergencia',135.9,470.0,6,14,1,0),
 ('-','probador_esd',117.5,124.9,18,22,1,0),
 ('-','letrero',121.4,124.9,20,20,1,0),
 ('-','probador_esd',42.2,397.0,12,22,0,0),
 ('-','probador_esd',33.5,540.9,18,22,1,0),
 ('-','probador_esd',147.5,509.3,18,22,0,0),
 ('-','letrero',140.0,509.5,20,20,0,0),
 ('-','probador_esd',165.4,442.0,12,22,0,0),
]
WALLTYPES={'tuberia_h','tuberia_v','charola_v','tablero','paro_emergencia','letrero','botiquin','probador_esd','lavaojos'}
ONTOP={'impresora_escaner','tapete_esd'}
# extintores nuevos en muro (los anteriores se conservan): uno cada ~15-20 m, salidas, Servicios y Mantenimiento
EXTINGUISHERS+=[(143,18,True),(165,95,False),(165,340,False),(165,500,False),(5.2,200,False),(5.2,302,False),(40.5,495.3,True)]

# ---------- dibujo de props (pixel art, mismas reglas de color) ----------
def _comp(t,cx,cy): img.alpha_composite(t,(int(cx-t.width//2),int(cy-t.height//2)))
def silla(x0,y0,x1,y1,var=0,rot=0):   # silla ESD vista superior: base de 5 rayos con rodajas, asiento y respaldo
    S_=60; t=Image.new('RGBA',(S_,S_),(0,0,0,0)); g=ImageDraw.Draw(t); c=S_//2
    seat=[(70,110,180),(47,123,234)][var%2]; dark=[(40,66,110),(31,79,176)][var%2]; hi=[(130,165,225),(130,190,255)][var%2]
    for k in range(5):
        a_=math.radians(90+72*k+36); ex=c+19*math.cos(a_); ey=c+19*math.sin(a_)
        g.line([(c,c),(ex,ey)],fill=NAVY,width=6); g.line([(c,c),(ex,ey)],fill=(176,188,210),width=3)
        g.ellipse([ex-4,ey-4,ex+4,ey+4],fill=NAVY); g.ellipse([ex-2,ey-2,ex+2,ey+2],fill=(120,134,160))
    g.rounded_rectangle([c-12,c-13,c+12,c+9],radius=7,fill=NAVY); g.rounded_rectangle([c-10,c-11,c+10,c+7],radius=6,fill=seat)
    g.rounded_rectangle([c-7,c-9,c+3,c-6],radius=2,fill=hi)
    g.rounded_rectangle([c-13,c+9,c+13,c+17],radius=4,fill=NAVY); g.rounded_rectangle([c-11,c+10,c+11,c+15],radius=3,fill=dark)
    g.line([(c-8,c+11),(c+6,c+11)],fill=seat,width=1)
    if var%2: g.rounded_rectangle([c-16,c-7,c-12,c+5],radius=2,fill=NAVY); g.rounded_rectangle([c+12,c-7,c+16,c+5],radius=2,fill=NAVY)
    _comp(t.rotate(rot,resample=Image.NEAREST),(x0+x1)//2,(y0+y1)//2)
def banquito(x0,y0,x1,y1,var=0):
    cx,cy=(x0+x1)//2,(y0+y1)//2; r=(x1-x0)//2
    d.ellipse([cx-r,cy-r,cx+r,cy+r],fill=NAVY); d.ellipse([cx-r+2,cy-r+2,cx+r-2,cy+r-2],outline=(150,164,190),width=3)
    d.ellipse([cx-r+6,cy-r+6,cx+r-6,cy+r-6],fill=[(40,66,110),(31,79,176)][var%2],outline=NAVY,width=2); d.arc([cx-r+8,cy-r+8,cx+r-8,cy+r-8],200,300,fill=(110,150,220),width=2)
def tapete_esd(x0,y0,x1,y1,var=0):
    def f(g):
        g.rectangle([x0+8,y0+7,x1-8,y1-10],fill=(58,118,214,215))
        for xx in range(x0+14,x1-10,18): g.line([(xx,y0+9),(xx,y1-12)],fill=(90,150,235,90),width=1)
    overlay(f); d.ellipse([x1-18,y1-18,x1-12,y1-12],fill=WH,outline=NAVY); d.line([(x1-15,y1-12),(x1-6,y1-4)],fill=NAVY,width=2)
def impresora_escaner(x0,y0,x1,y1,var=0):
    R(x0,y0,x0+30,y1,WH,NAVY,2); d.rectangle([x0+5,y0+4,x0+25,y0+8],fill=B3); d.rectangle([x0+8,y0+8,x0+22,y0+15],fill=(250,252,255),outline=STEEL)
    led(x0+24,y1-6,CYAN)
    sx=x0+38; d.polygon([(sx,y0+6),(sx+16,y0+4),(sx+18,y0+10),(sx+8,y0+12),(sx+6,y1-1),(sx+1,y1-1)],fill=NAVY); d.rectangle([sx+13,y0+5,sx+16,y0+9],fill=CYAN)
    d.line([(sx+3,y1-1),(sx-4,y1+3),(x0+28,y1+2)],fill=NAVY,width=1)
def carro_feeders(x0,y0,x1,y1,var=0):
    R(x0,y0,x1,y1,(150,164,190),NAVY,3); d.rectangle([x0+5,y0+10,x1-5,y1-8],fill=(40,52,80))
    cap=[B1,CYAN][var%2]
    for xx in range(x0+7,x1-7,5): d.rectangle([xx,y0+12,xx+3,y1-10],fill=W2); d.rectangle([xx,y0+12,xx+3,y0+17],fill=cap)
    d.rectangle([x0+4,y0+2,x1-4,y0+6],fill=NAVY); d.rectangle([x0+8,y0+3,x1-8,y0+5],fill=STEEL)
    for wx,wy in ((x0+2,y1-6),(x1-8,y1-6)): d.ellipse([wx,wy,wx+6,wy+6],fill=NAVY)
def torre_carretes(x0,y0,x1,y1,var=0):
    n=1 if (x1-x0)<70 else 2; w=(x1-x0)//n
    for i in range(n):
        a=x0+i*w; b=a+w-(4 if n>1 else 0); cx,cy=(a+b)//2,(y0+y1)//2; r=min(b-a,y1-y0)//2-6
        R(a,y0,b,y1,W2,NAVY,3); HL(a,y0,b,y1,WH,3)
        d.ellipse([cx-r,cy-r,cx+r,cy+r],fill=(40,66,110),outline=NAVY,width=2)
        for rr in (r-4,r-9,r-14):
            if rr>3: d.ellipse([cx-rr,cy-rr,cx+rr,cy+rr],outline=(90,130,200),width=1)
        d.arc([cx-r-3,cy-r-3,cx+r+3,cy+r+3],200,340,fill=CYAN,width=2); GL.append((cx,cy-r,'stk'))
def gabinete_stencils(x0,y0,x1,y1,var=0):
    R(x0,y0,x1,y1,W2,NAVY,3); HL(x0,y0,x1,y1,WH,3); d.rectangle([x0+4,y0+4,x1-4,y0+8],fill=B1)
    for yy in range(y0+12,y1-6,5): d.line([(x0+8,yy),(x1-24,yy)],fill=STEEL,width=2)
    screen_panel(x1-22,y0+12,16,14); led(x1-18,y1-9,CYAN); led(x1-11,y1-9,WH)
def refri_pasta(x0,y0,x1,y1,var=0):
    R(x0,y0,x1,y1,WH,NAVY,3); HL(x0,y0,x1,y1,(255,255,255),3); d.rectangle([x0+4,y0+4,x1-4,y0+8],fill=B1)
    d.line([((x0+x1)//2,y0+10),((x0+x1)//2,y1-4)],fill=STEEL,width=2); screen_panel(x0+7,y0+12,20,13)
    d.rectangle([x1-12,y0+14,x1-8,y1-8],fill=(186,198,220)); led(x0+9,y1-9,CYAN); GL.append(((x0+x1)//2-6,y0+18,'scr'))
def carro_magazines(x0,y0,x1,y1,var=0):
    R(x0,y0,x1,y1,(150,164,190),NAVY,3)
    horiz=(x1-x0)>(y1-y0); n=2 if var==0 else 1
    if horiz:
        w=(x1-x0-12)//n
        for i in range(n):
            a=x0+6+i*w; R(a,y0+6,a+w-4,y1-6,W2,NAVY,2)
            for xx in range(a+4,a+w-6,4): d.line([(xx,y0+9),(xx,y1-9)],fill=STEEL,width=1)
    else:
        h=(y1-y0-12)//n
        for i in range(n):
            a=y0+6+i*h; R(x0+6,a,x1-6,a+h-4,W2,NAVY,2)
            for yy in range(a+4,a+h-6,4): d.line([(x0+9,yy),(x1-9,yy)],fill=STEEL,width=1)
    for wx,wy in ((x0+1,y0+1),(x1-7,y0+1),(x0+1,y1-7),(x1-7,y1-7)): d.ellipse([wx,wy,wx+6,wy+6],fill=NAVY)
def bote_esd(x0,y0,x1,y1,var=0):
    if var%2==0 or (x1-x0)<=(y1-y0):
        cx,cy=(x0+x1)//2,(y0+y1)//2; r=(x1-x0)//2
        d.ellipse([cx-r,cy-r,cx+r,cy+r],fill=NAVY); d.ellipse([cx-r+2,cy-r+2,cx+r-2,cy+r-2],fill=B2); d.ellipse([cx-r+5,cy-r+5,cx+r-5,cy+r-5],fill=(22,36,70))
        d.rectangle([cx-3,cy+r-5,cx+3,cy+r-2],fill=YEL)
    else:
        m=(x0+x1)//2; R(x0,y0,m,y1,B2,NAVY,2); R(m,y0,x1,y1,(150,164,190),NAVY,2)
        d.rectangle([x0+4,y0+4,m-4,y1-4],fill=(22,36,70)); d.rectangle([m+4,y0+4,x1-4,y1-4],fill=(60,70,92)); d.rectangle([x0+5,y1-5,x0+10,y1-3],fill=YEL)
def contenedores(x0,y0,x1,y1,var=0):
    cols,rows=(2,2) if var==0 else (3,1); w=(x1-x0)//cols; h=(y1-y0)//rows
    for i in range(cols):
        for j in range(rows):
            a=x0+i*w; b=y0+j*h; R(a,b,a+w-1,b+h-1,B1,NAVY,2); d.rectangle([a+3,b+3,a+w-4,b+h//2],fill=(24,60,140)); d.rectangle([a+4,b+h-7,a+w-5,b+h-4],fill=WH)
def patin(x0,y0,x1,y1,var=0):
    L_=x1-x0; fx=x0+int(L_*0.32)
    for yy in (y0+3,y1-9): R(fx,yy,x1,yy+6,(150,164,190),NAVY,1)
    R(x0+8,y0,fx+4,y1,B2,NAVY,2); d.ellipse([x0+12,y0+6,x0+24,y1-6],fill=NAVY)
    d.line([(x0+10,(y0+y1)//2),(x0,(y0+y1)//2)],fill=NAVY,width=3); d.rounded_rectangle([x0-6,y0+4,x0+2,y1-4],radius=3,outline=NAVY,width=3)
def tarima(x0,y0,x1,y1,var=0):
    for k in range(2 if var else 1):
        o=k*4; R(x0+o,y0-o,x1+o,y1-o,(150,176,214),NAVY,2)
        for xx in range(x0+o+6,x1+o-4,14): d.rectangle([xx,y0-o+3,xx+8,y1-o-3],fill=(176,198,232))
def tablero(x0,y0,x1,y1,var=0):
    R(x0,y0,x1,y1,(226,232,242),NAVY,2)
    if (x1-x0)>=(y1-y0)*0.5:
        if var: d.line([((x0+x1)//2,y0+3),((x0+x1)//2,y1-3)],fill=STEEL,width=1)
        d.polygon([(x0+8,y0+18),(x0+14,y0+8),(x0+20,y0+18)],fill=YEL,outline=NAVY); d.rectangle([x1-8,y0+16,x1-5,y0+28],fill=NAVY)
        for k in range(3): d.line([(x0+6,y0+26+k*6),(x0+20,y0+26+k*6)],fill=STEEL,width=2)
    else:
        d.rectangle([x0+2,y0+2,x0+5,y1-2],fill=(186,198,220)); d.rectangle([x0+5,y0+8,x1-3,y0+12],fill=YEL)
def paro_emergencia(x0,y0,x1,y1,var=0):
    R(x0,y0,x1,y1,YEL,NAVY,1)
    if (x1-x0)>=10: d.ellipse([x0+3,y0+3,x1-3,y1-3],fill=(176,32,44),outline=NAVY)
    else: d.rectangle([x0+1,y0+4,x1-1,y1-4],fill=(176,32,44))
def letrero(x0,y0,x1,y1,var=0):
    R(x0,y0,x1,y1,YEL,NAVY,1); d.rectangle([x0+3,y0+3,x1-3,y1-3],fill=WH)
    cx,cy=(x0+x1)//2,(y0+y1)//2
    if var: d.polygon([(cx,y0+5),(x0+5,y1-5),(x1-5,y1-5)],outline=NAVY); d.line([(cx,cy-1),(cx,cy+2)],fill=NAVY)
    else: d.ellipse([cx-5,cy-5,cx+5,cy+5],outline=B2,width=2); d.line([(cx-4,cy+4),(cx+4,cy-4)],fill=B2,width=2)
def botiquin(x0,y0,x1,y1,var=0):
    R(x0,y0,x1,y1,WH if var==0 else B1,NAVY,2); cx,cy=(x0+x1)//2,(y0+y1)//2; c=B1 if var==0 else WH
    d.rectangle([cx-2,cy-5,cx+2,cy+5],fill=c); d.rectangle([cx-5,cy-2,cx+5,cy+2],fill=c) if (x1-x0)>12 else None
def lavaojos(x0,y0,x1,y1,var=0):
    R(x0,y0,x1,y1,WH,NAVY,2); cx=(x0+x1)//2
    for yy in (y0+10,y1-12): d.ellipse([cx-5,yy-5,cx+5,yy+5],fill=CYAN,outline=NAVY)
    d.rectangle([x0+2,y0+2,x1-2,y0+5],fill=B1)
def probador_esd(x0,y0,x1,y1,var=0):
    R(x0,y0,x1,y1,WH,NAVY,2); d.rectangle([x0+3,y0+4,x1-3,y0+9],fill=(70,170,255)); led(x0+3,y1-7,B1); led(x1-6,y1-7,WH)
    GL.append(((x0+x1)//2,y0+6,'stk'))
    if var: d.rectangle([x0-2,y1+3,x1+6,y1+10],fill=(150,164,190),outline=NAVY)
def tuberia_h(xa,xb,yw,var=0):
    y1_=PY(yw)+10; y2_=PY(yw)+18; a,b=PX(xa),PX(xb)
    pipe_h(a,b,y1_,4,(226,236,250),(150,176,220)); pipe_h(a,b,y2_,4,(190,200,220),(140,152,176))
    for x in range(a+40,b,90): d.rectangle([x-2,y1_-6,x+2,y2_+6],fill=(104,114,134),outline=NAVY)
    for x in range(a+160,b-20,420): valve(x,y1_,5)
def tuberia_v(xw,ya,yb,var=0):
    sg=-1 if xw>X0+50 else 1; x1_=PX(xw)+sg*10; x2_=PX(xw)+sg*18; a,b=PY(ya),PY(yb)
    pipe_v(x1_,a,b,4,(226,236,250),(150,176,220)); pipe_v(x2_,a,b,4,(190,200,220),(140,152,176))
    for y in range(a+40,b,90): d.rectangle([min(x1_,x2_)-6,y-2,max(x1_,x2_)+6,y+2],fill=(104,114,134),outline=NAVY)
    for y in range(a+150,b-20,420): valve(x1_,y,5)
def charola_v(xw,ya,yb,var=0):
    sg=-1 if xw>X0+50 else 1; xa=PX(xw)+sg*26; xb=PX(xw)+sg*38; a,b=PY(ya),PY(yb); xl,xr=min(xa,xb),max(xa,xb)
    def f(g):
        g.rectangle([xl,a,xr,b],outline=(104,114,134,150),width=2)
        for y in range(a+4,b,10): g.line([(xl,y),(xr,y)],fill=(104,114,134,90),width=1)
        g.line([(xl+4,a),(xl+4,b)],fill=(31,79,176,120),width=2); g.line([(xl+8,a),(xl+8,b)],fill=(10,19,48,110),width=1)
    overlay(f)
PFN={'silla':silla,'banquito':banquito,'tapete_esd':tapete_esd,'impresora_escaner':impresora_escaner,'carro_feeders':carro_feeders,
     'torre_carretes':torre_carretes,'gabinete_stencils':gabinete_stencils,'refri_pasta':refri_pasta,'carro_magazines':carro_magazines,
     'bote_esd':bote_esd,'contenedores':contenedores,'patin':patin,'tarima':tarima,'tablero':tablero,'paro_emergencia':paro_emergencia,
     'letrero':letrero,'botiquin':botiquin,'lavaojos':lavaojos,'probador_esd':probador_esd}
PDEPTH={'silla':0,'banquito':0,'bote_esd':5,'contenedores':5,'patin':0,'tarima':4,'carro_feeders':6,'carro_magazines':6,
        'torre_carretes':9,'gabinete_stencils':9,'refri_pasta':9}

# ---------- validacion automatica ----------
def _rect(p):
    z,k,x,y,w,h,v,r=p; return (PX(x),PY(y),PX(x)+w,PY(y)+h)
def _hit(a,b,m=0): return a[0]-m<b[2] and a[2]+m>b[0] and a[1]-m<b[3] and a[3]+m>b[1]
def _area(a): return max(0,a[2]-a[0])*max(0,a[3]-a[1])
def _inter(a,b): return (max(a[0],b[0]),max(a[1],b[1]),min(a[2],b[2]),min(a[3],b[3]))
ZONE_PX={k:P(*v[:4]) for k,v in ZONES.items()}; ZONE_PX['center']=P(53,314,134,551)
MACH=[(b_[0],b_[1],b_[2],b_[3]+depth_of(fn)) for fn,b_,a in PLAN]
MACH+=[(X806-14,LY0-22,lx1+4,LY1+18),(TX0-2,TY0-2,X937+14,TY1+2)]
DOOR_PX=[(PX(dd[1]),PY(dd[3])-6,PX(dd[2]),PY(dd[3])+6) if dd[0]=='h' else (PX(dd[3])-6,PY(dd[1]),PX(dd[3])+6,PY(dd[2])) for dd in DOORS]
KEEP=[(PX(SPAWN[0])-56,PY(SPAWN[1])-24,PX(SPAWN[0])+56,PY(SPAWN[1])+28)]+[tuple(r_) for r_ in STAIR_RECTS]
NPCF=[(PX(x)-16,PY(y)-14,PX(x)+16,PY(y)+8) for x,y in NPC_SPOTS]+[(PX(x)-14,PY(y)-14,PX(x)+14,PY(y)+10) for x,y in EGG_SPOTS]+[(PX(x)-16,PY(y)-14,PX(x)+16,PY(y)+8) for c,x,y in NPCS]
EXTR=[(PX(ex)-14,PY(ey)-66,PX(ex)+16,PY(ey)+14) for ex,ey,sg in EXTINGUISHERS]
WALLR=[wall_rect(w,12) for w in WALLS]
_fl=font(15); LABELR=[]
for _k,_v in ZONES.items():
    if not _v[4]: continue
    _ly=SKETCHES.get(_k,{}).get('label_y'); _yl=PY(_v[1])+10 if _ly is None else int(PY(_v[1])+_ly*(PY(_v[3])-PY(_v[1])))-12
    _tw=max(int(d.textlength(t,font=_fl)) for t in _v[4]); _cx=(PX(_v[0])+PX(_v[2]))//2
    LABELR.append((_cx-_tw//2-8,_yl,_cx+_tw//2+8,_yl+len(_v[4])*18+6))
OK=[]; placed=[]; avisos=[]
for p in PROPS2:
    z,k=p[0],p[1]
    if k in ('tuberia_h','tuberia_v','charola_v'): OK.append(p); continue
    r=_rect(p); why=None
    others=[q for q in placed]
    if k not in ONTOP and any(_hit(r,m) for m in MACH): why='se encima con una maquina'
    elif k not in WALLTYPES and k not in ONTOP and any(_hit(r,w_) for w_ in WALLR): why='toca un muro'
    elif any(_hit(r,o) for o in others): why='se encima con otro prop'
    elif any(_hit(r,e) for e in EXTR): why='se encima con un extintor'
    elif any(_hit(r,lb,2) for lb in LABELR): why='queda debajo de una etiqueta de zona'
    elif k not in WALLTYPES and any(_hit(r,dr,60) for dr in DOOR_PX): why='a menos de 60 px de una puerta'
    elif k not in WALLTYPES and any(_hit(r,kp,60) for kp in KEEP): why='a menos de 60 px del spawn o la escalera'
    elif any(_hit(r,n) for n in NPCF): why='ocupa el lugar de un operador'
    elif z in ZONE_PX and k not in ONTOP and not _hit(r,ZONE_PX[z]): why='fuera de su zona'
    if why: avisos.append(f'DESCARTADO {k} en {z} ({p[2]},{p[3]}): {why}'); continue
    OK.append(p); placed.append(r)
# limites por zona: maximo 4 props y 40% libre
for zn,zr in ZONE_PX.items():
    mine=[p for p in OK if p[0]==zn]
    if len(mine)>4: avisos.append(f'AVISO {zn}: {len(mine)} props (> 4)')
    occ=sum(_area(_inter(m,zr)) for m in MACH)+sum(_area(_inter(_rect(p),zr)) for p in mine if p[1] not in ONTOP)
    libre=1-occ/max(1,_area(zr))
    if libre<0.40: avisos.append(f'AVISO {zn}: solo {libre:.0%} libre'+(' (por sus maquinas; no se le agregaron props)' if not mine else ''))
for a_ in avisos: print(a_)
PROPS_OK=OK
# ---------- dibujo: sombras, cara frontal y props ----------
_solid=[_rect(p) for p in OK if p[1] not in WALLTYPES and p[1] not in ONTOP]
soft_shadows(_solid,3,4,55,6)
for p in OK:
    z,k,x,y,w,h,v,r=p
    if k=='tuberia_h': tuberia_h(x,r,y,v); continue
    if k=='tuberia_v': tuberia_v(x,y,r,v); continue
    if k=='charola_v': charola_v(x,y,r,v); continue
for p in OK:
    z,k,x,y,w,h,v,r=p
    if k in ('tuberia_h','tuberia_v','charola_v'): continue
    rr=_rect(p)
    face(*rr,PDEPTH.get(k,0)) if k in PDEPTH and PDEPTH[k] else None
    if k=='silla': silla(*rr,v,r)
    else: PFN[k](*rr,v)
for ex,ey,sg in EXTINGUISHERS: extinguisher(PX(ex),PY(ey),sg)

# ================= REALISMO: reflejos en piso epoxico + oclusion ambiental =================
OBJ=[(b_,depth_of(fn)) for fn,b_,a in PLAN]+[((xa,a,xb,b_-6),9) for xa,xb,LL in ((lx0,lx1,L1),(mx0,mx1,L2)) for k,a,b_ in LL if k not in ('conv','gap')]
OBJ+=[((PX(ex)-11,PY(ey)-64,PX(ex)+11,PY(ey)),0) for ex,ey,sg in EXTINGUISHERS]
OBJ+=[(_rect(p),PDEPTH.get(p[1],0)) for p in PROPS_OK if p[1] not in WALLTYPES and p[1] not in ONTOP]
mask=Image.new('L',(W,H),0); gm=ImageDraw.Draw(mask)
for (x0,y0,x1,y1),dp in OBJ: gm.rectangle([x0,y0,x1,y1+dp],fill=255)
for w in WALLS: gm.rectangle(wall_rect(w,12),fill=255)
for r_ in STAIR_RECTS: gm.rectangle(r_,fill=255)
gm.rectangle([TX0,TY0,TX1,TY1],outline=255,width=10)
refl=Image.new('RGBA',(W,H),(0,0,0,0)); _src=img.copy()
for (x0,y0,x1,y1),dp in OBJ:
    yb=y1+dp; hr=int(min(70,(yb-y0)*0.6))
    if hr<10 or x1-x0<8: continue
    yb2=min(H,yb+hr)
    if yb2-yb<4: continue
    c=_src.crop((x0,yb-(yb2-yb),x1,yb)).transpose(Image.FLIP_TOP_BOTTOM)
    al=(np.linspace(0.34,0.0,yb2-yb)**1.3)[:,None]*np.ones((1,x1-x0))
    c.putalpha(Image.fromarray((al*255).astype(np.uint8)))
    refl.alpha_composite(c,(x0,yb))
refl=refl.filter(ImageFilter.GaussianBlur(1.6))
_m=np.asarray(mask).astype(np.float32)/255
_ra=np.asarray(refl).astype(np.float32); _ra[...,3]*=(1-_m)
img.alpha_composite(Image.fromarray(_ra.astype(np.uint8)))
_ao=np.asarray(mask.filter(ImageFilter.GaussianBlur(12))).astype(np.float32)/255*(1-_m)
_ia=np.asarray(img).astype(np.float32); _ia[...,:3]*=(1-0.17*_ao[...,None])
img=Image.fromarray(np.clip(_ia,0,255).astype(np.uint8)); d=ImageDraw.Draw(img)
# ================= ILUMINACION =================
base=np.asarray(img.convert('RGB')).astype(np.float32)/255.0
G=np.zeros((H,W,3),dtype=np.float32)
def add(mask,color,k):
    m=np.asarray(mask).astype(np.float32)/255.0
    G[...]+= m[...,None]*np.array(color,dtype=np.float32)*k
def blurred(draw_fn,r):
    m=Image.new('L',(W,H),0); draw_fn(ImageDraw.Draw(m)); return m.filter(ImageFilter.GaussianBlur(r))
COOL=(0.90,0.95,1.0)
# lamparas colgantes (centro, ancho)

LIGHTS=[(PX(x),PY(y),150) for y in (57,130,233,311) for x in (30,108)]+[(PX(160),PY(y),110) for y in (57,130)]   # lamparas colgantes en pasillos (x,y,ancho px)
WALLP=[(PX(x),32,110) for x in (30,85,140)]+[(PX(x),H-32,110) for x in (30,85,118)]                              # luminarias del muro perimetral
# charcos de luz suaves
def pools(g):
    for cx,cy,w in LIGHTS: g.ellipse([cx-w*1.5,cy-170,cx+w*1.5,cy+170],fill=255)
    for cx,cy,w in WALLP: g.ellipse([cx-w*2,cy-150,cx+w*2,cy+150],fill=255)
add(blurred(pools,70),COOL,0.08)
# nucleo mas brillante
def core(g):
    for cx,cy,w in LIGHTS: g.ellipse([cx-w,cy-60,cx+w,cy+60],fill=255)
    for cx,cy,w in WALLP: g.ellipse([cx-w,cy-50,cx+w,cy+50],fill=255)
add(blurred(core,38),COOL,0.06)
# reflejo especular alargado en el piso (como en la referencia)
def streaks(g):
    for cx,cy,w in LIGHTS+WALLP:
        y0=cy+16 if cy<H-100 else cy-16
        sgn=1 if cy<H-100 else -1
        for i in range(0,150,3):
            t=i/150.0; a=int(255*(1-t)**1.7)
            ww=int(w*0.62*(1-0.25*t)); yy=y0+sgn*i
            g.rectangle([cx-ww,min(yy,yy+3*sgn),cx+ww,max(yy,yy+3*sgn)],fill=a)
add(blurred(streaks,5),COOL,0.26)
# luz propia de pantallas y torres
def scr(g):
    for x,y,k in GL:
        if k=='scr': g.ellipse([x-26,y-18,x+26,y+30],fill=255)
add(blurred(scr,16),(0.45,0.78,1.0),0.38)
def stk(g):
    for x,y,k in GL:
        if k=='stk': g.ellipse([x-18,y-14,x+22,y+26],fill=255)
add(blurred(stk,9),(0.55,0.85,1.0),0.42)
base=base*0.90
out=1.0-(1.0-base)*(1.0-np.clip(G,0,0.9))
# vineta suave (esquinas mas oscuras)
yy,xx=np.mgrid[0:H,0:W].astype(np.float32)
nx=(xx-W/2)/(W/2); ny=(yy-H/2)/(H/2)
r=np.sqrt(nx**2*0.9+ny**2*0.55)
vig=1.0-0.26*np.clip((r-0.45)/0.75,0,1)**1.6
out=out*vig[...,None]
_hi=np.clip(out.max(axis=2)-0.80,0,1)/0.2
_bl=np.asarray(Image.fromarray((_hi*255).astype(np.uint8)).filter(ImageFilter.GaussianBlur(10))).astype(np.float32)/255
out=1-(1-out)*(1-_bl[...,None]*np.array([0.10,0.16,0.22],dtype=np.float32))
out=out+np.random.default_rng(SEED+1).normal(0,0.006,(H,W,1)).astype(np.float32)
img=Image.fromarray((np.clip(out,0,1)*255).astype(np.uint8)).convert('RGBA'); d=ImageDraw.Draw(img)
# luminarias visibles
def fixture(cx,cy,w,wall=False):
    d.rounded_rectangle([cx-w//2-3,cy-1,cx+w//2+3,cy+13],radius=6,fill=(150,176,214))
    d.rounded_rectangle([cx-w//2,cy-4,cx+w//2,cy+8],radius=5,fill=WH,outline=(140,172,214),width=2)
    d.rectangle([cx-w//2+8,cy,cx+w//2-8,cy+3],fill=(210,240,255))
for cx,cy,w in LIGHTS: fixture(cx,cy,w)
for cx,cy,w in WALLP: fixture(cx,cy-6,w//1,True)
solids=[list(wall_rect(w,12)) for w in WALLS]+[list(b_) for fn,b_,a in PLAN]
solids+=[[X806-14,LY0-22,lx1+4,LY1+18],[TX0-2,TY0-2,X937+14,TY1+2]]                     # lineas SMT 1 y 2 (con N2 y cinta)
solids+=[[PX(ex)-24,PY(ey)-12,PX(ex)+24,PY(ey)+14] for ex,ey,sg in EXTINGUISHERS]
for (xa,ya),(xb,yb) in zip(RAIL,RAIL[1:]):
    solids.append([min(PX(xa),PX(xb))-8,min(PY(ya),PY(yb))-8,max(PX(xa),PX(xb))+8,max(PY(ya),PY(yb))+8])
solids+=[list(r_) for r_ in STAIR_RECTS]
solids+=[list(_rect(p)) for p in PROPS_OK if p[1] not in WALLTYPES and p[1] not in ONTOP]
hb=STAIR_RECTS[2]
meta=dict(W=W,H=H,bounds=[PX(X0)+10,PY(Y0)+14,PX(X1)-10,PY(Y1)-8],solids=[[int(v) for v in r_] for r_ in solids],
    spawn=[PX(SPAWN[0]),PY(SPAWN[1])],npcs=[[PX(x),PY(y)] for x,y in NPC_SPOTS],
    exit=dict(zone=[hb[2]-4,hb[1]-30,hb[2]+56,hb[3]+4],tip=[(hb[0]+hb[2])//2,hb[1]-10]),
    zones=[dict(id=k,label=' '.join(v[4]) if v[4] else '',rect=list(P(*v[:4]))) for k,v in ZONES.items()])

# Las coordenadas conservan la escala jugable. Solo se reduce la textura.
dest = Path(__file__).parent
img.convert('RGB').resize(((W+1)//2,(H+1)//2),Image.Resampling.LANCZOS).save(dest/'piso.webp',quality=90,method=6)
(dest/'piso.json').write_text(json.dumps(meta,separators=(',',':')),encoding='utf-8')
