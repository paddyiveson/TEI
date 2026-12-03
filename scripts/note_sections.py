import re,html,sys
def secs(slug):
    s=open(f'/home/user/TEI/hub/suite/notes/{slug}.html').read()
    i=s.find('<body');b=re.sub(r'<script.*?</script>|<style.*?</style>|<svg.*?</svg>|<!--.*?-->','',s[i:],flags=re.S)
    parts=re.split(r'(<h2[^>]*>.*?</h2>)',b,flags=re.S)
    out=[]
    for k in range(1,len(parts),2):
        h=html.unescape(re.sub(r'<[^>]+>','',parts[k])).strip()
        body=parts[k+1] if k+1<len(parts) else ''
        ps=[html.unescape(re.sub(r'\s+',' ',re.sub(r'<[^>]+>',' ',p))).strip() for p in re.findall(r'<p[^>]*>(.*?)</p>',body,flags=re.S)]
        lis=[html.unescape(re.sub(r'\s+',' ',re.sub(r'<[^>]+>',' ',p))).strip() for p in re.findall(r'<li[^>]*>(.*?)</li>',body,flags=re.S)]
        out.append((h,[p for p in ps if len(p)>40],lis))
    return out
if __name__=='__main__':
    for slug in sys.argv[1:]:
        print('==',slug)
        for h,ps,lis in secs(slug): print(' -',h[:70],'| p:',len(ps),'li:',len(lis))
