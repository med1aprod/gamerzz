(() => {
  const system = "Ты — n.ai, официальный интеллект проекта Nexus RP. Отвечай по-русски и используй базу правил.";
  const history = [{role:"system",content:system + "\n" + (window.NEXUS_NAI_KNOWLEDGE || "")}];
  const input=document.getElementById("naiInput"), send=document.getElementById("naiSend");
  const conversation=document.getElementById("naiConversation"), intro=document.getElementById("naiIntro");
  const typing=document.getElementById("naiThinking"), toast=document.getElementById("naiToast");
  const steps=[...document.querySelectorAll(".status-step")], caption=document.getElementById("statusCaption");
  let busy=false,stageTimer=null;
  const esc=s=>String(s??"").replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));
  function stage(name){steps.forEach(el=>{const n=el.dataset.stage, i=["preparing","thinking","done"].indexOf(n),j=["preparing","thinking","done"].indexOf(name);el.classList.toggle("active",n===name);el.classList.toggle("done",i<j)});caption.textContent=name==="preparing"?"Подготавливаю запрос":name==="thinking"?"Анализирую запрос":"Ответ готов";typing.classList.add("active")}
  function add(role,text){const el=document.createElement("article");el.className="nai-message "+role;el.innerHTML='<div class="nai-bubble">'+(role==="user"?esc(text):'<div class="nai-who">NEXUS INTELLIGENCE</div><div class="nai-md"><p>'+esc(text).replace(/\n/g,"<br>")+"</p></div>")+"</div>";conversation.appendChild(el);conversation.scrollTop=conversation.scrollHeight}
  function finish(){typing.classList.remove("active");steps.forEach(el=>el.classList.remove("active","done"));caption.textContent="";busy=false;send.disabled=false;input.focus()}
  function request(q){if(busy||!q.trim())return;busy=true;send.disabled=true;input.value="";intro.classList.add("compact");conversation.classList.add("visible");add("user",q);history.push({role:"user",content:q});stage("preparing");stageTimer=setTimeout(()=>{if(busy)stage("thinking")},500);fetch("/api/nai",{method:"POST",headers:{"Content-Type":"application/json"},credentials:"same-origin",body:JSON.stringify({messages:history,mode:"standard"})}).then(r=>r.json().then(d=>{if(!r.ok||d.error)throw new Error(d.error||"API error");return d})).then(d=>{clearTimeout(stageTimer);const answer=d.data.choices[0].message.content||"Ответ не получен.";history.push({role:"assistant",content:answer});stage("done");setTimeout(()=>{add("assistant",answer);finish()},650)}).catch(e=>{clearTimeout(stageTimer);stage("done");setTimeout(()=>{add("assistant","Ошибка n.ai:\n"+e.message);toast.textContent="n.ai: "+e.message;toast.classList.add("show");setTimeout(()=>toast.classList.remove("show"),5000);finish()},650)})}
  send.addEventListener("click",()=>request(input.value));input.addEventListener("keydown",e=>{if(e.key==="Enter"&&!e.shiftKey){e.preventDefault();request(input.value)}});
  input.addEventListener("input",()=>{input.style.height="auto";input.style.height=Math.min(input.scrollHeight,150)+"px"});
  document.getElementById("naiSuggestions").addEventListener("click",e=>{const b=e.target.closest("button[data-q]");if(b)request(b.dataset.q)});
  const api=document.getElementById("naiApi");
  fetch("/api/nai",{credentials:"same-origin",cache:"no-store"}).then(async r=>{
    const raw=await r.text();let d={};try{d=raw?JSON.parse(raw):{}}catch(_){throw new Error("GET /api/nai вернул не JSON (HTTP "+r.status+"): "+raw.slice(0,160))}
    if(!r.ok)throw new Error("GET /api/nai: HTTP "+r.status+" "+(d.error||raw.slice(0,160)));
    return d;
  }).then(d=>{
    if(!d||typeof d.authenticated!=="boolean"){
      api.dataset.state="down";
      api.querySelector("span").textContent="ONREZA всё ещё отдаёт старую сборку Function: получены только configured/provider. Проверьте, что синхронизация репозитория опубликовала именно api/nai.nrz-fn.js и что правило /api/nai ведёт на функцию nai. Ничего вручную в режиме Production Deploy нажимать не нужно, если у проекта включена автопубликация.";
      return;
    }
    api.dataset.state=d.authenticated&&d.modelAvailable!==false?"up":"down";
    const bindings=d.keyBindings||{};
    const bindingInfo=["primary","reserveKey","reserve","reserveShort","keyReserve","key2"].filter(k=>typeof bindings[k]==="boolean").map(k=>k+"="+(bindings[k]?"on":"off")).join(", ");
    const environment=d.runtime&&d.runtime.environment?d.runtime.environment:"unknown";
    api.querySelector("span").textContent=(d.diagnostic||("Groq auth="+d.authenticated+", modelAvailable="+d.modelAvailable+", model="+(d.model||"не указан")))+(d.keySlot?" · активен: "+d.keySlot:"")+" · env: "+environment+(bindingInfo?" · bindings: "+bindingInfo:"")+(d.version?" · "+d.version:"");
  }).catch(e=>{api.dataset.state="down";api.querySelector("span").textContent="Диагностика API не удалась: "+e.message});

})();