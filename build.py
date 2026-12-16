"""Build portable one-file edition, including all image assets."""
import json,base64,pathlib
p=pathlib.Path(__file__).resolve().parent/'docs'
assets={'art/'+f.name:'data:image/webp;base64,'+base64.b64encode(f.read_bytes()).decode() for f in sorted((p/'art').glob('*.webp'))}
html=(p/'index.html').read_text().replace('<link rel="stylesheet" href="style.css">','<style>'+(p/'style.css').read_text().replace('art/cover.webp',assets.pop('art/cover.webp'))+'</style>')
for f in ['config.js','data.js','game.js']:
 js=(p/f).read_text().replace("img=k=>'art/'+k+'.webp'","img=k=>assetList['art/'+k+'.webp']")
 html=html.replace('<script src="'+f+'"></script>','<script>'+('const assetList='+json.dumps(assets)+';' if f=='config.js' else '')+js+'</script>')
pathlib.Path('NoSchoolRules.html').write_text(html)
