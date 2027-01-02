"use client";
import { useEffect, useId, useRef } from "react";

const shapes = {
  blue: ["#469BFF","#1863ED","#103CAD","M42 12H78Q108 12 108 42V78Q108 108 78 108H42Q12 108 12 78V42Q12 12 42 12Z",58,13.2],
  violet: ["#BD9AFF","#8649EE","#50209E","M60 5Q96 5 96 41V84Q96 115 65 115H55Q24 115 24 84V41Q24 5 60 5Z",52,10.8],
  mint: ["#51EBB1","#00A676","#00634F","M60 12a48 48 0 1 0 .01 0Z",58,12.5],
  amber: ["#FFCA70","#FF791B","#C13A06","M44 22Q60 -4 76 22L111 81Q125 107 95 107H25Q-5 107 9 81Z",71,11.8],
  sky: ["#82E8FF","#149CDC","#075DAE","M30 99C-4 99 -5 51 24 48C32 7 85 7 93 48C124 49 125 99 91 99Z",65,12],
};

function Mascot({kind}) {
  const id = "gaio"+useId().replace(/[^a-zA-Z0-9]/g,"");
  const [top,mid,base,path,y,r]=shapes[kind];
  const ref = name => "url(#"+id+name+")";
  return <span className={"gaio-pal "+kind}>
    <svg viewBox="0 0 120 120" focusable="false">
      <defs>
        <linearGradient id={id+"body"} x2="0" y2="1">
          <stop stopColor={top}/><stop offset=".46" stopColor={mid}/><stop offset="1" stopColor={base}/>
        </linearGradient>
        <linearGradient id={id+"edge"} x2="0" y2="1">
          <stop stopColor="white" stopOpacity=".8"/><stop offset=".5" stopColor={top} stopOpacity=".25"/><stop offset="1" stopColor={top}/>
        </linearGradient>
        <radialGradient id={id+"pearl"} cx=".44" cy=".3" r=".73">
          <stop stopColor="white"/><stop offset=".65" stopColor="#FCFEFF"/><stop offset=".9" stopColor="#E8F2FF"/><stop offset="1" stopColor="#C2D7FF"/>
        </radialGradient>
      </defs>
      <path d={path} fill={ref("body")} stroke={ref("edge")} strokeWidth="1.1"/>
      <g className="pal-gaze">
        <g className="pal-blink">
          {[-1,1].map(side=><circle key={side} cx={60+side*r*1.32} cy={y} r={r} fill={ref("pearl")}/>)}
        </g>
      </g>
    </svg>
  </span>;
}

function useGaze() {
  const group=useRef(null);
  useEffect(()=>{
    const media=matchMedia("(prefers-reduced-motion: no-preference) and (pointer: fine)");
    const face=group.current.querySelector(".blue");
    let frame;
    function follow({clientX,clientY}){
      if(!media.matches) return;
      cancelAnimationFrame(frame);
      frame=requestAnimationFrame(()=>{
        const b=face.getBoundingClientRect();
        const dx=clientX-b.left-b.width/2, dy=clientY-b.top-b.height/2;
        const scale=6/Math.max(80,Math.hypot(dx,dy));
        face.style.setProperty("--gx",dx*scale+"px");
        face.style.setProperty("--gy",dy*scale+"px");
      });
    }
    window.addEventListener("pointermove",follow);
    return ()=>{window.removeEventListener("pointermove",follow);cancelAnimationFrame(frame);};
  },[]);
  return group;
}

export function HomeMascot({iconRef}) {
  const group = useGaze();
  return <span ref={group} className="gaio-pals home-pal" aria-hidden="true">
    <span ref={iconRef}><Mascot kind="blue" /></span>
  </span>;
}

export function BrazilMascot({ size = 44 }) {
  const id = "gaiobr" + useId().replace(/[^a-zA-Z0-9]/g, "");
  const group = useGaze();
  const ref = (name) => `url(#${id}${name})`;
  return (
    <span
      ref={group}
      className="gaio-pals home-pal"
      aria-hidden="true"
      style={{
        width: size,
        height: size,
        display: "flex",
        alignItems: "center",
        justifyContent: "center",
        margin: 0,
        padding: 0,
        lineHeight: 0,
      }}
    >
      <span
        className="gaio-pal blue"
        style={{
          width: size,
          height: size,
          display: "block",
          margin: 0,
          padding: 0,
          lineHeight: 0,
        }}
      >
        <svg viewBox="0 0 120 120" focusable="false" style={{ width: "100%", height: "100%", display: "block" }}>
          <defs>
            <linearGradient id={id + "bg"} x2="0" y2="1">
              <stop stopColor="#2EE68E" />
              <stop offset=".5" stopColor="#009C3B" />
              <stop offset="1" stopColor="#006B2A" />
            </linearGradient>
            <linearGradient id={id + "diamond"} x2="0" y2="1">
              <stop stopColor="#FFE854" />
              <stop offset="1" stopColor="#F5B800" />
            </linearGradient>
            <linearGradient id={id + "edge"} x2="0" y2="1">
              <stop stopColor="white" stopOpacity=".8" />
              <stop offset=".5" stopColor="#2EE68E" stopOpacity=".25" />
              <stop offset="1" stopColor="#2EE68E" />
            </linearGradient>
            <radialGradient id={id + "globe"} cx=".5" cy=".42" r=".65">
              <stop stopColor="#3B82F6" />
              <stop offset=".7" stopColor="#1D4ED8" />
              <stop offset="1" stopColor="#0F2A7A" />
            </radialGradient>
            <radialGradient id={id + "pearl"} cx=".44" cy=".3" r=".73">
              <stop stopColor="white" />
              <stop offset=".65" stopColor="#FCFEFF" />
              <stop offset=".9" stopColor="#E8F2FF" />
              <stop offset="1" stopColor="#C2D7FF" />
            </radialGradient>
          </defs>
          <path
            d="M42 12H78Q108 12 108 42V78Q108 108 78 108H42Q12 108 12 78V42Q12 12 42 12Z"
            fill={ref("bg")}
            stroke={ref("edge")}
            strokeWidth="1.2"
          />
          <polygon points="60,21 99,60 60,99 21,60" fill={ref("diamond")} opacity=".96" />
          <circle cx="60" cy="60" r="24" fill={ref("globe")} />
          <g className="pal-gaze">
            <g className="pal-blink">
              {[-1, 1].map((side) => (
                <circle key={side} cx={60 + side * 12.2} cy={58} r={10.2} fill={ref("pearl")} />
              ))}
            </g>
          </g>
        </svg>
      </span>
    </span>
  );
}

export default function Mascots({hero=false}) {
  const group = useGaze();
  return <div ref={group} aria-hidden="true" className={"gaio-pals"+(hero?" hero-pals":"")}>
    {(hero?["violet","blue","mint"]:["sky","violet","blue","mint","amber"]).map(kind=><Mascot key={kind} kind={kind}/>)}
  </div>;
}
