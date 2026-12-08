/* ============================================================
   The Middle → Senior .NET Developer Handbook — reader app
   Self-contained: custom Markdown renderer, highlighter,
   navigation, search, and English / Ukrainian editions.
   ============================================================ */
(function () {
"use strict";
function readSetting(key, fallback){ try{ return localStorage.getItem(key)||fallback; }catch(e){ return fallback; } }
function writeSetting(key, value){ try{ localStorage.setItem(key,value); }catch(e){} }
var EN_BOOK = window.BOOK || [];
var editions = {en:EN_BOOK, uk:window.BOOK_UK || []};
// A saved choice wins; otherwise follow the browser's language, falling back to English.
var wantedLanguage = readSetting("site_lang", /^uk\b/i.test(navigator.language||"")?"uk":"en");
if(!editions[wantedLanguage]) wantedLanguage="en";
// Start on the English edition; the boot moves to the wanted one once its bundle has loaded.
var language = "en";
var BOOK = EN_BOOK;
// Only the English bundle is in index.html. Another edition is ~4 MB, so it loads on demand,
// through a <script> tag (not an XHR) so the site still opens from file://.
function loadEdition(lang, done){
  if(editions[lang].length) return done();
  var s=document.createElement("script");
  s.src="content."+lang+".js";
  s.onload=function(){ editions.uk=window.BOOK_UK||[]; done(); };
  s.onerror=function(){ done(); };   // missing or unreachable: the caller stays on English
  document.head.appendChild(s);
}
var UI = {
  en: {
    brand:".NET Handbook", menu:"Toggle navigation", search:"Search chapters…",
    contents:"Table of contents", outline:"On this page", language:"Switch site language",
    ukrainian:"Ukrainian site language",
    footer:"Self-contained handbook · available offline in English and Ukrainian.",
    wnTitle:"What's new", wnOpen:"Open the What's New page", wnClose:"Got it",
    copy:"Copy", copied:"Copied!", reset:"Reset progress", resetDone:"Progress reset",
    resume:"Continue where you got to", readOrder:"Read it in order", browse:"Browse chapters",
    chapters:"chapters", chapter:"Chapter", appendix:"Appendix", previous:"← Previous",
    next:"Next →", noResults:"No results",
    swipeHint:"Tip: swipe right for chapters, left for the sections of this page.",
    reading:"Reading settings", theme:"Theme",
    themeHint:"Light and Paper suit a lit room; Dark suits a dim room at night. Auto follows your device.",
    auto:"Auto", light:"Light", paper:"Paper", dark:"Dark",
    textSize:"Text size", smaller:"Smaller text", larger:"Larger text",
    font:"Font", sans:"Sans", wide:"Wide", serif:"Serif",
    syncLbl:"Sync progress between devices",
    syncHint:"Enter a nickname. The same nickname on another device syncs the same progress. There is no password, so anyone who types it sees your progress.",
    syncNick:"Nickname", syncJoin:"Connect", syncNow:"Sync now", syncStop:"Turn off",
    syncNew:"There is no “{nick}” yet. Create it?", syncCreate:"Create", syncCancel:"Cancel", syncAs:"Connected as",
    syncBusy:"Syncing…", syncDone:"Synced", syncFailed:"Sync failed. It will retry on the next change.",
    syncBadNick:"Use 3–32 letters, digits, _ . or -.",
    bookmark:"Bookmark: drag it, or use the up and down arrow keys, to move it"
  },
  uk: {
    brand:"Довідник .NET", menu:"Показати або приховати навігацію", search:"Шукати розділи…",
    contents:"Зміст", outline:"На цій сторінці", language:"Змінити мову сайту",
    ukrainian:"Українська мова сайту",
    footer:"Самодостатній довідник · доступний українською та англійською офлайн.",
    wnTitle:"Що нового", wnOpen:"Відкрити сторінку «Що нового»", wnClose:"Зрозуміло",
    copy:"Копіювати", copied:"Скопійовано!", reset:"Скинути прогрес", resetDone:"Прогрес скинуто",
    resume:"Продовжити з місця, де зупинилися", readOrder:"Читайте послідовно", browse:"Усі розділи",
    chapters:"розділів", chapter:"Розділ", appendix:"Додаток", previous:"← Назад",
    next:"Далі →", noResults:"Нічого не знайдено",
    swipeHint:"Порада: проведіть праворуч, щоб побачити розділи, і ліворуч — щоб побачити зміст цієї сторінки.",
    reading:"Налаштування читання", theme:"Тема",
    themeHint:"«Світла» і «Папір» — для освітленої кімнати, «Темна» — для тьмяного світла ввечері. «Авто» повторює налаштування пристрою.",
    auto:"Авто", light:"Світла", paper:"Папір", dark:"Темна",
    textSize:"Розмір тексту", smaller:"Менший текст", larger:"Більший текст",
    font:"Шрифт", sans:"Без засічок", wide:"Широкий", serif:"Із засічками",
    syncLbl:"Синхронізація прогресу між пристроями",
    syncHint:"Введіть нік. Той самий нік на іншому пристрої синхронізує той самий прогрес. Пароля немає, тож будь-хто, хто введе цей нік, побачить ваш прогрес.",
    syncNick:"Нік", syncJoin:"Підключити", syncNow:"Синхронізувати", syncStop:"Вимкнути",
    syncNew:"Ніка «{nick}» ще немає. Створити?", syncCreate:"Створити", syncCancel:"Скасувати", syncAs:"Підключено як",
    syncBusy:"Синхронізація…", syncDone:"Синхронізовано", syncFailed:"Не вдалося синхронізувати. Повторимо після наступної зміни.",
    syncBadNick:"Від 3 до 32 літер, цифр, _ . або -.",
    bookmark:"Закладка: перетягніть її або скористайтеся стрілками вгору й вниз, щоб перемістити"
  }
};
function ui(key){ return UI[language][key]; }
function localizeShell(){
  document.documentElement.lang=language;
  ["menuBtn", "readerBtn", "outlineBtn", "sizeDown", "sizeUp"].forEach(function(id){
    var el=document.getElementById(id);
    var label=ui({menuBtn:"menu", readerBtn:"reading", outlineBtn:"outline", sizeDown:"smaller", sizeUp:"larger"}[id]);
    el.title=label; el.setAttribute("aria-label",label);
  });
  document.getElementById("readerPanel").setAttribute("aria-label",ui("reading"));
  var bmLabel=document.getElementById("bookmark");
  bmLabel.title=ui("bookmark"); bmLabel.setAttribute("aria-label",ui("bookmark"));
  var panelText={rpThemeLbl:"theme", rpThemeHint:"themeHint", rpSizeLbl:"textSize", rpFontLbl:"font",
    "theme-auto":"auto", "theme-light":"light", "theme-paper":"paper", "theme-dark":"dark",
    "font-sans":"sans", "font-wide":"wide", "font-serif":"serif"};
  Object.assign(panelText,{syncLbl:"syncLbl", syncHint:"syncHint", syncJoin:"syncJoin",
    syncNow:"syncNow", syncStop:"syncStop", syncCreate:"syncCreate", syncCancel:"syncCancel"});
  Object.keys(panelText).forEach(function(id){ document.getElementById(id).textContent=ui(panelText[id]); });
  document.getElementById("syncInput").placeholder=ui("syncNick");
  document.getElementById("syncInput").setAttribute("aria-label",ui("syncNick"));
  renderSync();
  document.getElementById("brandHome").textContent=ui("brand");
  document.getElementById("search").placeholder=ui("search");
  document.getElementById("search").setAttribute("aria-label",ui("search"));
  document.getElementById("sidebar").setAttribute("aria-label",ui("contents"));
  document.getElementById("outline").setAttribute("aria-label",ui("outline"));
  document.getElementById("languageSwitch").title=ui("language");
  var toggle=document.getElementById("languageToggle");
  toggle.checked=language==="uk"; toggle.setAttribute("aria-label",ui("ukrainian"));
  ["footerText", "wnTitle", "wnOpen", "wnClose"].forEach(function(id){
    document.getElementById(id).textContent=ui(id==="footerText"?"footer":id);
  });
}
var bySlug = {};
function indexBook(){
  bySlug={};
  BOOK.forEach(function(c,i){ c.index=i; bySlug[c.slug]=c; });
}
indexBook();
// Old chapter addresses (from before the book became Part 1 + Part 2) -> where they live now,
// so bookmarks, shared links and old What's New entries still open the right chapter.
var ALIASES = window.ALIASES || {};
function resolveSlug(s){ return bySlug[s] ? s : (ALIASES[s] && bySlug[ALIASES[s]] ? ALIASES[s] : s); }

// The id render() gives a heading. Kept in one place so the section index below and the
// rendered DOM can never disagree about what "#some-heading" refers to.
function headingSlug(txt){
  return (txt.toLowerCase().replace(/[^\w\s-]/g,"").replace(/[\s_]+/g,"-").replace(/^-+|-+$/g,""))||"section";
}
// Section id -> the chapter that contains it, so a link such as "#exception-handling-strategy"
// can open the right chapter *and* land on that section. Ids that occur in more than one
// chapter (there are a handful, e.g. "summary") are left out rather than guessed at.
var headingOwner=(function(){
  var owner={}, dupe={};
  EN_BOOK.forEach(function(c){
    var used={};
    (c.md.match(/^#{1,6}[ \t]+.*$/gm)||[]).forEach(function(line){
      var base=headingSlug(line.replace(/^#{1,6}[ \t]+/,"").trim());
      used[base]=(used[base]||0)+1;
      var id=used[base]===1?base:base+"-"+used[base];
      if(owner.hasOwnProperty(id)){ if(owner[id]!==c.slug) dupe[id]=1; }
      else owner[id]=c.slug;
    });
  });
  Object.keys(dupe).forEach(function(k){ delete owner[k]; });
  return owner;
})();

var S0 = String.fromCharCode(1), S1 = String.fromCharCode(2); // inline-code placeholders

/* ---------------- Markdown → HTML ---------------- */
function esc(s){return s.replace(/&/g,"&amp;").replace(/</g,"&lt;").replace(/>/g,"&gt;");}
function escAttr(s){return esc(s).replace(/"/g,"&quot;");}

function inline(text){
  var codes=[];
  text=text.replace(/`([^`]+)`/g,function(_,c){codes.push(c);return S0+(codes.length-1)+S1;});
  text=esc(text);
  // links [t](u)
  text=text.replace(/\[([^\]]+)\]\(([^)\s]+)(?:\s+"[^"]*")?\)/g,function(_,t,u){
    return '<a href="'+escAttr(u)+'"'+(/^https?:/.test(u)?' target="_blank" rel="noopener"':'')+'>'+t+'</a>';
  });
  // bold, italic, strikethrough
  text=text.replace(/\*\*([^*]+)\*\*/g,'<strong>$1</strong>');
  text=text.replace(/(^|[^\w*])\*([^*\n]+)\*(?!\w)/g,'$1<em>$2</em>');
  text=text.replace(/(^|[^\w_])_([^_\n]+)_(?!\w)/g,'$1<em>$2</em>');
  text=text.replace(/~~([^~]+)~~/g,'<del>$1</del>');
  // restore inline code
  text=text.replace(new RegExp(S0+"(\\d+)"+S1,"g"),function(_,i){return '<code>'+esc(codes[+i])+'</code>';});
  return text;
}

/* ---------------- Syntax highlighting (single-pass tokenizer) ---------------- */
var CS_KW=("abstract as async await base bool break byte case catch char checked class const continue "+
  "decimal default delegate do double else enum event explicit extern false finally fixed float for foreach "+
  "get goto if implicit in int interface internal is lock long namespace new null object operator out override "+
  "params private protected public readonly record ref return sbyte sealed set short sizeof stackalloc static "+
  "string struct switch this throw true try typeof uint ulong unchecked unsafe ushort using var virtual void "+
  "volatile while yield with when nameof and or not init required scoped file global dynamic value from where "+
  "select group into orderby let join on equals by ascending descending await Task").trim().split(/\s+/).join("|");

var CODE_RE=new RegExp(
  "(\\/\\/[^\\n]*|\\/\\*[\\s\\S]*?\\*\\/)"+                                                    // 1 comment
  "|(@\\$?\"(?:[^\"]|\"\")*\"|\\$?\"(?:\\\\.|[^\"\\\\\\n])*\"|'(?:\\\\.|[^'\\\\\\n])*')"+       // 2 string
  "|(\\b0[xX][0-9a-fA-F]+\\b|\\b\\d[\\d_]*(?:\\.\\d+)?(?:[eE][+-]?\\d+)?[fFdDmMlLuU]*\\b)"+     // 3 number
  "|(\\b(?:"+CS_KW+")\\b)"+                                                                     // 4 keyword
  "|([A-Za-z_][A-Za-z0-9_]*)(?=\\s*\\()"+                                                       // 5 fn call
  "|(\\b[A-Z][A-Za-z0-9_]*\\b)","g");                                                           // 6 type
var SHELL_RE=/(#[^\n]*)|("(?:\\.|[^"\\\n])*"|'(?:[^'\n])*')|(\b\d[\d.]*\b)/g;
var MIN_RE=/("(?:\\.|[^"\\\n])*")|(\b-?\d[\d.]*\b)/g;
var CODE_CLASSES=["tok-com","tok-str","tok-num","tok-kw","tok-fn","tok-type"];
var SHELL_CLASSES=["tok-com","tok-str","tok-num"];
var MIN_CLASSES=["tok-str","tok-num"];
var LANG_SHELL=/^(bash|sh|shell|console|zsh|dockerfile|docker|yaml|yml|ini|toml|makefile|make|powershell|ps1|nginx|conf|properties|env|diff|http)$/;
var LANG_CODE=/^(csharp|cs|c#|c|cpp|java|javascript|js|jsx|typescript|ts|tsx|go|golang|rust|rs|python|py|php|kotlin|swift|scala|sql|razor|cshtml)$/;

function scan(code, re, classes){
  var out="",last=0,m; re.lastIndex=0;
  while((m=re.exec(code))){
    if(m.index>last) out+=esc(code.slice(last,m.index));
    var cls=null;
    for(var g=1; g<m.length; g++){ if(m[g]!=null){ cls=classes[g-1]; break; } }
    out += cls ? '<span class="'+cls+'">'+esc(m[0])+'</span>' : esc(m[0]);
    last=m.index+m[0].length;
    if(m[0].length===0) re.lastIndex++;
  }
  out+=esc(code.slice(last));
  return out;
}
function highlight(code, lang){
  lang=(lang||"").toLowerCase();
  if(LANG_SHELL.test(lang)) return scan(code,SHELL_RE,SHELL_CLASSES);
  if(LANG_CODE.test(lang))  return scan(code,CODE_RE,CODE_CLASSES);
  return scan(code,MIN_RE,MIN_CLASSES);
}

var usedIds={}, headingAnchors=null, headingIndex=0;
function render(md){
  var lines=md.replace(/\r\n/g,"\n").split("\n");
  var html=[], i=0;
  function flushPara(buf){ if(buf.length){ html.push("<p>"+inline(buf.join(" "))+"</p>"); } }
  while(i<lines.length){
    var line=lines[i];
    var fm=line.match(/^```(\w*)/);
    if(fm){
      var lang=fm[1]||"", code=[]; i++;
      while(i<lines.length && !/^```/.test(lines[i])){ code.push(lines[i]); i++; }
      i++;
      var body=highlight(code.join("\n"),lang);
      html.push('<div class="codeblock">'+(lang?'<span class="lang">'+esc(lang)+'</span>':'')+
        '<button class="copy" type="button">'+ui("copy")+'</button><pre tabindex="0"><code>'+body+'</code></pre></div>');
      continue;
    }
    var hm=line.match(/^(#{1,6})\s+(.*)$/);
    if(hm){
      var lvl=hm[1].length, txt=hm[2].trim();
      var base=headingSlug(txt);
      usedIds[base]=(usedIds[base]||0)+1;
      var slug=usedIds[base]===1?base:base+"-"+usedIds[base];
      if(headingAnchors) slug=headingAnchors[headingIndex++]||slug;
      html.push("<h"+lvl+' id="'+slug+'">'+inline(txt)+"</h"+lvl+">");
      i++; continue;
    }
    if(/^(-{3,}|\*{3,}|_{3,})\s*$/.test(line)){ html.push("<hr>"); i++; continue; }
    // Collapsible blocks: a small, deliberate raw-HTML allowlist so exercise
    // answers can be hidden. Everything else stays escaped (see inline()).
    var sm=line.trim().match(/^<summary>(.*)<\/summary>$/i);
    if(sm){ html.push("<summary>"+inline(sm[1])+"</summary>"); i++; continue; }
    if(/^<\/?(details|summary)(\s[^>]*)?>$/i.test(line.trim())){ html.push(line.trim()); i++; continue; }
    if(/^\s*\|.*\|\s*$/.test(line) && i+1<lines.length && /^\s*\|?[\s:|-]+\|[\s:|-]*$/.test(lines[i+1]) && lines[i+1].indexOf("-")>=0){
      var head=splitRow(line);
      i+=2;
      var rows=[];
      while(i<lines.length && /^\s*\|.*\|\s*$/.test(lines[i])){ rows.push(splitRow(lines[i])); i++; }
      var t='<div class="table-wrap"><table><thead><tr>';
      head.forEach(function(h){t+="<th>"+inline(h)+"</th>";});
      t+="</tr></thead><tbody>";
      rows.forEach(function(r){t+="<tr>";head.forEach(function(_,ci){t+="<td>"+inline(r[ci]||"")+"</td>";});t+="</tr>";});
      t+="</tbody></table></div>"; html.push(t); continue;
    }
    if(/^>\s?/.test(line)){
      var q=[];
      while(i<lines.length && /^>\s?/.test(lines[i])){ q.push(lines[i].replace(/^>\s?/,"")); i++; }
      html.push("<blockquote>"+render(q.join("\n"))+"</blockquote>");
      continue;
    }
    if(/^\s*([-*+]|\d+\.)\s+/.test(line)){
      var listHtml=parseList(lines,i);
      html.push(listHtml.html); i=listHtml.next; continue;
    }
    if(/^\s*$/.test(line)){ i++; continue; }
    var para=[];
    while(i<lines.length && !/^\s*$/.test(lines[i]) && !/^```/.test(lines[i]) &&
          !/^(#{1,6})\s/.test(lines[i]) && !/^>\s?/.test(lines[i]) &&
          !/^\s*([-*+]|\d+\.)\s+/.test(lines[i]) && !/^\s*\|.*\|\s*$/.test(lines[i]) &&
          !/^(-{3,}|\*{3,})\s*$/.test(lines[i]) &&
          !/^<\/?(details|summary)(\s[^>]*)?>/i.test(lines[i].trim())){
      para.push(lines[i]); i++;
    }
    // A pipe-delimited line without a table separator (or an unsupported HTML
    // line) is plain text. Always consume it so malformed Markdown cannot freeze
    // the reader while opening or switching a chapter.
    if(!para.length){ para.push(lines[i]); i++; }
    flushPara(para);
  }
  return html.join("\n");
}
function splitRow(line){
  var s=line.trim().replace(/^\|/,"").replace(/\|$/,"");
  var cells=[],cur="",j=0;
  for(;j<s.length;j++){ if(s[j]==="\\"&&s[j+1]==="|"){cur+="|";j++;} else if(s[j]==="|"){cells.push(cur.trim());cur="";} else cur+=s[j]; }
  cells.push(cur.trim()); return cells;
}
function indentOf(s){var m=s.match(/^(\s*)/);return m[1].replace(/\t/g,"  ").length;}
function parseList(lines,start){
  var baseIndent=indentOf(lines[start]);
  var ordered=/^\s*\d+\.\s/.test(lines[start]);
  var out="<"+(ordered?"ol":"ul")+">";
  var i=start;
  while(i<lines.length){
    var line=lines[i];
    if(/^\s*$/.test(line)){
      if(i+1<lines.length && /^\s*([-*+]|\d+\.)\s+/.test(lines[i+1]) && indentOf(lines[i+1])>=baseIndent){ i++; continue; }
      break;
    }
    if(!/^\s*([-*+]|\d+\.)\s+/.test(line)) break;
    var ind=indentOf(line);
    if(ind<baseIndent) break;
    if(ind>baseIndent){
      var nested=parseList(lines,i);
      out=out.replace(/<\/li>$/,"")+nested.html+"</li>";
      i=nested.next; continue;
    }
    var content=line.replace(/^\s*([-*+]|\d+\.)\s+/,"");
    out+="<li>"+inline(content)+"</li>";
    i++;
  }
  out+="</"+(ordered?"ol":"ul")+">";
  return {html:out,next:i};
}

/* ---------------- App shell / routing ---------------- */
var content=document.getElementById("content");
var navEl=document.getElementById("nav");
var outlineEl=document.getElementById("outline");
var current=null;
var pendingFind=null, pendingResume=null, pendingSection=null;

/* ---------------- One book: Part 1, then Part 2 ----------------
   The sidebar lists every page in reading order, grouped by build_site.py's sidebar sections
   (Part 1, then Part 2's sections); the pager walks the same sequence. */
var _saveT;
// Per-chapter reading *progress* — a percent, a sticky "finished" flag, and the index of
// the block you had reached — drives the sidebar bars, ✓ marks, and the Continue button.
// Nothing here is restored automatically: chapters always open at the top, and you return
// to where you got to only by asking for it. The stored block index is kept in step with
// the high-water percent, so Continue always lands at the point the bar is showing.
function topBlockIndex(){
  var kids=content.children;
  for(var i=0;i<kids.length;i++){
    if(kids[i].getBoundingClientRect().bottom>140) return i;
  }
  return 0;
}
function readPct(){
  var h=document.documentElement;
  var max=h.scrollHeight-h.clientHeight;
  return max>0?Math.min(100,Math.round(h.scrollTop/max*100)):0;
}
function saveProgress(){ bmFlush(); if(!current) return; try{
  var prev=savedPos(current.slug), was=(prev&&typeof prev.p==="number")?prev.p:0;
  var now=readPct();
  // Progress is one-way: it records how far you have got, not where you are now.
  // Scrolling back up — or reopening a chapter at the top, which is what always
  // happens — must never wind the bar backwards.
  var p=Math.max(now, was);
  // Only advance the resume point when the bar advances, so the two never disagree.
  var i=(now>=was||!prev||typeof prev.i!=="number")?topBlockIndex():prev.i;
  // "finished" is sticky too: once a chapter has been read to the end, it stays ✓
  var done=((prev&&prev.d)||p>=97)?1:0;
  // "t" (ms) stamps the last real change, so a reset made on one device can beat older
  // progress from another when the devices sync (see "Cross-device sync" below).
  var changed=!prev||prev.p!==p||prev.d!==done||prev.i!==i||prev.z;
  localStorage.setItem("pos:"+current.slug, JSON.stringify({p:p, d:done, i:i, t:changed?Date.now():(prev.t||0)}));
  updateNavProgress(current.slug);
  if(changed) syncSchedule();
}catch(e){} }
function hasProgress(slug){ var d=savedPos(slug); return !!(d&&typeof d.p==="number"&&d.p>0); }
// Scroll to the stored resume point. Only ever called for an explicit Continue.
function resumeTo(c){
  var d=savedPos(c.slug); if(!d) return;
  if(typeof d.i==="number" && d.i>0 && d.i<content.children.length){
    var el=content.children[d.i];
    window.scrollTo(0, el.getBoundingClientRect().top+window.pageYOffset-130);
  }
}
function resetProgress(slug){
  // With sync on, a reset is stored as a dated zero record, so other devices learn about it
  // instead of pushing their old progress back.
  try{
    if(syncCode()) localStorage.setItem("pos:"+slug, JSON.stringify({p:0, d:0, i:0, t:Date.now(), z:1}));
    else localStorage.removeItem("pos:"+slug);
  }catch(e){}
  bmForget(slug);
  syncSchedule();
  // If it is the chapter on screen, go back to the top too — otherwise the next scroll
  // event would immediately re-record the position you just cleared.
  if(current && current.slug===slug) window.scrollTo(0,0);
  updateNavProgress(slug);
  toast(ui("resetDone"));
}
function isDone(slug){ var d=savedPos(slug); return !!(d&&(d.d||d.p>=97)); }
function scheduleSave(){ clearTimeout(_saveT); _saveT=setTimeout(saveProgress,400); }
function savedPos(slug){
  var raw; try{ raw=localStorage.getItem("pos:"+slug); }catch(e){ return null; }
  if(!raw) return null;
  var d; try{ d=JSON.parse(raw); }catch(e){ return null; }
  if(d && typeof d==="object") return d;
  return null;                                     // legacy pixel-offset format: ignore
}

function readTime(md){
  var m=md.match(/(?:Estimated read time|Орієнтовний час читання):\s*~\s*(\d+\s*(?:h|год)(?:\s*\d+\s*(?:min|хв))?|\d+\s*(?:min|хв))/i);
  return m?("~"+m[1].replace(/\s+/g," ").trim()):"";
}
function buildNav(){
  var html="", lastPart=null;
  BOOK.forEach(function(c){
    if(c.part!==lastPart){ if(c.part!=="__home__") html+='<div class="part">'+esc(c.part)+"</div>"; lastPart=c.part; }
    var rt=readTime(c.md);
    var numMatch=c.title.match(/^(Chapter\s+\d+|Appendix\s+[A-Z])/);
    var num=typeof c.num==="string"?c.num:(numMatch?numMatch[1].replace("Chapter ","").replace("Appendix ","App "):"");
    html+='<a href="#/'+c.slug+'" data-slug="'+c.slug+'"><span class="num">'+esc(num)+
      '</span>'+esc(c.nav)+(rt?'<span class="rt">'+rt+'</span>':'')+navActs(c.slug)+'</a>';
  });
  navEl.innerHTML=html;
  BOOK.forEach(function(c){ updateNavProgress(c.slug); });
}
// Continue / Reset, shown only once a chapter has progress to act on. These live inside
// the nav <a>, so their handlers must stop the click from also following the link.
var ICON_RESUME='<svg viewBox="0 0 16 16" width="12" height="12" fill="none" stroke="currentColor" '+
  'stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"><path d="M2.5 8h9"/><path d="M8 4.5 11.5 8 8 11.5"/></svg>';
var ICON_RESET='<svg viewBox="0 0 16 16" width="12" height="12" fill="none" stroke="currentColor" '+
  'stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"><path d="M13.5 8a5.5 5.5 0 1 1-1.6-3.9"/><path d="M13.6 2.2v3.1h-3.1"/></svg>';
function navActs(slug){
  return '<span class="nav-acts">'+
    '<span class="nav-act" role="button" tabindex="0" data-act="resume" data-slug="'+slug+
      '" title="'+ui("resume")+'" aria-label="'+ui("resume")+'">'+ICON_RESUME+'</span>'+
    '<span class="nav-act" role="button" tabindex="0" data-act="reset" data-slug="'+slug+
      '" title="'+ui("reset")+'" aria-label="'+ui("reset")+'">'+ICON_RESET+'</span></span>';
}
navEl.addEventListener("click",function(ev){
  var btn=ev.target.closest&&ev.target.closest(".nav-act"); if(!btn) return;
  ev.preventDefault(); ev.stopPropagation();          // do not also follow the chapter link
  var slug=btn.getAttribute("data-slug");
  if(btn.getAttribute("data-act")==="resume"){ pendingResume=slug; navigate(slug); }
  else resetProgress(slug);
});
navEl.addEventListener("keydown",function(ev){
  if(ev.key!=="Enter" && ev.key!==" ") return;
  var btn=ev.target.closest&&ev.target.closest(".nav-act"); if(!btn) return;
  ev.preventDefault(); btn.click();
});
function updateNavProgress(slug){
  var a=navEl.querySelector('a[data-slug="'+slug+'"]'); if(!a) return;
  var d=savedPos(slug);
  var p=d&&typeof d.p==="number"?d.p:0;
  a.style.setProperty("--rp", p+"%");
  a.classList.toggle("done", isDone(slug));
  a.classList.toggle("has-progress", hasProgress(slug));
}
// Assigning an unchanged location.hash fires no hashchange event, so a link to the
// chapter you are already reading would silently do nothing. Route every in-app
// navigation through here so that case still re-renders. Pass a section id to land on
// that heading instead of the top of the chapter.
function navigate(slug, sec){
  pendingSection=sec?{slug:slug, sec:sec}:null;
  var target="#/"+slug;
  if(location.hash===target) go(slug,false);
  else location.hash=target;
}
function scrollToId(id){
  var el=document.getElementById(id); if(!el) return false;
  window.scrollTo(0, el.getBoundingClientRect().top+window.pageYOffset-110);
  return true;
}
function go(slug, push){
  saveProgress();
  var c=bySlug[resolveSlug(slug)]||BOOK[0];
  current=c;
  usedIds={};
  headingAnchors=c.anchors||null; headingIndex=0;
  content.innerHTML=render(c.md);
  postProcess(c);
  buildOutline(c);
  buildPager(c);
  highlightNav(c.slug);
  window.scrollTo(0,0);             // every chapter opens at the beginning
  // ...unless we were asked for somewhere specific: a Continue click, or a link that
  // named a section rather than a whole chapter.
  if(pendingResume===c.slug) resumeTo(c);
  else if(pendingSection && pendingSection.slug===c.slug) scrollToId(pendingSection.sec);
  pendingResume=null; pendingSection=null;
  bmOpen(c);
  document.title=(c.nav?c.nav+" · ":"")+ui("brand");
  closeSidebar();
  if(push!==false) history.replaceState(null,"","#/"+c.slug);
  if(pendingFind){ highlightFind(pendingFind); pendingFind=null; }
}
function highlightNav(slug){
  navEl.querySelectorAll("a").forEach(function(a){a.classList.toggle("active",a.dataset.slug===slug);});
}
function postProcess(c){
  content.querySelectorAll(".codeblock .copy").forEach(function(btn){
    btn.addEventListener("click",function(){
      var code=btn.parentNode.querySelector("code");
      var txt=code.innerText;
      if(navigator.clipboard) navigator.clipboard.writeText(txt);
      btn.textContent=ui("copied"); setTimeout(function(){btn.textContent=ui("copy");},1200);
    });
  });
  if(c.part==="__home__"){
    var parts=EN_BOOK.filter(function(x){ return /^Part \d+:/.test(x.title); });
    if(parts.length){
      var ph=document.createElement("h2"); ph.textContent=ui("readOrder");
      var pg=document.createElement("div"); pg.className="home-grid paths";
      parts.forEach(function(original){
        var p=bySlug[original.slug], s2=p.title.split(": ");
        var n=EN_BOOK.filter(function(x){ return x.part.indexOf(original.title.split(": ")[0])===0 && x.num; }).length;
        var pa=document.createElement("a"); pa.className="home-card path-card"; pa.href="#/"+p.slug;
        pa.innerHTML='<div class="hc-num">'+esc(s2[0])+'</div><div class="hc-ttl">'+esc(s2[1]||"")+'</div>'+
          '<div class="hc-rt">'+n+' '+ui("chapters")+'</div>';
        pg.appendChild(pa);
      });
      content.appendChild(ph); content.appendChild(pg);
    }
    var grid=document.createElement("div"); grid.className="home-grid";
    BOOK.forEach(function(ch){
      if(ch.part==="__home__" || !ch.num) return;
      var rt=readTime(ch.md);
      var a=document.createElement("a"); a.className="home-card"+(isDone(ch.slug)?" done":""); a.href="#/"+ch.slug;
      a.innerHTML='<div class="hc-num">'+esc(/^\d+$/.test(ch.num)?ui("chapter")+" "+ch.num:ui("appendix"))+'</div>'+
        '<div class="hc-ttl">'+esc(ch.nav)+'</div>'+(rt?'<div class="hc-rt">⏱️ '+rt+'</div>':'');
      grid.appendChild(a);
    });
    var h=document.createElement("h2"); h.textContent=ui("browse");
    content.appendChild(h); content.appendChild(grid);
  }
  // Decorate first: release links get their own handler and are skipped below, so a click
  // never runs two navigations.
  if(WN && c.id===WN.id){ wnDecorate(content); wnMarkSeen(); }
  content.querySelectorAll('a[href^="#"]').forEach(function(a){
    var href=a.getAttribute("href");
    if(href.indexOf("#/")===0 || a.classList.contains("wn-link")) return;
    var slug=href.slice(1);
    a.addEventListener("click",function(ev){
      if(bySlug[resolveSlug(slug)]){ ev.preventDefault(); navigate(resolveSlug(slug)); return; }
      var target=document.getElementById(slug);
      if(target){ ev.preventDefault(); target.scrollIntoView(); return; }
      // Not on this page — but if exactly one chapter has that heading, go there.
      var owner=headingOwner[slug];
      if(owner){ ev.preventDefault(); navigate(owner, slug); }
    });
  });
}
function buildOutline(c){
  var hs=content.querySelectorAll("h2, h3");
  var ob=document.getElementById("outlineBtn"); if(ob) ob.hidden=!hs.length;
  if(!hs.length){ outlineEl.innerHTML=""; return; }
  var html='<div class="ol-title">'+ui("outline")+'</div>';
  hs.forEach(function(h){ if(!h.id)h.id=Math.random().toString(36).slice(2);
    html+='<a href="#'+h.id+'" class="'+(h.tagName==="H3"?"h3":"h2")+'" data-id="'+h.id+'">'+
      esc(h.textContent)+"</a>"; });
  outlineEl.innerHTML=html;
  outlineEl.querySelectorAll("a").forEach(function(a){
    a.addEventListener("click",function(ev){ev.preventDefault();
      closeSidebar();          // on smaller screens the outline is a drawer — get out of the way
      var t=document.getElementById(a.dataset.id); if(t)t.scrollIntoView();});
  });
}
function buildPager(c){
  var list=BOOK;
  var idx=list.indexOf(c);
  var prev=idx>0?list[idx-1]:null, next=idx>=0&&idx<list.length-1?list[idx+1]:null;
  var p=document.getElementById("pager"); p.innerHTML="";
  if(prev)p.innerHTML+='<a class="prev" href="#/'+prev.slug+'"><span class="lbl">'+ui("previous")+'</span><span class="ttl">'+esc(prev.nav)+'</span></a>';
  else p.innerHTML+='<span></span>';
  if(next)p.innerHTML+='<a class="next" href="#/'+next.slug+'"><span class="lbl">'+ui("next")+'</span><span class="ttl">'+esc(next.nav)+'</span></a>';
}

/* ---------------- Search ---------------- */
var searchBox=document.getElementById("search");
var searchResults=document.getElementById("searchResults");
function runSearch(q){
  q=q.trim().toLowerCase();
  if(q.length<2){ searchResults.hidden=true; return; }
  var res=[];
  BOOK.forEach(function(c){
    if(c.part==="__home__") return;
    var titleHit=c.title.toLowerCase().indexOf(q)>=0;
    var idx=c.md.toLowerCase().indexOf(q);
    if(titleHit||idx>=0){
      var snippet="";
      if(idx>=0){ var s=Math.max(0,idx-40); snippet=c.md.slice(s,idx+60).replace(/\n/g," "); }
      res.push({c:c,score:(titleHit?0:1),snippet:snippet});
    }
  });
  res.sort(function(a,b){return a.score-b.score;});
  res=res.slice(0,12);
  if(!res.length){ searchResults.innerHTML='<div class="search-empty">'+ui("noResults")+'</div>'; searchResults.hidden=false; return; }
  var rq=q.replace(/[.*+?^${}()|[\]\\]/g,"\\$&");
  searchResults.innerHTML=res.map(function(r){
    var snip=esc(r.snippet).replace(new RegExp("("+rq+")","ig"),"<mark>$1</mark>");
    return '<a href="#/'+r.c.slug+'"><div>'+esc(r.c.nav)+'</div>'+
      (snip?'<div class="sr-ch">…'+snip+'…</div>':'')+'</a>';
  }).join("");
  searchResults.hidden=false;
  searchResults.querySelectorAll("a").forEach(function(a){
    a.addEventListener("click",function(ev){
      ev.preventDefault();
      var slug=a.getAttribute("href").slice(2);
      pendingFind=q; searchResults.hidden=true; searchBox.value="";
      if(current && current.slug===slug){ highlightFind(pendingFind); pendingFind=null; }
      else location.hash="#/"+slug;
    });
  });
}
searchBox.addEventListener("input",function(){runSearch(this.value);});
searchBox.addEventListener("focus",function(){if(this.value)runSearch(this.value);});
document.addEventListener("click",function(e){
  if(!e.target.closest(".search-wrap")) searchResults.hidden=true;
});

/* ---------------- Search hit highlighting ---------------- */
function highlightFind(q){
  q=(q||"").trim(); if(!q) return;
  var old=content.querySelector("mark.find-hit");
  if(old) old.replaceWith(document.createTextNode(old.textContent));
  var ql=q.toLowerCase();
  var walker=document.createTreeWalker(content,NodeFilter.SHOW_TEXT,null), node;
  while((node=walker.nextNode())){
    var par=node.parentNode; if(!par) continue;
    if(par.closest && par.closest("pre,code")) continue;
    var idx=node.nodeValue.toLowerCase().indexOf(ql);
    if(idx>=0){
      try{
        var range=document.createRange();
        range.setStart(node,idx); range.setEnd(node,idx+q.length);
        var mark=document.createElement("mark"); mark.className="find-hit";
        range.surroundContents(mark);
        mark.scrollIntoView({block:"center",behavior:"smooth"});
        setTimeout(function(){ if(mark.parentNode) mark.replaceWith(document.createTextNode(mark.textContent)); },4000);
      }catch(e){}
      return;
    }
  }
}

/* ---------------- Reading settings: theme, text size, font ----------------
   The Aa panel. Choices are stored locally and applied before the first page renders. The
   size scales the article only (style.css --fs-scale); the bars, chapter list and outline keep
   theirs. A stored value the panel does not offer falls back to the default. */
var THEMES=["auto","light","paper","dark"], FONTS=["sans","wide","serif"];
var SIZES=[0.85,0.9,1,1.1,1.2,1.3,1.45,1.6];
function oneOf(value, list, fallback){ return list.indexOf(value)>=0?value:fallback; }
var reading={
  theme:oneOf(readSetting("theme","auto"),THEMES,"auto"),
  font:oneOf(readSetting("font","sans"),FONTS,"sans"),
  size:oneOf(+readSetting("text_size","1"),SIZES,1)
};
function applyReading(){
  var root=document.documentElement, step=SIZES.indexOf(reading.size);
  root.setAttribute("data-theme",reading.theme);
  root.setAttribute("data-font",reading.font);
  root.style.setProperty("--fs-scale",String(reading.size));
  THEMES.forEach(function(t){ document.getElementById("theme-"+t).setAttribute("aria-pressed",String(t===reading.theme)); });
  FONTS.forEach(function(f){ document.getElementById("font-"+f).setAttribute("aria-pressed",String(f===reading.font)); });
  document.getElementById("sizeValue").textContent=Math.round(reading.size*100)+"%";
  document.getElementById("sizeDown").disabled=step===0;
  document.getElementById("sizeUp").disabled=step===SIZES.length-1;
}
// A new size, font, theme or language reflows the page: keep the block you were reading where it was.
function keepReadingPlace(change){
  var index=topBlockIndex(), block=content.children[index];
  var offset=block?block.getBoundingClientRect().top:0;
  change();
  block=content.children[index];
  if(block) window.scrollTo(0,block.getBoundingClientRect().top+window.pageYOffset-offset);
}
function setReading(key, value){
  if(reading[key]===value) return;
  keepReadingPlace(function(){ reading[key]=value; applyReading(); });
  writeSetting(key==="size"?"text_size":key, String(value));
}
function stepSize(by){
  var step=SIZES.indexOf(reading.size)+by;
  if(step>=0 && step<SIZES.length) setReading("size",SIZES[step]);
}
applyReading();
THEMES.forEach(function(t){ document.getElementById("theme-"+t).addEventListener("click",function(){ setReading("theme",t); }); });
FONTS.forEach(function(f){ document.getElementById("font-"+f).addEventListener("click",function(){ setReading("font",f); }); });
document.getElementById("sizeDown").addEventListener("click",function(){ stepSize(-1); });
document.getElementById("sizeUp").addEventListener("click",function(){ stepSize(1); });
var readerBtn=document.getElementById("readerBtn"), readerPanel=document.getElementById("readerPanel");
function setReaderPanel(open){
  readerPanel.hidden=!open;
  readerBtn.setAttribute("aria-expanded",open?"true":"false");
}
readerBtn.addEventListener("click",function(){ setReaderPanel(readerPanel.hidden); });
document.addEventListener("click",function(e){
  if(!readerPanel.hidden && !e.target.closest(".reader-wrap")) setReaderPanel(false);
});
document.addEventListener("keydown",function(ev){
  if(ev.key==="Escape" && !readerPanel.hidden){ setReaderPanel(false); readerBtn.focus(); }
});

/* ---------------- Site language ---------------- */
function switchLanguage(next){
  if(next===language || !editions[next]) return;
  loadEdition(next,function(){
    if(editions[next].length) applyLanguage(next);
    else localizeShell();   // the bundle did not load: put the toggle back
  });
}
function applyLanguage(next){
  saveProgress(); clearTimeout(_saveT);
  var slug=current?current.slug:BOOK[0].slug;
  var popupOpen=!wnModal.hidden;
  // The translated page has the same blocks in the same order.
  keepReadingPlace(function(){
    language=next; BOOK=editions[next]; indexBook(); current=null;
    writeSetting("site_lang",language);
    localizeShell(); buildNav(); refreshWhatsNew();
    searchResults.hidden=true; pendingFind=null;
    go(slug,false);
  });
  if(searchBox.value) runSearch(searchBox.value);
  if(popupOpen) wnShow();
}
document.getElementById("languageToggle").addEventListener("change",function(){
  switchLanguage(this.checked?"uk":"en");
});

/* ---------------- Drawers (tablet and phone) ----------------
   Two drawers share one scrim: the chapter list slides in from the left (phones; on tablets the
   sidebar is always visible), the outline of the current page from the right (phones and
   tablets; wide screens keep it as a fixed right rail). The ☰ and § buttons open them, and so
   does a horizontal swipe: left-to-right for chapters, right-to-left for this page's sections.
   A swipe the other way closes the open drawer. Desktop layouts are unchanged. */
var sidebar=document.getElementById("sidebar"), scrim=document.getElementById("scrim");
var menuBtn=document.getElementById("menuBtn"), outlineBtn=document.getElementById("outlineBtn");
var drawer=null;                       // null | "nav" | "outline"
function setDrawer(which){
  drawer=which;
  sidebar.classList.toggle("open",which==="nav");
  outlineEl.classList.toggle("open",which==="outline");
  scrim.classList.toggle("show",!!which);
  menuBtn.setAttribute("aria-expanded",which==="nav"?"true":"false");
  outlineBtn.setAttribute("aria-expanded",which==="outline"?"true":"false");
}
function closeSidebar(){ setDrawer(null); }
function viewportWidth(){ return window.innerWidth||document.documentElement.clientWidth||9999; }
function canOpen(which){            // the same breakpoints as style.css
  if(which==="nav") return viewportWidth()<=820;
  return viewportWidth()<=1100 && !outlineBtn.hidden;
}
menuBtn.addEventListener("click",function(){ setDrawer(drawer==="nav"?null:"nav"); });
outlineBtn.addEventListener("click",function(){ setDrawer(drawer==="outline"?null:"outline"); });
scrim.addEventListener("click",closeSidebar);
document.addEventListener("keydown",function(ev){ if(ev.key==="Escape" && drawer) closeSidebar(); });
// A swipe is one finger, mostly horizontal, at least 60px, within 700ms. It is ignored where a
// horizontal drag means something else: code blocks and tables that scroll sideways, inputs, the
// search results and the What's New popup, and while text is being selected.
var swipe=null;
document.addEventListener("touchstart",function(ev){
  swipe=null;
  if(!ev.touches || ev.touches.length!==1) return;
  var t=ev.target;
  if(t && t.closest && t.closest("pre,.table-wrap,input,textarea,.search-results,.modal,.reader-panel")) return;
  swipe={x:ev.touches[0].clientX, y:ev.touches[0].clientY, t:Date.now()};
},{passive:true});
document.addEventListener("touchend",function(ev){
  if(!swipe || !ev.changedTouches || !ev.changedTouches.length) return;
  var p=ev.changedTouches[0], dx=p.clientX-swipe.x, dy=p.clientY-swipe.y, dt=Date.now()-swipe.t;
  swipe=null;
  if(dt>700 || Math.abs(dx)<60 || Math.abs(dy)>Math.abs(dx)*0.6) return;
  var sel=window.getSelection && window.getSelection(); if(sel && String(sel).length) return;
  if(dx>0){                          // left → right
    if(drawer==="outline") closeSidebar();
    else if(!drawer && canOpen("nav")) setDrawer("nav");
  } else {                           // right → left
    if(drawer==="nav") closeSidebar();
    else if(!drawer && canOpen("outline")) setDrawer("outline");
  }
},{passive:true});
// Tell touch readers about the gestures once.
function swipeHintOnce(){
  if(!("ontouchstart" in window) || viewportWidth()>1100) return;
  try{ if(localStorage.getItem("swipeHint")) return; localStorage.setItem("swipeHint","1"); }catch(e){ return; }
  toast(ui("swipeHint"),6000);
}
document.getElementById("brandHome").addEventListener("click",function(){navigate(BOOK[0].slug);});

/* ---------------- Reading progress + scrollspy ---------------- */
var progress=document.getElementById("reading-progress");
window.addEventListener("scroll",function(){
  var h=document.documentElement;
  var max=h.scrollHeight-h.clientHeight;
  var p=max>0?(h.scrollTop/max*100):0;
  progress.style.setProperty("--p",p.toFixed(1)+"%");
  scheduleSave();
  bmSchedule();
  var links=outlineEl.querySelectorAll("a"); var activeId=null;
  content.querySelectorAll("h2,h3").forEach(function(hd){
    if(hd.getBoundingClientRect().top<150) activeId=hd.id;
  });
  links.forEach(function(a){a.classList.toggle("active",a.dataset.id===activeId);});
  var _act=outlineEl.querySelector("a.active");
  if(_act){ var _oT=outlineEl.scrollTop,_oH=outlineEl.clientHeight,_aT=_act.offsetTop,_aH=_act.offsetHeight;
    if(_aT<_oT) outlineEl.scrollTop=_aT-8;
    else if(_aT+_aH>_oT+_oH) outlineEl.scrollTop=_aT+_aH-_oH+8; }
},{passive:true});

/* ---------------- Toast ---------------- */
var toastEl=document.getElementById("toast"), toastT;
function toast(msg,ms){
  toastEl.textContent=msg; toastEl.hidden=false;
  clearTimeout(toastT); toastT=setTimeout(function(){toastEl.hidden=true;},ms||2600);
}

/* ---------------- What's New: release popup + read-tracked chapter links ----------------
   The 101-whats-new chapter is the changelog. Its latest "## Release — <date>" section is
   shown in a popup once per release (localStorage "wn_seen"). Chapter links inside release
   sections get a per-user read mark (localStorage "wn_read") once clicked. */
var WN=null, WN_SOURCE=null, releaseNames={};
EN_BOOK.forEach(function(c){ if((c.id||"").indexOf("whats-new")>=0) WN_SOURCE=c; });
function releases(c){
  if(!c) return [];
  var list=[], re=/^##\s+(?:Release|Випуск)[^\n]*$/gm, match;
  while((match=re.exec(c.md))){
    var rest=c.md.slice(match.index+match[0].length), end=rest.search(/^##\s+/m);
    var prefix=c.md.slice(0,match.index+match[0].length);
    var start=(prefix.match(/^#{1,6}\s+/gm)||[]).length;
    list.push({heading:match[0].replace(/^##\s+/,"").trim(),
      date:match[0].replace(/^##\s+(?:Release|Випуск)\s*[—–-]*\s*/,"").trim(),
      md:rest.slice(0,end<0?rest.length:end).trim(), anchorStart:start});
  }
  return list;
}
function refreshWhatsNew(){
  WN=WN_SOURCE?bySlug[WN_SOURCE.slug]:null;
  releaseNames={};
  var source=releases(WN_SOURCE), localized=releases(WN);
  source.forEach(function(r,i){
    releaseNames[r.heading]=r.heading;
    if(localized[i]) releaseNames[localized[i].heading]=r.heading;
  });
}
refreshWhatsNew();

function wnHash(s){ var h=5381,i; for(i=0;i<s.length;i++){ h=((h<<5)+h+s.charCodeAt(i))|0; } return (h>>>0).toString(36); }
function wnLatest(){
  var source=releases(WN_SOURCE)[0], localized=releases(WN)[0];
  if(!source||!localized) return null;
  // seenKey includes a content hash so an amended release re-triggers the popup.
  return { heading:source.heading, md:localized.md,
           seenKey:source.heading+"|"+wnHash(source.md),
           date:localized.date, anchorStart:localized.anchorStart };
}
function wnRead(){ try{ return JSON.parse(localStorage.getItem("wn_read")||"{}"); }catch(e){ return {}; } }
function wnMarkSeen(){ var l=wnLatest(); if(l){ try{ localStorage.setItem("wn_seen",l.seenKey); }catch(e){} } }
// Decorate chapter links inside release sections: unread = accent dot, read = ✓.
// releaseId is passed for popup content; in the full chapter it is tracked per H2.
// Keys include the link's position so several links to one chapter track separately.
function wnDecorate(root, releaseId){
  var read=wnRead(), rel=releaseId||null, n=0;
  root.querySelectorAll("h2, a[href^='#']").forEach(function(el){
    if(el.tagName==="H2"){ rel=releaseNames[el.textContent.trim()]||null; n=0; return; }
    if(!rel) return;
    var slug=el.getAttribute("href").slice(1), sec=null, to=resolveSlug(slug);
    if(!bySlug[to]){
      // A section link: resolve it to its chapter, and remember to scroll there.
      var owner=headingOwner[slug];
      if(!owner) return;
      sec=slug; slug=owner; to=owner;
    }
    // The key stays keyed on the chapter, so ✓ marks on already-published releases survive.
    var key=rel+"|"+slug+"|"+(n++);
    el.classList.add("wn-link");
    if(read[key]) el.classList.add("wn-read");
    el.addEventListener("click",function(ev){
      ev.preventDefault();
      var r=wnRead(); r[key]=1;
      try{ localStorage.setItem("wn_read",JSON.stringify(r)); }catch(e){}
      el.classList.add("wn-read");
      wnHide();
      navigate(to, sec);
    });
  });
}
var wnModal=document.getElementById("wnModal");
function wnHide(){ wnModal.hidden=true; }
function wnShow(){
  var latest=wnLatest(); if(!latest||!latest.md) return;
  document.getElementById("wnDate").textContent=latest.date;
  var saved=usedIds, savedAnchors=headingAnchors, savedIndex=headingIndex; usedIds={};
  headingAnchors=WN.anchors?WN.anchors.slice(latest.anchorStart):null; headingIndex=0;
  document.getElementById("wnBody").innerHTML=render(latest.md);
  usedIds=saved; headingAnchors=savedAnchors; headingIndex=savedIndex;
  wnDecorate(document.getElementById("wnBody"), latest.heading);
  wnModal.hidden=false;
  wnMarkSeen();
}
function wnMaybeShow(){
  var latest=wnLatest(); if(!latest) return;
  if(readSetting("wn_seen","")===latest.seenKey) return;
  if(current&&WN&&current.id===WN.id){ wnMarkSeen(); return; } // already on the page
  wnShow();
}
document.getElementById("wnClose").addEventListener("click",wnHide);
document.getElementById("wnOpen").addEventListener("click",function(){ wnHide(); if(WN) navigate(WN.slug); });
wnModal.addEventListener("click",function(e){ if(e.target===wnModal) wnHide(); });

/* ---------------- Bookmark arrow ----------------
   A red arrow in the left margin that marks the line you have read down to. A line is one visual
   line of text (a wrapped paragraph line, a code line, a list line, a table row), and the arrow
   only ever rests on a line that is fully on screen: the last one whose bottom edge is at or above
   the bottom of the screen.
   - It follows the bottom of the screen: scrolling down carries it down (eased, not jumped).
   - Drag it (or press the up and down arrow keys while it has focus) to rest it on another line.
     Then it stays with that line while the page scrolls, until the bottom of the screen meets it
     again; from then on it follows downwards once more. Scrolling up never pulls it up with you.
   - One bookmark per chapter, stored as "bm:<slug>" = {b: block index, f: place in the block, t}.
     "f" is a fraction of the block's text, not a pixel or a line number, so the same place is found
     again at another window width, text size or language. The sync code (below) carries it between
     devices; the most recently moved one wins. */
var bmEl=document.getElementById("bookmark");
var BM={a:null, slug:"", attached:false, prevB:null, shown:null, raf:0, ver:0, t:0, dirty:false, saveT:0, drag:null};
var bmReduce=!!(window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches);
function bmLoad(slug){
  var r; try{ r=JSON.parse(localStorage.getItem("bm:"+slug)||"null"); }catch(e){ r=null; }
  r=cleanBm(r);
  if(!r || r.z) return null;
  return {b:r.b, f:r.f, t:r.t};
}
function bmFlush(quiet){
  clearTimeout(BM.saveT);
  if(!BM.dirty || !BM.slug || !BM.a) return;
  BM.dirty=false;
  try{ localStorage.setItem("bm:"+BM.slug, JSON.stringify({b:BM.a.b, f:BM.a.f, t:BM.t})); }catch(e){}
  if(!quiet) syncSchedule();
}
function bmOpen(c){
  clearTimeout(BM.saveT);
  BM.dirty=false; BM.ver++; BM.drag=null;
  BM.slug=c.part==="__home__"?"":c.slug;
  BM.a=BM.slug?bmLoad(BM.slug):null;
  BM.t=BM.a?BM.a.t:0;
  BM.attached=false; BM.prevB=null; BM.shown=null;
  bmEl.hidden=true;
  bmSchedule();
}
// The reader reset this chapter's progress: its bookmark goes too (a dated tombstone while syncing).
function bmForget(slug){
  try{
    if(syncCode()) localStorage.setItem("bm:"+slug, JSON.stringify({z:1, t:Date.now()}));
    else localStorage.removeItem("bm:"+slug);
  }catch(e){}
  if(BM.slug===slug){
    clearTimeout(BM.saveT);
    BM.a=null; BM.dirty=false; BM.attached=false; BM.prevB=null; BM.shown=null;
    bmSchedule();
  }
}
// A bookmark moved on another device arrived through sync.
function bmReload(slug){
  if(BM.slug!==slug) return;
  BM.a=bmLoad(slug); BM.t=BM.a?BM.a.t:0; BM.dirty=false; BM.attached=false; BM.prevB=null;
  bmSchedule();
}
function bmSet(P){
  BM.a=bmAnchorOf(P); BM.t=Date.now(); BM.dirty=true;
  clearTimeout(BM.saveT); BM.saveT=setTimeout(bmFlush,600);
}

// The visual lines of one top-level block, as {o: text offset of the first letter, top, bottom}
// relative to the block's own top (so they do not depend on scrolling). n is the block's text length.
// Measured letter by letter, once per layout (BM.ver changes when the layout may have changed).
function bmLines(block){
  if(block._bmv===BM.ver) return block._bm;
  var r0=block.getBoundingClientRect(), lines=[], n=0, cur=null;
  if(document.createRange && document.createTreeWalker){
    var walker=document.createTreeWalker(block,4), range=document.createRange(), node;   // 4 = text nodes
    while((node=walker.nextNode())){
      var s=node.data, par=node.parentNode, skip=!!(par && par.closest && par.closest("button"));
      for(var i=0;i<s.length;i++,n++){
        var code=s.charCodeAt(i);
        if(skip || code<=32 || code===160) continue;
        range.setStart(node,i); range.setEnd(node,i+1);
        var rects=range.getClientRects(); if(!rects.length) continue;
        var rc=rects[0], top=rc.top-r0.top, bottom=rc.bottom-r0.top;
        if(!(bottom>top)) continue;
        var mid=(top+bottom)/2, ln=null;
        if(cur && mid>=cur.top && mid<=cur.bottom) ln=cur;
        else for(var k=0;k<lines.length;k++){ if(mid>=lines[k].top && mid<=lines[k].bottom){ ln=lines[k]; break; } }
        if(!ln){ ln={o:n, top:top, bottom:bottom}; lines.push(ln); }
        else { if(top<ln.top) ln.top=top; if(bottom>ln.bottom) ln.bottom=bottom; }
        cur=ln;
      }
    }
  }
  // No text to measure (a picture, a rule, a hidden block): the whole block counts as one line.
  if(!lines.length) lines.push({o:0, top:0, bottom:r0.bottom-r0.top});
  block._bm={lines:lines, n:n}; block._bmv=BM.ver;
  return block._bm;
}
function bmPlace(b,block,L,j){
  var base=block.getBoundingClientRect().top+window.pageYOffset, l=L.lines[j];
  return {b:b, j:j, L:L, block:block, top:base+l.top, bottom:base+l.bottom, mid:base+(l.top+l.bottom)/2};
}
function bmAnchorOf(P){
  var L=P.L;
  return {b:P.b, f:L.n>0?+((L.lines[P.j].o+0.5)/L.n).toFixed(7):0, t:BM.t};
}
function bmResolve(a){
  var block=content.children[a.b]; if(!block) return null;
  var L=bmLines(block), t=Math.floor(a.f*L.n), j=0;
  for(var k=0;k<L.lines.length;k++){ if(L.lines[k].o<=t) j=k; else break; }
  return bmPlace(a.b,block,L,j);
}
// The last line whose bottom edge is on screen: where a bookmark that follows the reader rests.
function bmBottomLine(vh){
  var kids=content.children, n=kids.length; if(!n) return null;
  var lo=0, hi=n;                                  // first block that ends below the screen
  while(lo<hi){ var m=(lo+hi)>>1; if(kids[m].getBoundingClientRect().bottom>vh) hi=m; else lo=m+1; }
  for(var b=Math.min(lo,n-1); b>=0; b--){
    var block=kids[b], L=bmLines(block), top=block.getBoundingClientRect().top, best=-1;
    for(var j=0;j<L.lines.length;j++){
      var l=L.lines[j];
      if(l.bottom-l.top>0 && top+l.bottom<=vh && (best<0 || l.bottom>L.lines[best].bottom)) best=j;
    }
    if(best>=0) return bmPlace(b,block,L,best);
  }
  return null;
}
// The line whose middle is closest to a height on screen (where a dropped arrow lands).
function bmLineAt(y){
  var kids=content.children, n=kids.length; if(!n) return null;
  var lo=0, hi=n;
  while(lo<hi){ var m=(lo+hi)>>1; if(kids[m].getBoundingClientRect().bottom>y) hi=m; else lo=m+1; }
  var best=null, bestD=1e9, sy=window.pageYOffset;
  for(var b=Math.min(lo,n-1); b>=Math.max(0,lo-1); b--){
    var block=kids[b], L=bmLines(block);
    for(var j=0;j<L.lines.length;j++){
      if(L.lines[j].bottom-L.lines[j].top<=0) continue;
      var P=bmPlace(b,block,L,j), d=Math.abs(P.mid-sy-y);
      if(d<bestD){ bestD=d; best=P; }
    }
  }
  return best;
}
// The next visible line up (dir -1) or down (dir 1), across block boundaries.
function bmStep(P,dir){
  var kids=content.children, b=P.b, j=P.j+dir;
  while(b>=0 && b<kids.length){
    var L=bmLines(kids[b]);
    if(j>=0 && j<L.lines.length){
      if(L.lines[j].bottom-L.lines[j].top>0) return bmPlace(b,kids[b],L,j);
      j+=dir; continue;
    }
    b+=dir;
    if(b>=0 && b<kids.length){ var N=bmLines(kids[b]); j=dir>0?0:N.lines.length-1; }
  }
  return null;
}
function bmSchedule(){
  if(BM.raf || typeof requestAnimationFrame!=="function") return;
  BM.raf=requestAnimationFrame(function(){ BM.raf=0; bmUpdate(); });
}
function bmUpdate(){
  var bars=56;
  if(!BM.slug || !content.children.length){ bmEl.hidden=true; return; }
  var vh=document.documentElement.clientHeight, sy=window.pageYOffset;
  var B=bmBottomLine(vh); if(!B){ bmEl.hidden=true; return; }
  var A=BM.a?bmResolve(BM.a):null, target;
  if(BM.drag){
    // Following the pointer; it never goes below the last fully visible line, nor under the top bar.
    var y=Math.max(bars+14, Math.min(BM.drag.y, B.mid-sy));
    target=y+sy; BM.shown=target;
  } else {
    if(!A){ bmSet(B); A=B; BM.attached=true; }
    else if(BM.attached){ if(B.bottom>A.bottom+0.5){ bmSet(B); A=B; } }
    else if(Math.abs(B.bottom-A.bottom)<1 || (BM.prevB!==null && (A.bottom-BM.prevB)*(A.bottom-B.bottom)<=0)){
      // The bottom of the screen has reached the arrow (from either side): it follows again.
      BM.attached=true;
      if(B.bottom>A.bottom+0.5){ bmSet(B); A=B; }
    }
    BM.prevB=B.bottom;
    target=A.mid;
    if(BM.shown===null || bmReduce || Math.abs(target-BM.shown)>vh*1.5 || Math.abs(target-BM.shown)<0.5) BM.shown=target;
    else BM.shown+=(target-BM.shown)*0.28;           // eased: the arrow glides to its new line
  }
  var cy=BM.shown-sy;
  if(cy<bars+10 || cy>vh+4){ bmEl.hidden=true; }
  else {
    bmEl.hidden=false;
    var blockLeft=(A||B).block.getBoundingClientRect().left;
    var x=Math.max(0, Math.round(blockLeft-24));
    bmEl.style.transform="translate("+x+"px,"+(cy-18).toFixed(1)+"px)";
  }
  if(BM.drag || BM.shown!==target) bmSchedule();
}
bmEl.addEventListener("pointerdown",function(e){
  if(e.button>0) return;
  e.preventDefault();
  BM.drag={y:e.clientY};
  if(bmEl.setPointerCapture) try{ bmEl.setPointerCapture(e.pointerId); }catch(err){}
  bmEl.classList.add("drag"); bmSchedule();
});
bmEl.addEventListener("pointermove",function(e){ if(BM.drag){ BM.drag.y=e.clientY; bmSchedule(); } });
function bmDrop(){
  if(!BM.drag) return;
  var y=BM.drag.y; BM.drag=null; bmEl.classList.remove("drag");
  var vh=document.documentElement.clientHeight, B=bmBottomLine(vh), P=bmLineAt(y);
  if(P && B){
    if(P.bottom>=B.bottom-0.5){ P=B; BM.attached=true; } else BM.attached=false;
    bmSet(P);
  }
  bmSchedule();
}
bmEl.addEventListener("pointerup",bmDrop);
bmEl.addEventListener("pointercancel",bmDrop);
bmEl.addEventListener("keydown",function(e){
  var dir=e.key==="ArrowUp"?-1:e.key==="ArrowDown"?1:0; if(!dir) return;
  e.preventDefault();
  var A=BM.a?bmResolve(BM.a):null, B=bmBottomLine(document.documentElement.clientHeight); if(!A||!B) return;
  var N=bmStep(A,dir); if(!N || N.bottom>B.bottom+0.5) return;
  BM.attached=Math.abs(N.bottom-B.bottom)<1; bmSet(N);
  var top=N.top-window.pageYOffset;
  if(top<100 && window.scrollBy) window.scrollBy(0,top-130);   // keep it clear of the top bar
  bmSchedule();
});
// Anything that can change where lines break invalidates the measurements: the window or the
// column resizing (text size, font, language, images loading), and a <details> opening.
function bmInvalidate(){ BM.ver++; bmSchedule(); }
window.addEventListener("resize",bmInvalidate);
if(typeof ResizeObserver==="function") new ResizeObserver(bmInvalidate).observe(content);
content.addEventListener("toggle",bmInvalidate,true);

/* ---------------- Cross-device sync (optional, Supabase) ----------------
   Progress lives in localStorage, so each browser has its own. When site/sync-config.js names a
   Supabase project, the Aa panel offers a nickname login: the nickname is the key to one row
   in the database (supabase/schema.sql), and devices that use the same nickname share it. There
   is deliberately no password: anyone who types a nickname sees that reading progress. Progress only moves forward, so merging is deterministic and needs no accounts:
   per chapter the larger percentage wins, "finished" is sticky, and a reset (a dated zero
   record) beats progress older than itself. The merge runs here, in the browser; the row's
   version number turns two simultaneous writers into a retry instead of a lost update. */
var SYNC=window.SYNC_CONFIG||{};
var SYNC_AVAILABLE=!!(SYNC.url&&SYNC.anonKey);
var syncState={busy:false,again:false,timer:0,status:"idle",at:0,pending:""};
function syncNick(){ return SYNC_AVAILABLE?readSetting("sync_nick",""):""; }
function syncCode(){ var n=syncNick(); return n?"u:"+n:""; }   // the row key
function normalizeNick(v){ var n=String(v||"").trim().toLowerCase(); return /^[\p{L}\p{N}_.-]{3,32}$/u.test(n)?n:""; }
var SLUGS=EN_BOOK.map(function(c){ return c.slug; });
// The synced object holds two kinds of record per chapter: reading progress under the slug and the
// bookmark under "bm:<slug>". Progress merges by "furthest wins"; a bookmark is a position the
// reader moves on purpose (even backwards), so the most recently moved one wins.
var SYNC_KEYS=SLUGS.concat(SLUGS.map(function(s){ return "bm:"+s; }));
function isBmKey(k){ return k.indexOf("bm:")===0; }
function storeKey(k){ return isBmKey(k)?k:"pos:"+k; }
function cleanRec(r){
  if(!r || typeof r!=="object" || typeof r.p!=="number" || !(r.p>=0 && r.p<=100)) return null;
  var o={p:r.p, d:(r.d||r.p>=97)?1:0, i:(typeof r.i==="number"&&r.i>=0)?Math.floor(r.i):0, t:(typeof r.t==="number"&&r.t>0)?r.t:0};
  if(r.z) o.z=1;
  return o;
}
function cleanBm(r){
  if(!r || typeof r!=="object") return null;
  var t=(typeof r.t==="number"&&r.t>0)?r.t:0;
  if(r.z) return {z:1, t:t};
  if(typeof r.b!=="number" || !(r.b>=0) || typeof r.f!=="number" || !(r.f>=0 && r.f<=1)) return null;
  return {b:Math.floor(r.b), f:r.f, t:t};
}
function cleanKey(k,r){ return isBmKey(k)?cleanBm(r):cleanRec(r); }
function mergeRec(a,b){
  if(!a) return b; if(!b) return a;
  if(a.z || b.z){
    if(a.z && b.z) return a.t>=b.t?a:b;
    var zero=a.z?a:b, other=a.z?b:a;
    return zero.t>other.t?zero:other;         // a reset only beats progress older than itself
  }
  var hi=b.p>a.p?b:a;
  return {p:hi.p, d:(a.d||b.d)?1:0, i:hi.i, t:Math.max(a.t,b.t)};
}
function mergeKey(k,a,b){
  if(!isBmKey(k)) return mergeRec(a,b);
  if(!a) return b; if(!b) return a;
  return b.t>a.t?b:a;
}
function syncReadLocal(k){
  var raw; try{ raw=localStorage.getItem(storeKey(k)); }catch(e){ return null; }
  if(!raw) return null;
  try{ return JSON.parse(raw); }catch(e){ return null; }
}
function syncLocal(){
  bmFlush(true);                              // a bookmark moved a moment ago is not in storage yet
  var all={}; SYNC_KEYS.forEach(function(k){ var r=cleanKey(k,syncReadLocal(k)); if(r) all[k]=r; }); return all;
}
function syncClean(data){
  var all={}; if(!data||typeof data!=="object") return all;
  SYNC_KEYS.forEach(function(k){ var r=cleanKey(k,data[k]); if(r) all[k]=r; }); return all;
}
function syncMerge(x,y){
  var out={}; SYNC_KEYS.forEach(function(k){ var r=mergeKey(k,x[k],y[k]); if(r) out[k]=r; }); return out;
}
function syncSame(x,y){
  return SYNC_KEYS.every(function(k){ return JSON.stringify(x[k]||null)===JSON.stringify(y[k]||null); });
}
function syncApply(merged,local){
  SYNC_KEYS.forEach(function(k){
    if(JSON.stringify(merged[k]||null)===JSON.stringify(local[k]||null)) return;
    try{ localStorage.setItem(storeKey(k),JSON.stringify(merged[k])); }catch(e){}
    if(isBmKey(k)) bmReload(k.slice(3));
    else updateNavProgress(k);
  });
}
function syncRpc(name,body){
  var headers={"Content-Type":"application/json",apikey:SYNC.anonKey};
  if(/^eyJ/.test(SYNC.anonKey)) headers.Authorization="Bearer "+SYNC.anonKey;   // legacy JWT keys
  return Promise.resolve().then(function(){
    return fetch(String(SYNC.url).replace(/\/+$/,"")+"/rest/v1/rpc/"+name,
      {method:"POST",headers:headers,body:JSON.stringify(body)});
  }).then(function(res){ if(!res.ok) throw new Error("HTTP "+res.status); return res.json(); });
}
function syncRun(){
  var code=syncCode(); if(!code) return Promise.resolve();
  clearTimeout(syncState.timer);
  if(syncState.busy){ syncState.again=true; return Promise.resolve(); }
  syncState.busy=true; syncState.status="syncing"; renderSync();
  var tries=0;
  function attempt(){
    return syncRpc("sync_get",{p_key:code}).then(function(row){
      var local=syncLocal(), remote=syncClean(row.data), merged=syncMerge(local,remote);
      syncApply(merged,local);
      if(syncSame(merged,remote)) return;                       // the server already has it all
      return syncRpc("sync_put",{p_key:code,p_data:merged,p_version:row.version}).then(function(w){
        if(w.ok) return;
        if(++tries>=3) throw new Error("conflict");
        return attempt();                                       // another device wrote first: merge again
      });
    });
  }
  return attempt().then(function(){ syncState.status="ok"; syncState.at=Date.now(); },
                        function(){ syncState.status="error"; })
    .then(function(){
      syncState.busy=false; renderSync();
      if(syncState.again){ syncState.again=false; syncSchedule(); }
    });
}
function syncSchedule(){
  if(!syncCode()) return;
  clearTimeout(syncState.timer); syncState.timer=setTimeout(syncRun,3000);
}
function renderSync(){
  document.getElementById("syncRow").hidden=!SYNC_AVAILABLE;
  var nick=syncNick(), pending=!nick&&syncState.pending;
  document.getElementById("syncOff").hidden=!!nick||!!pending;
  document.getElementById("syncConfirm").hidden=!pending;
  document.getElementById("syncOn").hidden=!nick;
  document.getElementById("syncConfirmText").textContent=pending?ui("syncNew").replace("{nick}",syncState.pending):"";
  document.getElementById("syncNickText").textContent=nick?ui("syncAs")+" "+nick:"";
  var st=syncState.status, text="";
  if(st==="syncing") text=ui("syncBusy");
  else if(st==="error") text=ui("syncFailed");
  else if(st==="ok") text=ui("syncDone")+" · "+new Date(syncState.at).toLocaleTimeString([],{hour:"2-digit",minute:"2-digit"});
  document.getElementById("syncStatus").textContent=text;
}
function syncConnect(nick){
  writeSetting("sync_nick",nick); syncState.pending=""; syncState.status="idle"; renderSync();
  return syncRun().then(function(){ if(syncState.status==="ok") toast(ui("syncDone")); });
}
// An unknown nickname is not created silently (a typo would start a new, empty account):
// the reader confirms first. A known one connects and merges straight away.
function syncLogin(nick){
  syncState.status="syncing"; renderSync();
  return syncRpc("sync_get",{p_key:"u:"+nick}).then(function(row){
    if(row.version===0){ syncState.pending=nick; syncState.status="idle"; renderSync(); }
    else return syncConnect(nick);
  },function(){ syncState.status="error"; renderSync(); });
}
document.getElementById("syncJoin").addEventListener("click",function(){
  var nick=normalizeNick(document.getElementById("syncInput").value);
  if(!nick){ toast(ui("syncBadNick")); return; }
  syncLogin(nick);
});
document.getElementById("syncCreate").addEventListener("click",function(){ if(syncState.pending) syncConnect(syncState.pending); });
document.getElementById("syncCancel").addEventListener("click",function(){ syncState.pending=""; renderSync(); });
document.getElementById("syncNow").addEventListener("click",function(){ syncRun(); });
document.getElementById("syncStop").addEventListener("click",function(){
  try{ localStorage.removeItem("sync_nick"); }catch(e){}
  syncState.status="idle"; renderSync();
});
document.addEventListener("visibilitychange",function(){ if(syncCode()) syncRun(); });

/* ---------------- Boot ---------------- */
function currentSlug(){var m=location.hash.match(/^#\/(.+)$/);return m?m[1]:null;}
window.addEventListener("hashchange",function(){var s=currentSlug();if(s)go(s,false);});
window.addEventListener("beforeunload", saveProgress);
loadEdition(wantedLanguage,function(){
  if(editions[wantedLanguage].length){
    language=wantedLanguage; BOOK=editions[language]; indexBook(); refreshWhatsNew();
  }
  localizeShell();
  buildNav();
  // A shared link's hash still wins; otherwise always start at the front of the book.
  go(currentSlug()||BOOK[0].slug,false);
  try{ localStorage.removeItem("last"); }catch(e){}   // no longer used
  wnMaybeShow();
  swipeHintOnce();
  syncRun();
});
})();
