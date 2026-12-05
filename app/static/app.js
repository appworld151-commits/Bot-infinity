const $ = id => document.getElementById(id);
let template = "blue", extraBoxes = 0, addShape = false, addBullet = false;
let photoImage = null, logoImage = null, backgroundImage = null;
const infinityLogo = new Image(), skilledLogo = new Image();
infinityLogo.src = "/static/assets/infinity-science-12.png";
skilledLogo.src = "/static/assets/skilled-study-logo.png";
[infinityLogo, skilledLogo].forEach(img => img.onload = draw);
const palettes = {
 blue:{bg:"#eef5ff",accent:"#2e6db4",ink:"#173b70"},
 green:{bg:"#eff8f1",accent:"#3b8b63",ink:"#174b35"},
 paper:{bg:"#fffdf7",accent:"#a56b2a",ink:"#292929"},
 dark:{bg:"#172235",accent:"#638fce",ink:"#ffffff"},
 purple:{bg:"#f5f0ff",accent:"#8664c5",ink:"#4b327c"}
};
document.querySelectorAll(".tab").forEach(b=>b.addEventListener("click",()=>{
 document.querySelectorAll(".tab").forEach(x=>x.classList.remove("active"));
 document.querySelectorAll(".panel").forEach(x=>x.classList.remove("active"));
 b.classList.add("active"); $(b.dataset.panel).classList.add("active");
}));
document.querySelectorAll(".template").forEach(b=>b.addEventListener("click",()=>{
 document.querySelectorAll(".template").forEach(x=>x.classList.remove("selected"));
 b.classList.add("selected"); template=b.dataset.template;
 $("bgColor").value=palettes[template].bg; draw();
}));
["title","body","textColor","bgColor","watermark","username"].forEach(id=>$(id).addEventListener("input",draw));
["showInfinity","showSkilled"].forEach(id=>$(id).addEventListener("change",draw));
$("addBox").addEventListener("click",()=>{extraBoxes=Math.min(extraBoxes+1,5);draw()});
$("addShape").addEventListener("click",()=>{addShape=!addShape;draw()});
$("addBullet").addEventListener("click",()=>{addBullet=!addBullet;draw()});
function loadImage(file, setter){if(!file)return;const img=new Image();img.onload=()=>{setter(img);draw()};img.src=URL.createObjectURL(file)}
$("photo").addEventListener("change",e=>loadImage(e.target.files[0],v=>photoImage=v));
$("logo").addEventListener("change",e=>loadImage(e.target.files[0],v=>logoImage=v));
$("backgroundImage").addEventListener("change",e=>loadImage(e.target.files[0],v=>backgroundImage=v));
$("clearBackground").addEventListener("click",()=>{backgroundImage=null;$("backgroundImage").value="";draw()});
function rounded(ctx,x,y,w,h,r){ctx.beginPath();ctx.roundRect(x,y,w,h,r);ctx.fill();ctx.stroke()}
function fitLines(ctx,text,font,maxWidth){ctx.font=font;const out=[];for(const para of text.split("\n")){let line="";for(const word of para.split(/\s+/)){const test=(line+" "+word).trim();if(ctx.measureText(test).width>maxWidth&&line){out.push(line);line=word}else line=test}out.push(line)}return out}
function draw(){
 const c=$("posterCanvas"),ctx=c.getContext("2d"),p=palettes[template],W=c.width,H=c.height,pad=62;
 const bg=$("bgColor").value||p.bg,ink=$("textColor").value||p.ink;
 ctx.clearRect(0,0,W,H);ctx.fillStyle=bg;ctx.fillRect(0,0,W,H);
 if(backgroundImage){
   const scale=Math.max(W/backgroundImage.width,H/backgroundImage.height);
   const sw=W/scale,sh=H/scale,sx=(backgroundImage.width-sw)/2,sy=(backgroundImage.height-sh)/2;
   ctx.drawImage(backgroundImage,sx,sy,sw,sh,0,0,W,H);
   ctx.fillStyle=template==="dark"?"rgba(12,22,38,.42)":"rgba(255,255,255,.34)";
   ctx.fillRect(0,0,W,H);
 }
 ctx.strokeStyle=p.accent;ctx.lineWidth=5;ctx.beginPath();ctx.roundRect(24,24,W-48,H-48,28);ctx.stroke();
 ctx.fillStyle=p.accent;ctx.strokeStyle=p.accent;rounded(ctx,pad,68,W-2*pad,190,25);
 ctx.fillStyle="#fff";ctx.textAlign="center";ctx.textBaseline="middle";ctx.font="bold 48px Arial";
 const title=$("title").value||"Skilled Study";ctx.fillText(title.length>28?title.slice(0,28)+"…":title,W/2,163);
 // Two permanent channel logos, independently switchable
 if($("showInfinity").checked && infinityLogo.complete && infinityLogo.naturalWidth){
   const maxW=150,maxH=145,sc=Math.min(maxW/infinityLogo.width,maxH/infinityLogo.height);
   ctx.drawImage(infinityLogo,pad+12,88,infinityLogo.width*sc,infinityLogo.height*sc);
 }
 if($("showSkilled").checked && skilledLogo.complete && skilledLogo.naturalWidth){
   const size=112;ctx.save();ctx.beginPath();ctx.arc(W-pad-68,165,size/2,0,Math.PI*2);ctx.clip();
   ctx.drawImage(skilledLogo,W-pad-68-size/2,165-size/2,size,size);ctx.restore();
 }
 let sections=$("body").value.split(/\n\s*\n|\n/).map(s=>s.trim()).filter(Boolean);
 if(!sections.length)sections=["دەقەکەت لێرە بنووسە"];
 for(let i=0;i<extraBoxes;i++)sections.push("بەشی نوێ "+(i+1));
 const maxSections=Math.min(sections.length,7),gap=18,top=290;
 const boxH=Math.min(230,(H-top-145-gap*(maxSections-1))/maxSections);
 sections.slice(0,7).forEach((s,i)=>{
  const y=top+i*(boxH+gap);
  ctx.fillStyle=template==="dark"?"rgba(37,53,78,.88)":"rgba(255,255,255,.88)";ctx.strokeStyle=p.accent;ctx.lineWidth=3;
  rounded(ctx,pad,y,W-2*pad,boxH,20);
  ctx.fillStyle=ink;ctx.textAlign="right";ctx.textBaseline="top";
  const prefix=addBullet?"• ":"";
  const lines=fitLines(ctx,prefix+s,"34px Arial",W-2*pad-58);
  lines.slice(0,Math.max(1,Math.floor((boxH-38)/43))).forEach((line,j)=>ctx.fillText(line,W-pad-27,y+22+j*43));
 });
 if(addShape){ctx.strokeStyle=p.accent;ctx.lineWidth=7;ctx.beginPath();ctx.arc(W-115,H-118,34,0,Math.PI*2);ctx.stroke()}
 if(photoImage){const maxW=180,maxH=150,scale=Math.min(maxW/photoImage.width,maxH/photoImage.height);const w=photoImage.width*scale,h=photoImage.height*scale;ctx.drawImage(photoImage,pad+8,H-190,w,h)}
 if(logoImage){const max=100,scale=Math.min(max/logoImage.width,max/logoImage.height);ctx.drawImage(logoImage,W-pad-105,H-170,logoImage.width*scale,logoImage.height*scale)}
 ctx.fillStyle=p.accent;ctx.font="24px Arial";ctx.textAlign="center";ctx.textBaseline="middle";
 const footer=[$("watermark").value,$("username").value].filter(Boolean).join("  •  ");
 ctx.fillText(footer.slice(0,90),W/2,H-65);
}
$("download").addEventListener("click",()=>{
 draw();$("posterCanvas").toBlob(blob=>{const a=document.createElement("a");a.href=URL.createObjectURL(blob);a.download="skilled-study-poster.png";a.click();URL.revokeObjectURL(a.href)},"image/png");
});
draw();

async function sendForm(form,url,out,filename){
 const btn=form.querySelector("button");btn.disabled=true;const old=btn.textContent;btn.textContent="تکایە چاوەڕێ بکە...";
 out.textContent="";
 try{const r=await fetch(url,{method:"POST",body:new FormData(form)});if(!r.ok){const e=await r.json().catch(()=>({detail:"هەڵەیەک ڕوویدا"}));throw new Error(e.detail||"هەڵەیەک ڕوویدا")}
 const blob=await r.blob(),link=document.createElement("a");link.href=URL.createObjectURL(blob);link.download=filename;link.className="download";link.textContent="داگرتنی فایل";out.appendChild(link);
 }catch(e){out.textContent=e.message}finally{btn.disabled=false;btn.textContent=old}
}
$("pdfForm").addEventListener("submit",e=>{e.preventDefault();sendForm(e.target,"/api/image-to-pdf",$("pdfResult"),"skilled-study.pdf")});
const soraniFallback=$("soraniFallback");
$("ocrLanguage").addEventListener("change",()=>{soraniFallback.hidden=$("ocrLanguage").value!=="sor";$("ocrResult").textContent=""});
$("copyClaudePrompt").addEventListener("click",async()=>{const prompt=$("claudePrompt").textContent;try{await navigator.clipboard.writeText(prompt);$("copyClaudePrompt").textContent="کۆپی کرا ✓"}catch{const range=document.createRange();range.selectNodeContents($("claudePrompt"));const selection=getSelection();selection.removeAllRanges();selection.addRange(range);$("copyClaudePrompt").textContent="دەقەکە هەڵبژێردرا؛ Ctrl+C بکە"}});
$("ocrForm").addEventListener("submit",async e=>{
 e.preventDefault();const form=e.target,btn=form.querySelector("button"),out=$("ocrResult"),old=btn.textContent;
 if($("ocrLanguage").value==="sor"){soraniFallback.hidden=false;out.textContent="بۆ سۆرانی، ڕێگای جێگرەوەی Claude بەکاربهێنە.";return}
 btn.disabled=true;btn.textContent="تکایە چاوەڕێ بکە...";out.textContent="";
 try{const r=await fetch("/api/image-to-text",{method:"POST",body:new FormData(form)}),data=await r.json();if(!r.ok)throw new Error(data.detail||"OCR error");out.textContent=data.text||"هیچ دەقێک نەدۆزرایەوە."}
 catch(err){out.textContent=err.message}finally{btn.disabled=false;btn.textContent=old}
});
