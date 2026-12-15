"""Typeset the original storefronts, street signs and night-race identity for Blender."""
from pathlib import Path
from PIL import Image,ImageDraw,ImageFont
import sys
jp='/usr/share/fonts/opentype/noto/NotoSansCJK-Bold.ttc'
latin='/usr/share/fonts/truetype/dejavu/DejaVuSans-BoldOblique.ttf'
atlas=Image.new('RGB',(2048,1152),'#070b1a')
ink=ImageDraw.Draw(atlas)
def text(s,x,y,w,h,col,face=jp):
    font=ImageFont.truetype(face,round(h),index=0)
    x0,y0,x1,y1=ink.textbbox((0,0),s,font=font)
    if x1-x0>w:
        font=ImageFont.truetype(face,int(h*w/(x1-x0)),index=0)
        x0,y0,x1,y1=ink.textbbox((0,0),s,font=font)
    ink.text((x-(x1+x0)/2,y-(y1+y0)/2),s,font=font,fill=col)
signs=[
 ('NEO TOKYO','東京夜行','#090c28','#ff166c'),('湾岸線','BAYSIDE    ↑    01','#00665d','#9bffca'),
 ('光 速 道 路','EXPRESSWAY   //   03','#0c244e','#17daff'),('みなとトンネル','MINATO   /   220 m','#08385d','#2dfcee'),
 ('APEX','モータースポーツ','#201042','#f842f3'),('東京電機','TOKYO  ELECTRIC','#005ead','#05efff'),
 ('星空ホテル','HOSHI  /  HOTEL','#561050','#ff57bc'),('KIRINAMI','キリナミ','#c61a4c','#ffc443'),
 ('ラーメン','麺とスープ','#8e0e16','#ffa51b'),('ゲームセンター','G A M E   C L U B','#20216b','#64fbef'),
 ('MIDNIGHT','東京湾','#0c173e','#fa32b5'),('都市高速','CITY   LOOP     ↑','#096f56','#a3ffd6'),
 ('VELORA','パフォーマンス','#d2221f','#ffca73'),('さくら百貨店','S A K U R A','#c6247e','#ffe3fc'),
 ('ORSINI','M O T O R S','#11185c','#6befff'),('新東京駅','NEO   TOKYO   STATION','#133144','#46ffbd')]
for i,(title,sub,bg,fg) in enumerate(signs):
    x=i%4*512;y=i//4*160
    ink.rectangle((x,y,x+511,y+159),bg)
    for t in (7,148):ink.rectangle((x+7,y+t,x+504,y+t+4),fg)
    en=title.isascii()
    if i==0:
        ink.ellipse((x+14,y+33,x+106,y+125),fg)
        for t in range(75,125,10):ink.rectangle((x+9,y+t,x+110,y+t+3),bg)
        text(title,x+302,y+81,378,68,'white',latin)
        continue
    text(title,x+256,y+66,467,86,'#fff7fd',latin if en else jp)
    text(sub,x+256,y+125,471,31,fg)
vertical=['東 京 湾','夜 の 街','光 速','カ ラ オ ケ','電 子 街','ゲ ー ム','流 星','新 東 京','雷 鳴','す し','星 空','映 画 館','音 楽','桜 通 り','食 堂','未 来']
for i,label in enumerate(vertical):
    x=i*128;y=640
    bg,fg=[('#bd0e65','#ff7eae'),('#043154','#03e5fc'),('#260e47','#ed3aff'),('#0e1954','#63a6ff'),('#ae2635','#ffbd5b'),('#022b38','#20ffcd')][i%6]
    ink.rectangle((x,y,x+127,y+511),bg)
    ink.rounded_rectangle((x+6,y+7,x+121,y+503),radius=15,outline=fg,width=6)
    chars=label.split()
    for j,c in enumerate(chars):text(c,x+64,y+53+(j+.5)*406/len(chars),95,96,'#fff9ec')
    for t in (31,479):ink.rectangle((x+33,y+t-3,x+94,y+t+3),fg)
atlas.save(sys.argv[1])
