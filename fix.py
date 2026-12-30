from pathlib import Path
f=Path('main.ts');s=f.read_text('utf8')
s=s.replace("const slot=b.select('形态处理',[])","const analysis=b.select('本次词形分析（只影响这个位置）',[]);const slot=b.select('形态处理',[])")
s=s.replace('original=data;map=slots(original);', '''original=data;
 // 相同词形可能对应不同格或人称。将本次选择记在句块和词序上，而不是给整个词条指定唯一解释。
 analysis.empty();analysis.createEl('option',{text:'不指定',value:''});
 for(const hit of hits)if(old&&hit.entry.name===existing.value)analysis.createEl('option',{text:hit.label,value:hit.label});
 analysis.parentElement!.hidden=analysis.options.length<2;
 map=slots(original);''')
s=s.replace("check();if(current!==name)ed.replaceRange", """check();const origin=`[[#^${row.id}|原句]] · 第 ${w.ordinal} 词 · `;
 const annotation=analysis.value||(slot.selectedIndex>1?slot.value:'');
 if(annotation||current!==name){const note=rawAnnotation(ed.getValue(),origin,annotation,w.form);if(note!==ed.getValue())ed.setValue(note)}
 if(current!==name)ed.replaceRange""")
s=s.replace('function verbTable', '''function rawAnnotation(raw:string,origin:string,label:string,surface:string){
 const prefix='- '+origin;const items=raw.split('\\n');const pos=items.findIndex(x=>x.startsWith(prefix));
 const line=prefix+surface+' · '+label;
 if(pos>=0){if(label)items[pos]=line;else items.splice(pos,1);return items.join('\\n')}
 if(!label)return raw;
 const header='## 词形消歧';return raw.includes(header)?raw.replace(header,header+'\\n'+line):raw.trimEnd()+'\\n\\n'+header+'\\n'+line+'\\n';
}
function verbTable''')
s=s.replace("const ws=tokens(row.line).filter", "const words=tokens(row.line);if(a===z&&words.some(w=>w.end===a-row.offset)){}const ws=words.filter").replace('if(a===z&&words.some(w=>w.end===a-row.offset)){}','').replace('w.end>a-row.offset);','w.end>=a-row.offset);')
s=s.replace("const existing=b.select", "const existing=b.select").replace("if(candidates.length)existing.selectedIndex=1;", "if(current||hits.length===1)existing.selectedIndex=1;")
s=s.replace('const old=existing.selectedIndex>0,l=', 'const old=existing.selectedIndex>0,l=')
s=s.replace('const n=await this.v().create(examples+t+\'.md\',data);await this.openFile(n)',"await this.v().create(examples+t+'.md',data);new Notice('已摘录 '+t+'，可继续阅读。')")
s=s.replace('if(!this.v().getAbstractFileByPath(courses+u',"if(u===t)throw Error('课文和单元请用不同名称');if(!this.v().getAbstractFileByPath(courses+u")
f.write_text(s,'utf8')
f=Path('core.ts');s=f.read_text('utf8').replace('if(text.trim())picked.push({id,text,from,to});','''// 完整落在选区内的原有链接保留；只截取到半个词时退回纯文字。
  let linked=text;
  for(const w of tokens(line).reverse())if(w.target){const left=visible(w.start),right=visible(w.end);if(left>=from&&right<=to)linked=linked.slice(0,left-from)+line.slice(w.start,w.end)+linked.slice(right-from)}
  if(text.trim())picked.push({id,text:linked,from,to});''');f.write_text(s,'utf8')

