const $=s=>document.querySelector(s);
const chat=$("#chat"), promptBox=$("#prompt"), mic=$("#micBtn");
let history=JSON.parse(localStorage.getItem("cart3r_history")||"[]");
let settings=JSON.parse(localStorage.getItem("cart3r_settings")||'{"apiUrl":"","lang":"ru-RU","speakOn":true}');
function addMessage(role,text,save=true){const el=document.createElement("article");el.className="msg "+(role==="user"?"user":"assistant");if(role!=="user"){const av=document.createElement("div");av.className="avatar";av.textContent="C";el.append(av)}
 const b=document.createElement("div");b.className="bubble";b.textContent=text;el.append(b);chat.append(el);chat.scrollTop=chat.scrollHeight;if(save){history.push({role,content:text});localStorage.setItem("cart3r_history",JSON.stringify(history.slice(-100)))}return b}
function speak(text){if(!settings.speakOn||!("speechSynthesis" in window))return;window.speechSynthesis.cancel();const u=new SpeechSynthesisUtterance(text);u.lang=settings.lang||"ru-RU";u.rate=1;window.speechSynthesis.speak(u)}
function restore(){history.forEach(m=>addMessage(m.role,m.content,false))}
if(history.length)restore();
function setStatus(t){$("#status").textContent=t}
async function send(){const text=promptBox.value.trim();if(!text)return;promptBox.value="";promptBox.style.height="auto";addMessage("user",text);const waiting=addMessage("assistant","Думаю…",false);$("#sendBtn").disabled=true;setStatus("ОБРАБАТЫВАЮ ЗАПРОС");
 try{if(!settings.apiUrl)throw new Error("Сначала укажи HTTPS-адрес AI-сервера в настройках.");const base=settings.apiUrl.replace(/\/+$/,"");const r=await fetch(base+"/api/chat",{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify({messages:history.slice(-30)})});const data=await r.json();if(!r.ok)throw new Error(data.error||"Ошибка сервера");const answer=data.reply||"Сервер вернул пустой ответ.";waiting.textContent=answer;history.push({role:"assistant",content:answer});localStorage.setItem("cart3r_history",JSON.stringify(history.slice(-100)));speak(answer);setStatus("ГОТОВ К РАБОТЕ")}
 catch(e){waiting.textContent="Не удалось получить ответ: "+e.message+"\n\nЧат и голосовой интерфейс готовы. Подключи сервер в ⚙ Настройки.";setStatus("НУЖНО ПОДКЛЮЧИТЬ AI-СЕРВЕР")}
 finally{$("#sendBtn").disabled=false}}
$("#sendBtn").addEventListener("click",send);promptBox.addEventListener("keydown",e=>{if(e.key==="Enter"&&!e.shiftKey){e.preventDefault();send()}});promptBox.addEventListener("input",()=>{promptBox.style.height="auto";promptBox.style.height=Math.min(promptBox.scrollHeight,120)+"px"});
$("#settingsBtn").onclick=()=>{$("#apiUrl").value=settings.apiUrl;$("#lang").value=settings.lang;$("#speakOn").checked=settings.speakOn;$("#settings").showModal()};
$("#saveSettings").onclick=()=>{settings={apiUrl:$("#apiUrl").value.trim(),lang:$("#lang").value,speakOn:$("#speakOn").checked};localStorage.setItem("cart3r_settings",JSON.stringify(settings));setStatus(settings.apiUrl?"СЕРВЕР НАСТРОЕН":"НУЖНО ПОДКЛЮЧИТЬ AI-СЕРВЕР")};
$("#clearBtn").onclick=()=>{if(confirm("Удалить всю историю переписки?")){history=[];localStorage.removeItem("cart3r_history");chat.innerHTML="";addMessage("assistant","История очищена. Я снова готов к работе.")}};
const SpeechRecognition=window.SpeechRecognition||window.webkitSpeechRecognition;
if(SpeechRecognition){const rec=new SpeechRecognition();rec.continuous=false;rec.interimResults=true;rec.onstart=()=>{mic.classList.add("listening");setStatus("СЛУШАЮ…")};rec.onend=()=>{mic.classList.remove("listening");setStatus("ГОТОВ К РАБОТЕ")};rec.onerror=e=>{mic.classList.remove("listening");setStatus("МИКРОФОН: "+e.error)};rec.onresult=e=>{let s="";for(let i=e.resultIndex;i<e.results.length;i++)s+=e.results[i][0].transcript;promptBox.value=s};mic.onclick=()=>{try{rec.lang=settings.lang||"ru-RU";rec.start()}catch(e){setStatus("РАСПОЗНАВАНИЕ УЖЕ ЗАПУЩЕНО")}}}
else{mic.onclick=()=>alert("Распознавание речи недоступно в этом браузере. Используй диктовку клавиатуры iPhone.");}
if("serviceWorker" in navigator)window.addEventListener("load",()=>navigator.serviceWorker.register("/sw.js").catch(()=>{}));
