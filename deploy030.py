# -*- coding: utf-8 -*-
from pathlib import Path
import zipfile,shutil,sys,subprocess,re,json,yaml
r=Path(r'E:\Knowledge\语言与文字\古希腊语');p=Path('../lexis-030-vault');out=Path('../../outputs');plugin=Path('.obsidian/plugins/lexis-reader');old=Path('02 Lexicon/待补-οἰκεῖ-918d0.md');new=Path('02 Lexicon/οἰκέω.md');rel=Path('06 Relations/构词关系.md');stem=Path('03 Morphology/Stems/STEM-οἰκε-动词.md');par=Path('03 Morphology/Paradigms/Verbs/ε-缩约动词.md');guide=Path('00 Dashboard/Lexis 使用说明.md');py=Path('00 Dashboard/refresh.py');reading=next((r/'01 Reading').rglob('ATH-1-01α*.md')).relative_to(r)
assert not any((r/x).exists() for x in [new,stem,par]);backup=Path('../before-030.zip')
if not backup.exists():
 with zipfile.ZipFile(backup,'x',compression=zipfile.ZIP_DEFLATED) as z:
  for f in r.rglob('*'):
   if f.is_file():z.write(f,f.relative_to(r))
shutil.copytree(r,p,dirs_exist_ok=True)
def get(x):return (p/x).read_bytes().decode('utf8')
def put(x,s):
 (p/x).parent.mkdir(exist_ok=True,parents=True);(p/x).write_bytes(s.encode('utf8'))
s=get(old).replace('οἰkέω','οἰκέω').replace('# οἰkῶ','# οἰκέω（οἰκῶ）');s=re.sub(r'(?m)^状态:[ \t]*\r?$','状态: 已确认',s);s=re.sub(r'\| 第一人称 *\| +\|','| 第一人称 | οἰκῶ |',s,count=1);assert 'οἰk' not in s and '| οἰκῶ |' in s
put(new,s);(p/old).unlink();put(reading,get(reading).replace(old.stem,new.stem));put(stem,'''---
type: stem
词干形式: οἰκε-
词干类型: 动词词干
形态系统: 现在系统
---

# οἰκε- · 现在系统
''');put(par,'''---
type: paradigm
形态系统: 现在系统
---

# ε-缩约动词

非缩约词头以 **-έω** 结尾。这里只描述现在系统，不据此推定其他系统的形式。

## 我学过的缩约规律

''');put(rel,get(rel).rstrip()+f'\n| [[{new.stem}]] | has_stem | [[{stem.stem}]] | 现在系统 |\n| [[{stem.stem}]] | follows_paradigm | [[{par.stem}]] | 现在系统 |\n');
# 旧索引器只处理既有关系，范式解析由 Lexis 统一处理，避免两套程序重复写入。
put(py,get(py).replace(" links=re.findall(r'\\[\\[([^\\]]+)\\]\\]',line)"," # 范式由 Lexis 负责同系统继承与双向显示，不在这里重复生成。\n if len(cols)>1 and cols[1]=='follows_paradigm':continue\n links=re.findall(r'\\[\\[([^\\]]+)\\]\\]',line)"));assert 'follows_paradigm' in get(py)
subprocess.run([sys.executable,'-X','utf8',p/py],check=True)
script='''const {render,resolve}=require('./pm.cjs');const [rel,notes]=JSON.parse(require('fs').readFileSync(0,'utf8'));const views=resolve(rel,notes);process.stdout.write(JSON.stringify(notes.map(n=>render(n.raw,views.get(n.name)))))'''
notes=[{'name':f.stem,'kind':k,'system':None if f==new else '现在系统','raw':get(f)} for f,k in zip([new,stem,par],['verb','stem','paradigm'])];result=json.loads(subprocess.check_output(['node','-e',script],input=json.dumps([get(rel),notes]).encode()));
for f,s in zip([new,stem,par],result):put(f,s)
assert '继承自' in get(new) and '[[οἰκέω]]' in get(par) and '[[οἰκέω|οἰκεῖ]]' in get(reading)
for k in ['初见词形','首见例句','首见时间','首见单元','学习日期']:assert yaml.safe_load(get(new).split('---')[1])[k]==yaml.safe_load((r/old).read_text('utf8').split('---')[1])[k]
put(guide,get(guide).replace('## 0.2.2 ·','''## 0.3 · 变位范式

在动词或动词词干上右键「Lexis · 选择变位范式」。尚无词干时直接指定；已建词干时可在词干上设默认值，词条改选「继承同系统词干」。同一系统直接指定优先，不跨系统。关联写入 [[构词关系]] 的 `follows_paradigm` 行，最后一列写形态系统。词条、词干和范式页底部为派生索引。词条与词干的 `has_stem` 仍在关系表中建立。

在 `03 Morphology/Paradigms/Verbs` 新建范式，属性「形态系统」填如「现在系统」。不为每个词重复填写缩约类型。只把学过的形式写进变位表，范式不会自动补表。参见 [[οἰκέω]]、[[ε-缩约动词]]。

## 0.2.2 ·'''))
files=['main.js','manifest.json','styles.css'];
for f in files:shutil.copyfile(f,p/plugin/f)
changes=[new,reading,stem,par,rel,py,guide,*[plugin/f for f in files]]
with zipfile.ZipFile(backup) as z:
 for x in [old,*changes]:
  if (r/x).exists():assert z.read(x.as_posix())==(r/x).read_bytes(),x
for x in changes:
 (r/x).parent.mkdir(exist_ok=True,parents=True);shutil.copyfile(p/x,r/x);assert (p/x).read_bytes()==(r/x).read_bytes()
with zipfile.ZipFile(backup) as z:assert z.read(old.as_posix())==(r/old).read_bytes()
(r/old).unlink()
with zipfile.ZipFile(out/'Lexis-0.3.0.zip','w',compression=zipfile.ZIP_DEFLATED) as z:
 for f in files:z.write(f,'lexis-reader/'+f)
 for f in ['main.ts','core.ts','lesson.ts','paradigm.ts','test.cjs','package.json','package-lock.json']:z.write(f,'source/'+f)
 for f in Path('templates').glob('*.md'):z.write(f,'source/'+f.as_posix())
 z.write(r/guide,guide.name);z.write(r/py,'compat/refresh.py')
print(get(new)[-320:])
