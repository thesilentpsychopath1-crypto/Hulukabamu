const $ = s => document.querySelector(s);
const $$ = s => [...document.querySelectorAll(s)];
const splash = $("#splash"), sidebar = $("#sidebar"), backdrop = $("#backdrop");
const menuBtn = $("#menuBtn"), moreMenu = $("#moreMenu"), input = $("#input");
const messagesEl = $("#messages"), typing = $("#typing"), suggestions = $("#suggestions");
const welcome = $("#welcome");

let chats = JSON.parse(localStorage.getItem("learnex_chats") || "[]");
let current = JSON.parse(localStorage.getItem("learnex_current") || "null");

function save(){
  localStorage.setItem("learnex_chats", JSON.stringify(chats.slice(0,30)));
  localStorage.setItem("learnex_current", JSON.stringify(current));
}
function esc(s){return String(s).replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));}
function renderHistory(){
  const list=$("#historyList");
  list.innerHTML="";
  chats.forEach((c,i)=>{
    const b=document.createElement("button");
    b.className="history-item"+(current?.id===c.id?" active":"");
    b.textContent=c.title||"New chat";
    b.onclick=()=>loadChat(c.id);
    list.appendChild(b);
  });
  if(!chats.length) list.innerHTML='<div style="font-size:11px;color:#a2a7bb;padding:8px">No previous chats yet.</div>';
}
function newChat(){
  current={id:Date.now().toString(),title:"New Chat",messages:[]};
  save(); renderHistory(); renderMessages(); closeMenus();
}
function loadChat(id){
  const found=chats.find(c=>c.id===id);
  if(found){current=JSON.parse(JSON.stringify(found));save();renderHistory();renderMessages();closeMenus();}
}
function archiveCurrent(){
  if(!current) return;
  if(current.messages.length){
    current.title=(current.messages.find(m=>m.role==="user")?.text||"New Chat").slice(0,42);
    const idx=chats.findIndex(c=>c.id===current.id);
    if(idx>=0) chats[idx]=current; else chats.unshift(current);
    chats=chats.filter(c=>c.messages?.length);
    save(); renderHistory();
  }
}
function clearCurrent(){
  current={id:Date.now().toString(),title:"New Chat",messages:[]};
  save();renderMessages();renderHistory();closeMenus();
}
function renderMessages(){
  messagesEl.innerHTML="";
  if(!current || !current.messages?.length){
    welcome.style.display="flex"; suggestions.style.display="grid";
    return;
  }
  welcome.style.display="none"; suggestions.style.display="none";
  current.messages.forEach(m=>{
    const row=document.createElement("div");
    row.className="msg "+(m.role==="user"?"user":"assistant");
    if(m.role==="assistant"){
      row.innerHTML=`<div class="avatar"><img src="/learnex-logo.png" alt=""></div><div><div class="bubble">${format(m.text)}</div><div class="msg-meta">LEARNEX AI</div></div>`;
    }else{
      row.innerHTML=`<div><div class="bubble">${format(m.text)}</div><div class="msg-meta" style="text-align:right">You</div></div>`;
    }
    messagesEl.appendChild(row);
  });
  requestAnimationFrame(scrollBottom);
}
function format(text){
  // Lightweight markdown rendering without a client-side markdown dependency.
  let s=esc(text);
  s=s.replace(/```([\s\S]*?)```/g,'<pre style="overflow:auto;background:#101536;color:#eef1ff;padding:12px;border-radius:12px">$1</pre>');
  s=s.replace(/\*\*(.*?)\*\*/g,'<strong>$1</strong>');
  s=s.replace(/`([^`]+)`/g,'<code>$1</code>');
  return s;
}
function scrollBottom(){const c=$("#chat");c.scrollTop=c.scrollHeight;}
function closeMenus(){
  moreMenu.classList.remove("open");sidebar.classList.remove("open");backdrop.classList.remove("show");
}
function toggleMore(){moreMenu.classList.toggle("open");}
function openSidebar(){sidebar.classList.add("open");backdrop.classList.add("show");moreMenu.classList.remove("open");}
async function sendMessage(text){
  text=(text||input.value).trim();
  if(!text) return;
  if(!current) current={id:Date.now().toString(),title:"New Chat",messages:[]};
  current.messages.push({role:"user",text});
  if(current.title==="New Chat") current.title=text.slice(0,42);
  input.value=""; input.style.height="auto";
  renderMessages(); typing.classList.remove("hidden"); scrollBottom();
  const history=current.messages.slice(0,-1).map(m=>({role:m.role==="user"?"user":"model",text:m.text}));
  try{
    const r=await fetch("/api/chat",{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify({message:text,history})});
    const data=await r.json();
    if(!r.ok) throw new Error(data.error||"Request failed");
    current.messages.push({role:"assistant",text:data.text});
  }catch(e){
    current.messages.push({role:"assistant",text:"Sorry — I couldn't reach Gemini right now.\n\n"+e.message});
  }finally{
    typing.classList.add("hidden"); archiveCurrent(); renderMessages(); save(); renderHistory(); scrollBottom();
  }
}
$("#sendBtn").onclick=()=>sendMessage();
input.addEventListener("input",()=>{input.style.height="auto";input.style.height=Math.min(input.scrollHeight,120)+"px"});
input.addEventListener("keydown",e=>{if(e.key==="Enter"&&!e.shiftKey){e.preventDefault();sendMessage()}});
$$(".suggestion").forEach(b=>b.onclick=()=>sendMessage(b.dataset.prompt));
menuBtn.onclick=toggleMore;
$("#menuNew").onclick=newChat;
$("#menuHistory").onclick=openSidebar;
$("#menuClear").onclick=clearCurrent;
$("#newChatSide").onclick=newChat;
$("#closeSidebar").onclick=closeMenus;
backdrop.onclick=closeMenus;
$("#clearBtn").onclick=clearCurrent;
$("#clearAll").onclick=()=>{if(confirm("Clear all saved chats?")){chats=[];save();renderHistory();clearCurrent();}};
$("#attachBtn").onclick=toggleMore;
$("#micBtn").onclick=()=>{
  if(!("webkitSpeechRecognition" in window||"SpeechRecognition" in window)){input.focus();return;}
  const R=window.SpeechRecognition||window.webkitSpeechRecognition; const rec=new R();
  rec.lang=/[\u0980-\u09FF]/.test(input.value)?"bn-IN":"en-IN"; rec.interimResults=false;
  rec.onresult=e=>{input.value=e.results[0][0].transcript;input.dispatchEvent(new Event("input"))};
  rec.start();
};
document.addEventListener("click",e=>{if(moreMenu.classList.contains("open")&&!moreMenu.contains(e.target)&&!menuBtn.contains(e.target)&&!$("#attachBtn").contains(e.target))moreMenu.classList.remove("open")});
window.addEventListener("load",()=>{
  if(!current) current={id:Date.now().toString(),title:"New Chat",messages:[]};
  renderHistory();renderMessages();
  setTimeout(()=>splash.classList.add("hide"),2200);
  setTimeout(()=>splash.remove(),2800);
});
