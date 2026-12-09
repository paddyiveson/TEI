# Light theme generator for the Wealth OS mock. Run after editing the dark styles:
#   python3 mock/wealth-os/tools/light.py
# It rewrites the "Light theme (generated)" block from the dark styles. Hand-tuned light rules
# live after it in "Light theme (hand)". Everything generated sits in
#   @scope (body.th-l) to (<feature cards>)
# so dark feature cards keep their dark-mode styling inside light mode.
import re,colorsys,os
P=os.path.join(os.path.dirname(os.path.abspath(__file__)),'..','index.html')
FEATURE='.wtg > button'          # dark feature cards; extend as pages roll out
s=open(P).read()
A='/* ===== Light theme (generated) ===== */';Z='/* ===== Light theme end ===== */'
if A in s: s=s[:s.index(A)]+s[s.index(Z)+len(Z):]
i0=s.index('<style>')+7;i1=s.index('</style>');css=s[i0:i1]
MAN='/* ===== Light theme (hand) ===== */'
base=css[:css.index(MAN)] if MAN in css else css

# palette
PAGE='F6F7F9';CARD='FFFFFF';TILE='EEF0F3';LINE='E5E8ED';LINE2='D5DAE2'
T1='0E1726';T2='4A5568';T3='6B7484'
ACC='3E63A8';ACCT='1F3D7A';GAIN='1F7A45';LOSS='B4361F'
FIX={
 # champagne -> accent
 'E8D3A2':ACC,'E8D6A8':ACC,'C8B78F':'7C93BF','DCCDA8':ACCT,'1A1A12':'FFFFFF',
 # light text -> solid dark text
 'EEF2F8':T1,'F2F5FA':T1,'F4F6FA':'FFFFFF','FFF':T1,'FFFFFF':T1,
 'C3CDDC':T2,'D6DDE8':'2D3748','D4DCE8':'2D3748','DCE3EE':'2D3748','DDE4EE':'2D3748','C9D6EA':'2D3748','97A6BC':T3,'8494AC':T3,
 # data neutrals
 '8FA0B8':'8A94A6','8FA5C6':'6F89B4','AFBDD4':'9DB0CF','8E98AC':'7A8597','7E899E':'7A8597','66718A':'A3ACBB','535D74':'C5CCD6','56637A':'7A8597','6E7A90':'7A8597',
 # surfaces
 '070F1D':PAGE,'0B1729':PAGE,'101D33':PAGE,'050B15':PAGE,'11233F':CARD,'14223A':CARD,'1B2B46':CARD,'18305A':CARD,'0B1830':CARD,'0F1E34':CARD,'13203A':CARD,'3A4660':TILE,
 # status
 '9FD0A8':GAIN,'9CBDA6':GAIN,'EBA48E':LOSS,'DDA594':LOSS,'EBC3B6':LOSS,'0F2416':'E7F3EC',
 '000':T1,'000000':T1}
def rgb(h):return tuple(int(h[i:i+2],16) for i in (0,2,4))
LIGHTS=[(190,208,236),(255,255,255),(238,242,248),(195,205,220),(174,187,208)]
DARKS=[(0,0,0),(5,11,21),(3,8,16),(3,7,14),(6,14,27),(7,15,29)]
ALPHA={(232,211,162):rgb(ACC),(232,214,168):rgb(ACC),(200,183,143):rgb(ACC),(143,165,198):rgb(ACC),
 (156,189,166):rgb(GAIN),(159,208,168):rgb(GAIN),(221,165,148):rgb(LOSS)}
def hx(t):return '#%02X%02X%02X'%t
def gen(r,g,b):
  h,l,sa=colorsys.rgb_to_hls(r/255,g/255,b/255)
  if l<.35: l2=1-l*.3; sa=sa*.3
  elif l>.6: l2=min(.14+(1-l)*1.1,.46)
  else: l2=l
  return tuple(round(x*255) for x in colorsys.hls_to_rgb(h,l2,sa))
def fmt(c,a):
  if a>=.999:return hx(c)
  return 'rgba(%d,%d,%d,%s)'%(c[0],c[1],c[2],('%.3f'%a).rstrip('0').rstrip('.') or '0')
def mapc(t,prop):
  if t.startswith('#'):
    k=t[1:].upper()
    if len(k)==3:k3=k;k=''.join(c*2 for c in k)
    else:k3=None
    if k in FIX:return '#'+FIX[k]
    if k3 and k3 in FIX:return '#'+FIX[k3]
    return hx(gen(*rgb(k)))
  n=re.findall(r'[\d.]+',t)
  r,g,b=map(int,map(float,n[:3]));a=float(n[3]) if len(n)>3 else 1
  c=(r,g,b)
  if c in LIGHTS:
    # see-through light tints on dark become solid light-mode values
    if prop=='color':return '#'+(T2 if a>=.6 else T3)
    if prop.startswith('background'):return '#'+(CARD if a<=.1 else TILE)
    if 'shadow' in prop or 'border' in prop or prop.startswith('outline'):return '#'+(LINE if a<=.16 else LINE2)
    if prop in('stroke','fill','stop-color'):return '#'+(LINE2 if a<=.3 else '8A94A6')
    return fmt(rgb(T1),min(1,a*.6))
  if c in DARKS:
    if prop.startswith('background'):return fmt((246,247,249),max(a,.9))
    return fmt((16,24,40),min(.12,a*.15))   # shadows become faint
  if c in ALPHA:
    if prop=='color':return fmt(ALPHA[c],1)
    return fmt(ALPHA[c],a)
  return fmt(gen(r,g,b),a)
CRE=re.compile(r'#[0-9A-Fa-f]{6}\b|#[0-9A-Fa-f]{3}\b|rgba?\(\s*\d+\s*,\s*\d+\s*,\s*\d+\s*(?:,\s*[\d.]+\s*)?\)')
BODYC=re.compile(r'^\.(cp-|dev-|adv-on|tc-|cc-|wp-|dt-|st-|ci-|dn-|rv-open|pg-|th-)')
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
  if sel in(':root','html','body'):return ':scope'
  if sel.startswith('html '):sel=sel[5:]
  if sel.startswith('body'):return ':scope'+sel[4:]
  if BODYC.match(sel):return ':scope'+sel
  return ':scope '+sel
RAD=re.compile(r'radial-gradient\((?:[^()]|\([^()]*\))*\)\s*,?\s*')
def walk(t):
  i=0;res=[]
  while i<len(t):
    j=t.find('{',i)
    if j<0:break
    head=t[i:j].strip()
    d=1;k=j+1
    while d:
      if t[k]=='{':d+=1
      elif t[k]=='}':d-=1
      k+=1
    body=t[j+1:k-1];i=k
    if head.startswith('@media') or head.startswith('@supports'):
      inner=walk(body)
      if inner:res.append(head+'{'+inner+'}')
      continue
    if head.startswith('@'):continue
    nd=[]
    for dcl in [x for x in re.split(r';(?![^(]*\))',body) if x.strip()]:
      if ':' not in dcl:continue
      p,v=dcl.split(':',1);p=p.strip()
      imp='!important' if '!important' in v else ''
      v=v.replace('!important','').strip()
      if p=='color' and 'var(--champ)' in v:nd.append('color:#'+ACCT+imp);continue
      if not CRE.search(v):continue
      if p.startswith('background'):
        v=RAD.sub('',v).strip().rstrip(',') or 'none'          # no glows on light
        # tinted status gradients (the safety-net glow) become plain white
        if 'gradient' in v and re.search(r'rgba\(\s*(221,\s*165,\s*148|156,\s*189,\s*166|232,\s*211,\s*162)',v):nd.append(p+':#'+CARD+imp);continue
        if not CRE.search(v):nd.append(p+':'+v+imp);continue
      v2=CRE.sub(lambda m:mapc(m.group(0),p),v)
      nd.append(p+':'+v2+imp)
    if not nd:continue
    sels=[x for x in (pre(q) for q in splitsel(head)) if x]
    if sels:res.append(','.join(sels)+'{'+';'.join(nd)+'}')
  return '\n'.join(res)
gencss=walk(re.sub(r'/\*.*?\*/','',base,flags=re.S))
blk='\n'+A+'\n@scope (body.th-l) to ('+FEATURE+') {\n'+gencss+'\n}\n'+Z+'\n'
css=s[i0:i1]
css=css.replace(MAN,blk+MAN) if MAN in css else css+blk
s=s[:i0]+css+s[i1:]
open(P,'w').write(s)
print(len(gencss.splitlines()),'rules')
