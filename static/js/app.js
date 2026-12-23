document.addEventListener("DOMContentLoaded",()=>{
  const menuBtn=document.getElementById("menuBtn"); if(menuBtn) menuBtn.addEventListener("click",()=>document.body.classList.toggle("menu-open"));
  const mobileMenuBtn=document.getElementById("mobileMenuBtn"); if(mobileMenuBtn) mobileMenuBtn.addEventListener("click",()=>document.body.classList.toggle("menu-open"));
  document.querySelectorAll(".sidebar a").forEach(a=>a.addEventListener("click",()=>document.body.classList.remove("menu-open")));
  const liteBtn=document.getElementById("liteModeBtn"); const applyLite=(v)=>{document.body.classList.toggle("lite-mode",v)}; applyLite(localStorage.getItem("farmer-crop-assistant-lite")==="1"); if(liteBtn) liteBtn.addEventListener("click",()=>{const v=!document.body.classList.contains("lite-mode");localStorage.setItem("farmer-crop-assistant-lite",v?"1":"0");applyLite(v)});
  const connection=document.getElementById("connectionText"); const updateConnection=()=>{if(connection) connection.textContent=navigator.onLine?"Online":"Offline"}; window.addEventListener("online",updateConnection);window.addEventListener("offline",updateConnection);updateConnection();
  if("serviceWorker" in navigator) navigator.serviceWorker.register("/service-worker.js").catch(()=>{});

  const liveBtn=document.getElementById("liveWeatherBtn");
  if(liveBtn) liveBtn.addEventListener("click",async()=>{
    const location=liveBtn.dataset.location||window.cropPilotLocation||"";
    if(!location){alert("Please add your village/city in your farm profile first.");return}
    const old=liveBtn.textContent; liveBtn.disabled=true; liveBtn.textContent="Loading weather...";
    try{const r=await fetch(`/api/weather?location=${encodeURIComponent(location)}`);const d=await r.json();if(!r.ok) throw new Error(d.error||"Weather unavailable");
      document.getElementById("temp").value=d.temperature ?? ""; document.getElementById("humidity").value=d.humidity ?? "";
      // Current daily rain is not the same as full-season rainfall. Keep rainfall field unchanged unless it is empty.
      liveBtn.textContent=`✓ ${d.location}: ${d.temperature}°C, ${d.humidity}%`;
    }catch(e){alert("Live weather could not be loaded. Please check your internet and location.");liveBtn.textContent=old}finally{liveBtn.disabled=false}
  });

});