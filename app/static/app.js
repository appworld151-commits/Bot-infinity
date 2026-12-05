const $ = id => document.getElementById(id);
const W=1080,H=1350;
let template="blue",objects=[],selected=null,drag=null,photoImage=null,logoImage=null,backgroundImage=null;
const palettes={blue:{bg:"#eef5ff",accent:"#2e6db4",ink:"#173b70"},green:{bg:"#eff8f1",accent:"#3b8b63",ink:"#174b35"},paper:{bg:"#fffdf7",accent:"#a56b2a",ink:"#292929"},dark:{bg:"#172235",accent:"#638fce",ink:"#ffffff"},purple:{bg:"#f5f0ff",accent:"#8664c5",ink:"#4b327c"}};
const infinityLogo=new Image(),skilledLogo=new Image();
infinityLogo.src="/static/assets/infinity-science-12.png";skilledLogo.src="/static/assets/skilled-study-logo.png";
[infinityLogo,skilledLogo].forEach(i=>i.onload=draw);
function addObject(type,props={}){
 const n=objects.filter(o=>o.type===type).length;
 const d={title:{x:160,y:95,w:760,h:140,text:"Skilled Study",fontSize:54,fill:"#ffffff",bg:"accent"},text:{x:110,y:320+n*155,w:860,h:130,text:"دەقی نوێ بنووسە",fontSize:34,fill:"ink",bg:"card"},box:{x:110,y:360+n*40,w:860,h:160,fill:"accent"},shape:{x:820,y:1040,w:120,h:120,fill:"accent",shape:"circle"},watermark:{x:330,y:1250,w:420,h:45,text:"@skilled_study",fontSize:25,fill:"accent"}};
 const o=Object.assign({id:String(Date.now())+Math.random(),type},d[type],props);objects.push(o);selected=o.id;draw();return o;
}
addObject("title");addObject("text",{text:"بەشی یەکەم: بابەت و یاساکە بنووسە"});addObject("text",{text:"بەشی دووەم: نموونە و ڕوونکردنەوە"});addObject("text",{text:"بەشی سێیەم: تێبینی گرنگ"});addObject("watermark");
function pal(){return palettes[template]}function color(v){return v==="accent"?pal().accent:v==="ink"?pal().ink:v}
function wrap(ctx,s,max){const out=[];String(s).split("\n").forEach(p=>{let line="";p.split(/\s+/).forEach(word=>{const t=(line+" "+word).trim();if(ctx.measureText(t).width>max&&line){out.push(line);line=word}else line=t});out.push(line)});return out}
function draw(){
 const c=$("posterCanvas");if(!c)return;const ctx=c.getContext("2d"),p=pal();
 ctx.clearRect(0,0,W,H);ctx.fillStyle=$("bgColor")?.value||p.bg;ctx.fillRect(0,0,W,H);
 if(backgroundImage){const s=Math.max(W/backgroundImage.width,H/backgroundImage.height),sw=W/s,sh=H/s;ctx.drawImage(backgroundImage,(backgroundImage.width-sw)/2,(backgroundImage.height-sh)/2,sw,sh,0,0,W,H);ctx.fillStyle=template==="dark"?"rgba(12,22,38,.4)":"rgba(255,255,255,.38)";ctx.fillRect(0,0,W,H)}
 ctx.strokeStyle=p.accent;ctx.lineWidth=5;ctx.beginPath();ctx.roundRect(24,24,W-48,H-48,28);ctx.stroke();
 objects.forEach(o=>{ctx.save();
 if(o.type==="title"||o.type==="text"){if(o.bg==="card"){ctx.fillStyle=template==="dark"?"rgba(37,53,78,.9)":"rgba(255,255,255,.9)";ctx.beginPath();ctx.roundRect(o.x,o.y,o.w,o.h,20);ctx.fill();ctx.strokeStyle=p.accent;ctx.lineWidth=3;ctx.stroke()}
 ctx.fillStyle=color(o.fill);ctx.font="bold "+o.fontSize+"px Arial";ctx.textAlign=o.type==="title"?"center":"right";ctx.textBaseline="middle";const lines=wrap(ctx,o.text,o.w-40);lines.slice(0,Math.max(1,Math.floor(o.h/(o.fontSize*1.35)))).forEach((line,i)=>ctx.fillText(line,o.type==="title"?o.x+o.w/2:o.x+o.w-20,o.y+o.h/2+(i-(lines.length-1)/2)*o.fontSize*1.3));
 }else if(o.type==="box"){ctx.strokeStyle=color(o.fill);ctx.lineWidth=5;ctx.beginPath();ctx.roundRect(o.x,o.y,o.w,o.h,18);ctx.stroke()
 }else if(o.type==="shape"){ctx.strokeStyle=color(o.fill);ctx.lineWidth=8;ctx.beginPath();if(o.shape==="square")ctx.rect(o.x,o.y,o.w,o.h);else if(o.shape==="triangle"){ctx.moveTo(o.x+o.w/2,o.y);ctx.lineTo(o.x+o.w,o.y+o.h);ctx.lineTo(o.x,o.y+o.h);ctx.closePath()}else ctx.ellipse(o.x+o.w/2,o.y+o.h/2,o.w/2,o.h/2,0,0,Math.PI*2);ctx.stroke()
 }else if(o.type==="watermark"){ctx.fillStyle=color(o.fill);ctx.font=o.fontSize+"px Arial";ctx.textAlign="center";ctx.textBaseline="middle";ctx.fillText(o.text,o.x+o.w/2,o.y+o.h/2)}
 if(o.id===selected){ctx.strokeStyle="#e34d65";ctx.lineWidth=4;ctx.setLineDash([10,7]);ctx.strokeRect(o.x,o.y,o.w,o.h);ctx.setLineDash([]);ctx.fillStyle="#e34d65";ctx.fillRect(o.x+o.w-18,o.y+o.h-18,22,22)}ctx.restore()});
 if($("showInfinity").checked&&infinityLogo.complete&&infinityLogo.naturalWidth)ctx.drawImage(infinityLogo,75,75,115,115);
 if($("showSkilled").checked&&skilledLogo.complete&&skilledLogo.naturalWidth)ctx.drawImage(skilledLogo,890,75,110,110);
 if(photoImage){const s=Math.min(180/photoImage.width,150/photoImage.height);ctx.drawImage(photoImage,65,1110,photoImage.width*s,photoImage.height*s)}
 if(logoImage){const s=Math.min(100/logoImage.width,100/logoImage.height);ctx.drawImage(logoImage,910,1120,logoImage.width*s,logoImage.height*s)}
}
function loadImage(file,set){if(!file)return;const img=new Image();img.onload=()=>{set(img);draw()};img.src=URL.createObjectURL(file)}
document.querySelectorAll(".tab").forEach(b=>b.addEventListener("click",()=>{document.querySelectorAll(".tab").forEach(x=>x.classList.remove("active"));document.querySelectorAll(".panel").forEach(x=>x.classList.remove("active"));b.classList.add("active");$(b.dataset.panel).classList.add("active")}));
document.querySelectorAll(".template").forEach(b=>b.addEventListener("click",()=>{document.querySelectorAll(".template").forEach(x=>x.classList.remove("selected"));b.classList.add("selected");template=b.dataset.template;$("bgColor").value=pal().bg;draw()}));
$("title").addEventListener("input",e=>{const o=objects.find(x=>x.type==="title");o.text=e.target.value;draw()});
$("body").addEventListener("input",e=>{const parts=e.target.value.split(/\n\s*\n|\n/).map(x=>x.trim()).filter(Boolean),texts=objects.filter(x=>x.type==="text");parts.forEach((t,i)=>{if(texts[i])texts[i].text=t;else addObject("text",{text:t})});texts.slice(parts.length).forEach(o=>objects=objects.filter(x=>x.id!==o.id));draw()});
$("textColor").addEventListener("input",e=>{objects.filter(o=>o.type==="title"||o.type==="text").forEach(o=>o.fill=e.target.value);draw()});
$("bgColor").addEventListener("input",draw);$("watermark").addEventListener("input",e=>{const o=objects.find(x=>x.type==="watermark");o.text=e.target.value;draw()});$("username").addEventListener("input",draw);
["showInfinity","showSkilled"].forEach(id=>$(id).addEventListener("change",draw));
$("addText").addEventListener("click",()=>{const t=prompt("دەقەکەت بنووسە:");if(t)addObject("text",{text:t})});
$("addBox").addEventListener("click",()=>addObject("box"));$("addShape").addEventListener("click",()=>addObject("shape"));
$("addBullet").addEventListener("click",()=>addObject("text",{text:"• دەقی نوێ",fontSize:32}));
$("photo").addEventListener("change",e=>loadImage(e.target.files[0],v=>photoImage=v));$("logo").addEventListener("change",e=>loadImage(e.target.files[0],v=>logoImage=v));$("backgroundImage").addEventListener("change",e=>loadImage(e.target.files[0],v=>backgroundImage=v));$("clearBackground").addEventListener("click",()=>{backgroundImage=null;$("backgroundImage").value="";draw()});
const canvas=$("posterCanvas");function point(e){const r=canvas.getBoundingClientRect();return{x:(e.clientX-r.left)*W/r.width,y:(e.clientY-r.top)*H/r.height}}
canvas.addEventListener("pointerdown",e=>{const p=point(e),o=[...objects].reverse().find(o=>p.x>=o.x&&p.x<=o.x+o.w&&p.y>=o.y&&p.y<=o.y+o.h);if(!o){selected=null;draw();return}selected=o.id;drag={id:o.id,start:p,orig:{x:o.x,y:o.y,w:o.w,h:o.h},resize:p.x>o.x+o.w-28&&p.y>o.y+o.h-28};canvas.setPointerCapture(e.pointerId);draw()});
canvas.addEventListener("pointermove",e=>{if(!drag)return;const p=point(e),o=objects.find(x=>x.id===drag.id);if(!o)return;const dx=p.x-drag.start.x,dy=p.y-drag.start.y;if(drag.resize){o.w=Math.max(70,drag.orig.w+dx);o.h=Math.max(45,drag.orig.h+dy)}else{o.x=Math.max(0,Math.min(W-o.w,drag.orig.x+dx));o.y=Math.max(0,Math.min(H-o.h,drag.orig.y+dy))}draw()});
canvas.addEventListener("pointerup",()=>drag=null);canvas.addEventListener("pointercancel",()=>drag=null);
canvas.addEventListener("dblclick",e=>{const p=point(e),o=[...objects].reverse().find(o=>p.x>=o.x&&p.x<=o.x+o.w&&p.y>=o.y&&p.y<=o.y+o.h);if(o&&["title","text","watermark"].includes(o.type)){const t=prompt("دەقەکە دەستکاری بکە:",o.text);if(t!==null)o.text=t;draw()}});
$("download").addEventListener("click",()=>{selected=null;draw();canvas.toBlob(blob=>{const a=document.createElement("a");a.href=URL.createObjectURL(blob);a.download="skilled-study-poster.png";a.click();URL.revokeObjectURL(a.href)},"image/png")});
async function sendForm(form,url,out,filename){const btn=form.querySelector("button"),old=btn.textContent;btn.disabled=true;btn.textContent="تکایە چاوەڕێ بکە...";out.textContent="";try{const r=await fetch(url,{method:"POST",body:new FormData(form)});if(!r.ok){const er=await r.json().catch(()=>({detail:"هەڵەیەک ڕوویدا"}));throw new Error(er.detail||"هەڵەیەک ڕوویدا")}const blob=await r.blob(),a=document.createElement("a");a.href=URL.createObjectURL(blob);a.download=filename;a.click();URL.revokeObjectURL(a.href)}catch(er){out.textContent=er.message}finally{btn.disabled=false;btn.textContent=old}}
$("pdfForm").addEventListener("submit",e=>{e.preventDefault();sendForm(e.target,"/api/image-to-pdf",$("pdfResult"),"skilled-study.pdf")});
$("ocrLanguage").addEventListener("change",()=>{$("soraniFallback").hidden=$("ocrLanguage").value!=="sor";$("ocrResult").textContent=""});
$("copyClaudePrompt").addEventListener("click",async()=>{try{await navigator.clipboard.writeText($("claudePrompt").textContent);$("copyClaudePrompt").textContent="کۆپی کرا ✓"}catch{$("copyClaudePrompt").textContent="دەقەکە هەڵبژێردرا؛ Ctrl+C بکە"}});
$("ocrForm").addEventListener("submit",async e=>{e.preventDefault();const f=e.target,b=f.querySelector("button"),out=$("ocrResult"),old=b.textContent;if($("ocrLanguage").value==="sor"){$("soraniFallback").hidden=false;out.textContent="بۆ سۆرانی، ڕێگای جێگرەوەی Claude بەکاربهێنە.";return}b.disabled=true;b.textContent="تکایە چاوەڕێ بکە...";out.textContent="";try{const r=await fetch("/api/image-to-text",{method:"POST",body:new FormData(f)}),d=await r.json();if(!r.ok)throw new Error(d.detail||"OCR error");out.textContent=d.text||"هیچ دەقێک نەدۆزرایەوە."}catch(er){out.textContent=er.message}finally{b.disabled=false;b.textContent=old}});
draw();