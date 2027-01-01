import { useEffect, useState } from "react";

const files = {"Windows x64":"Gaio-Setup.exe","Mac Apple Silicon":"Gaio-arm64.dmg","Mac Intel":"Gaio-x64.dmg"};
export default function DesktopDownloads(){
  const [platform,setPlatform]=useState("");
  useEffect(()=>{
    if(window.gaioDesktop) return;
    if(/Windows/.test(navigator.userAgent)) setPlatform("Windows");
    else if(/Macintosh/.test(navigator.userAgent) && navigator.maxTouchPoints<2) setPlatform("Mac");
    else setPlatform("outro");
  },[]);
  if(!platform) return null;
  return <section style={{textAlign:"center",padding:"18px 16px"}} aria-label="Baixar Gaio Desktop">
    <div style={{fontWeight:700}}>Gaio Desktop · versão de teste</div>
    <div style={{display:"flex",justifyContent:"center",gap:12,flexWrap:"wrap",margin:"12px 0"}}>
      {Object.entries(files).sort(([a],[b])=>Number(b.startsWith(platform))-Number(a.startsWith(platform))).map(([name,file])=>
        <a key={file} href={"https://github.com/garciagoedert/gaio/releases/download/v0.1.0/"+file}
          style={{background:name.startsWith(platform)?"#fff":"#302d53",color:name.startsWith(platform)?"#272451":"white",padding:"11px 18px",borderRadius:12,fontWeight:700,textDecoration:"none"}}>
          ↓ Baixar para {name}
        </a>)}
    </div>
    <small>Requer internet. Instaladores sem assinatura de distribuição podem ser bloqueados pelo sistema.</small>
  </section>;
}
