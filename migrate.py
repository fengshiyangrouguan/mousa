from pathlib import Path
import shutil,zipfile,yaml,json,subprocess,re
p=Path(r'E:\Knowledge\语言与文字\古希腊语');d='00 Dashboard/';idx=d+'索引/';plugin='.obsidian/plugins/lexis-reader/';ex='07 Corpus/Sentences/11-84472d.md';old='07 Corpus/Texts/11.md';unit='01 Courses/Athenaze/ATH-1-01A.md';new='01 Reading/Athenaze/11.md';out=Path('../../outputs');guide='Lexis 使用说明.md'
def get(f):return (p/f).read_text('utf8')
assert not get(unit).strip() and not (p/new).exists();original=get(old);source=get(ex);ids=re.findall(r'\^lx-[\w-]+',original);assert len(ids)==5
backup=Path('../before-reading.zip')
if not backup.exists():
 with zipfile.ZipFile(backup,'x',compression=zipfile.ZIP_DEFLATED) as z:
  for f in p.rglob('*'):
   if f.is_file():z.write(f,f.relative_to(p))
# 使用与插件一致的汇总模块，在写入前校验现有两条来源边。
script='''const {page,Relations,summarize}=require('./migrate-core.cjs');const [body,raw]=JSON.parse(require('fs').readFileSync(0,'utf8'));const db=new Relations([{name:'11-84472d',raw,meta:{}}],[],[]);if(db.origins.get('11').length!==2)throw Error('来源编号异常');const view=summarize('11',page('ATH-1-01A',body,'2026-12-29'),db);if(summarize('11',view,db)!==view)throw Error('重复更新不一致');process.stdout.write(view)'''
view=subprocess.check_output(['node','-e',script],input=json.dumps([original.split('# 11\n')[1].strip(),source]).encode()).decode();assert view.count('[[11-84472d]]')==1 and re.findall(r'\^lx-[\w-]+',view)==ids
edits={new:view,ex:source.replace('[[ATH-1-01A]]','[[11]]'),d+guide:Path(guide).read_text('utf8'),d+'使用说明.md':get(d+'使用说明.md').replace('`01 Courses/Athenaze` 使用 [[单元模板]]','`01 Reading/Athenaze` 使用 Lexis 导入课文').replace('`07 Corpus/Texts` 使用 [[课文模板]]','`07 Corpus/Sentences` 存放例句'),d+'00 首页.md':get(d+'00 首页.md').replace('## 下次从这里继续','## 下次从这里继续\n\n[[11|Athenaze I · 01α]]').replace('单元、词条','阅读、词条').replace('第一次打开时各表为空。','')}
base=yaml.safe_load(get(idx+'学习索引.base'));base['views']=[v for v in base['views'] if v['name']!='课文'];base['views'][0]={'type':'table','name':'阅读','order':['file.name','note.单元','note.学习日期'],'filters':'file.inFolder("01 Reading")'};edits[idx+'学习索引.base']=yaml.safe_dump(base,allow_unicode=True,sort_keys=False)
for name in ['manifest.json','styles.css','main.js']:edits[plugin+name]=Path(name).read_text('utf8')
assert get(old)==original and get(ex)==source and not get(unit).strip()
for name,s in edits.items():
 f=p/name;f.parent.mkdir(exist_ok=True,parents=True);f.write_text(s,encoding='utf8')
assert get(new)==view and get(ex).split('## 原文位置')[1]==source.split('## 原文位置')[1]
# 只移除已备份且逐字校验过的旧课文及空单元，目录只在为空时删除。
for name,text in [(old,original),(unit,'')]:
 if get(name)==text:(p/name).unlink()
for name in ['07 Corpus/Texts','01 Courses/Athenaze','01 Courses']:
 folder=p/name
 if folder.is_dir() and not any(folder.iterdir()):folder.rmdir()
shutil.copyfile(guide,out/'Lexis 0.2 使用说明.md')
with zipfile.ZipFile(out/'Lexis-0.2.0.zip','w',compression=zipfile.ZIP_DEFLATED) as z:
 for name in ['manifest.json','main.js','styles.css']:z.write(name,'lexis-reader/'+name)
 for name in ['main.ts','core.ts','lesson.ts','test.cjs','package.json','package-lock.json']:z.write(name,'source/'+name)
 for f in Path('templates').glob('*.md'):z.write(f,'source/'+f.as_posix())
 z.write(guide)
print(view[view.index('<!-- lexis:lesson'):]);print('backup and install verified',get(plugin+'main.js')==Path('main.js').read_text('utf8'))
