# Light theme generator for the Wealth OS mock. Run after editing the dark styles:
#   python3 mock/wealth-os/tools/light.py
# It rewrites the "Light theme (generated)" block; hand-tuned light rules live in "Light theme (hand)".
import re,colorsys,sys
import os
P=os.path.join(os.path.dirname(os.path.abspath(__file__)),'..','index.html')
s=open(P).read()
A='/* ===== Light theme (generated) ===== */';Z='/* ===== Light theme end ===== */'
if A in s: s=s[:s.index(A)]+s[s.index(Z)+len(Z):]
i0=s.index('<style>')+7;i1=s.index('</style>');css=s[i0:i1]
MAN='/* ===== Light theme (hand) ===== */'
base=css[:css.index(MAN)] if MAN in css else css
NAVY=(19,33,58)
FIX={ # explicit hex map
'E8D3A2':'4F74B0','E8D6A8':'4F74B0','C8B78F':'6F89B4','DCCDA8':'14376E','1A1A12':'FFFFFF',
'EEF2F8':'13213A','F2F5FA':'13213A','F4F6FA':'FFFFFF','FFF':'13213A','FFFFFF':'13213A',
'C3CDDC':'4E5B70','D6DDE8':'3B4860','D4DCE8':'3B4860','DCE3EE':'3B4860','DDE4EE':'3B4860','C9D6EA':'3B4860','97A6BC':'5F6C82','8494AC':'5F6C82',
'8FA0B8':'C9D3E3','8FA5C6':'6F89B4','AFBDD4':'8DA4C9','8E98AC':'7A879B','7E899E':'7A879B','66718A':'A9B4C6','535D74':'C9D3E3','56637A':'7A879B','6E7A90':'7A879B',
'070F1D':'EEEAE1','0B1729':'EEEAE1','101D33':'EEEAE1','050B15':'EEEAE1','11233F':'FFFFFF','14223A':'FFFFFF','1B2B46':'FFFFFF','18305A':'FFFFFF','0B1830':'F7F4ED','0F1E34':'F7F4ED','13203A':'FFFFFF','3A4660':'DCE5F3',
'9FD0A8':'2F6B45','9CBDA6':'2F6B45','EBA48E':'B3261E','DDA594':'B3261E','EBC3B6':'B3261E','0F2416':'E3F0E7',
'000':'13213A','000000':'13213A'}
RGBA={(251,250,247):((251,250,246),1),(255,255,254):((255,255,255),1),(190,208,236):(NAVY,.75),(232,211,162):((79,116,176),1),(232,214,168):((79,116,176),1),(200,183,143):((79,116,176),1),(255,255,255):(NAVY,.7),(238,242,248):(NAVY,.85),(195,205,220):(NAVY,.7),(174,187,208):(NAVY,.6),
 (0,0,0):(NAVY,.25),(5,11,21):(NAVY,.25),(3,8,16):(NAVY,.25),(3,7,14):(NAVY,.25),(6,14,27):(NAVY,.2),(7,15,29):(NAVY,.2),
 (156,189,166):((47,107,69),1),(159,208,168):((47,107,69),1),(221,165,148):((179,38,30),1),(143,165,198):((79,116,176),1)}
def hx(t):return '#%02X%02X%02X'%t
def gen(r,g,b):
  h,l,sa=colorsys.rgb_to_hls(r/255,g/255,b/255)
  if l<.35: l2=1-l*.3; sa=sa*.4
  elif l>.6: l2=.14+(1-l)*1.1
  else: l2=l
  return tuple(round(x*255) for x in colorsys.hls_to_rgb(h,l2,sa))
def mapc(m):
  t=m.group(0)
  if t.startswith('#'):
    k=t[1:].upper()
    if k in FIX: return '#'+FIX[k]
    if len(k)==3:k=''.join(c*2 for c in k)
    if k in FIX: return '#'+FIX[k]
    return hx(gen(int(k[0:2],16),int(k[2:4],16),int(k[4:6],16)))
  n=re.findall(r'[\d.]+',t)
  if len(n)<3:return t
  r,g,b=map(int,map(float,n[:3]));a=float(n[3]) if len(n)>3 else 1
  if (r,g,b) in RGBA:c,f=RGBA[(r,g,b)];a=a*f
  else:c=gen(r,g,b)
  return 'rgba(%d,%d,%d,%s)'%(c[0],c[1],c[2],('%.3f'%a).rstrip('0').rstrip('.') or '0')
CRE=re.compile(r'#[0-9A-Fa-f]{6}\b|#[0-9A-Fa-f]{3}\b|rgba?\(\s*\d+\s*,\s*\d+\s*,\s*\d+\s*(?:,\s*[\d.]+\s*)?\)')
BODYC=re.compile(r'^\.(cp-|dev-|adv-on|tc-|cc-|wp-|dt-|st-|ci-|dn-|rv-open|pg-)')
def splitsel(x):
  out,d,cur=[],0,''
  for ch in x:
    if ch=='(':d+=1
    if ch==')':d-=1
    if ch==',' and d==0:out.append(cur);cur=''
    else:cur+=ch
  out.append(cur);return [o.strip() for o in out if o.strip()]
def pre(sel):
  if re.search(r'(^|\s)\.(rvfab|seg)\b|^\.rv\b|^body\S* \.rv\b|#rvFab',sel):return None
  if sel in(':root','html','body'):return 'body.th-l'
  if sel.startswith('html '):sel=sel[5:]
  if sel.startswith('body'):return 'body.th-l'+sel[4:]
  if BODYC.match(sel):return 'body.th-l'+sel
  return 'body.th-l '+sel
out=[]
def walk(t,depth=0):
  i=0;res=[]
  while i<len(t):
    j=t.find('{',i)
    if j<0:break
    head=t[i:j].strip();head=re.sub(r'/\*.*?\*/','',head,flags=re.S).strip()
    # find matching brace
    d=1;k=j+1
    while d:
      if t[k]=='{':d+=1
      elif t[k]=='}':d-=1
      k+=1
    body=t[j+1:k-1];i=k
    if head.startswith('@media') or head.startswith('@supports'):
      inner=walk(body,depth+1)
      if inner:res.append(head+'{'+inner+'}')
      continue
    if head.startswith('@'):continue
    decls=[x for x in re.split(r';(?![^(]*\))',body) if x.strip()]
    nd=[]
    for dcl in decls:
      if ':' not in dcl:continue
      p,v=dcl.split(':',1);p=p.strip()
      imp='!important' if '!important' in v else ''
      if p=='color' and 'var(--champ)' in v:
        nd.append('color:#14376E'+imp);continue
      if not CRE.search(v):continue
      if p.startswith('background'):
        v=re.sub(r'rgba\(\s*(190,\s*208,\s*236|255,\s*255,\s*255|238,\s*242,\s*248)\s*,\s*(0?\.0\d+|0?\.1)\s*\)',lambda m:'rgba(255,255,254,%.2f)'%min(1,.55+float(m.group(2))*5),v)
      if p.startswith('background'):
        v=re.sub(r'rgba\(\s*(5,\s*11,\s*21|3,\s*8,\s*16|7,\s*15,\s*29|6,\s*14,\s*27|3,\s*7,\s*14)\s*,\s*([\d.]+)\s*\)',lambda m:'rgba(251,250,247,%s)'%m.group(2),v)
      v2=CRE.sub(mapc,v).replace('!important','').strip()
      nd.append(p+':'+v2+imp)
    if not nd:continue
    sels=[x for x in (pre(q) for q in splitsel(head)) if x]
    if sels:res.append(','.join(sels)+'{'+';'.join(nd)+'}')
  return '\n'.join(res)
gencss=walk(re.sub(r'/\*.*?\*/','',base,flags=re.S))
blk='\n'+A+'\n'+gencss+'\n'+Z+'\n'
# insert generated block just before the hand block (or end of style)
css=s[i0:i1]
if MAN in css: css=css.replace(MAN,blk+MAN)
else: css=css+blk
s=s[:i0]+css+s[i1:]
open(P,'w').write(s)
print(len(gencss.splitlines()),'rules')
