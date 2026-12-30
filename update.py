from pathlib import Path
p=Path('main.ts');s=Path('old-main.ts').read_text('utf8');s='import {Relations,Doc,page,summarize,start} from "./lesson";\n'+s.replace('07 Corpus/Texts/','01 Reading/').replace('01 Courses/Athenaze/','01 Reading/Athenaze/')
s=s.replace('  async onload() {','''  // 所有查询和汇总共用按需构建的关系索引。只访问学习目录，不读取日记或其他仓库。
  async relations(){
   const docs=async(dir:string)=>Promise.all(this.files(dir).map(async f=>{const raw=await this.v().cachedRead(f);return {name:f.basename,raw,meta:meta(raw)}}));
   return new Relations(await docs(examples),await docs(lex),await docs(grammar));
  }
  private timer?:number;private running=false;private again=false;
  private schedule(){window.clearTimeout(this.timer);this.timer=window.setTimeout(()=>this.refresh().catch(problem),900)}
  async refresh(){
   if(this.running){this.again=true;return}this.running=true;
   try{const db=await this.relations();for(const f of this.files(texts)){
    const raw=await this.v().cachedRead(f);if(!raw.includes(start))continue;
    const updated=summarize(f.basename,raw,db);if(updated===raw)continue;
    // 编辑器中存在尚未保存的输入时跳过，下一次保存事件会再次触发。禁止用旧快照覆盖用户笔记。
    const dirty=this.app.workspace.getLeavesOfType?.('markdown').some(l=>l.view instanceof MarkdownView&&l.view.file===f&&l.view.editor.getValue()!==raw);
    if(!dirty)await this.v().process(f,current=>current===raw?updated:current);
   }}finally{this.running=false;if(this.again){this.again=false;this.schedule()}}
  }
  async related(v:MarkdownView){const {row,raw,f,a,z}=this.context(v);
   const ranges=a===z?(row?[{id:row.id,from:0,to:Infinity}]:[]):excerpt(raw,a,z);
   if(!ranges.length)throw Error('请将光标放回原句或选择正文片段');
   const matches=(await this.relations()).find(f.basename,ranges);if(!matches.length){new Notice('没有覆盖此处的例句');return}
   if(matches.length===1)return this.openFile(this.file(examples+matches[0].name+'.md'));
   const b=new Box(this.app,'关联例句 · '+matches.length);for(const m of matches)b.button(m.name,()=>this.openFile(this.file(examples+m.name+'.md')));b.open();
  }
  async onload() {
   this.register(()=>window.clearTimeout(this.timer));
   const watch=(f:{path:string},prev='')=>{if([texts,lex,grammar,examples].some(d=>f.path.startsWith(d)||prev.startsWith(d)))this.schedule()};
   for(const event of ['modify','delete','create'] as const)this.registerEvent(this.v().on(event as 'modify',file=>watch(file)));
   this.registerEvent(this.v().on('rename',watch));this.app.workspace.onLayoutReady(()=>this.schedule());
   this.addCommand({id:'refresh-lessons',name:'刷新阅读笔记汇总',callback:()=>this.refresh().then(()=>new Notice('阅读汇总已检查')).catch(problem)});
''');s=s.replace('    action("scan",','    action("related","查看关联例句（当前句或选区）",v=>this.related(v));\n    action("scan",').replace('["课文回顾", this.review],','["查看关联例句",this.related],["课文回顾", this.review],')
s=s.replace('单元名（已有单元请用相同文件名）','单元编号，如 ATH-1-01A').replace('课文名（默认：单元名-Text）','阅读笔记文件名（默认使用单元编号）').replace('title.value || u + "-Text"','title.value || u').replace('if (this.v().getAbstractFileByPath(texts + t + ".md"))','if (this.v().getMarkdownFiles().some(f=>norm(f.basename)===norm(t)))')
a=s.index('      if (u === t)');b=s.index('      await this.openFile(f);',a);s=s[:a]+'''      const f=await this.v().create(courses+t+'.md',summarize(t,page(u,body,day()),await this.relations()));
'''+s[b:];s=s.replace('unit: meta(raw).来源单元 || "",','unit: `[[${f.basename}]]`,');s=s.replace('      new Notice("已关联 " + name);','''      // 只记用户在本篇主动补录的词形，不从全文反猜第一次学习的日期。
      if(slot.selectedIndex>0&&(old?data!==original:true)){
       const now=ed.getValue();const event='<!-- lexis:form '+JSON.stringify([row.id,w.ordinal,w.form,slot.value])+' -->';
       const at=now.indexOf(start);if(at>=0&&!now.includes(event))ed.replaceRange(event+'\\n',ed.offsetToPos(at),ed.offsetToPos(at));
      }
      new Notice("已关联 " + name);''')
s=s.replace('raw.trimEnd() + "\\n\\n" + header + "\\n" + line + "\\n"','raw.includes(start)?raw.replace(start,header+"\\n"+line+"\\n\\n"+start):raw.trimEnd() + "\\n\\n" + header + "\\n" + line + "\\n"');p.write_text(s,'utf8')
f=Path('lesson.ts');s=f.read_text('utf8').replace(r'释义[：:]\s*([^\n]*?)\s*$',r'释义[：:][ \t]*([^\n]*?)[ \t]*$').replace(r"`[[#^${id}\\|原句]]`.replace('\\|','|')",r'`[[#^${id}|原句]]`');f.write_text(s,'utf8')

