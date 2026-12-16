import {useEffect,useState} from 'react'

export default function Navigation({replay}){
 const [shown,show]=useState(true)
 useEffect(()=>{
   let timer,x,y
   function reveal(){
     show(true)
     clearTimeout(timer)
     timer=setTimeout(()=>show(false),2600)
   }
   function down(e){x=e.clientX;y=e.clientY}
   function up(e){if(Math.hypot(x-e.clientX,y-e.clientY)<7)reveal()}
   function move(e){if(e.pointerType==='mouse'&&!e.buttons)reveal()}
   reveal()
   window.addEventListener('pointerdown',down)
   window.addEventListener('pointerup',up)
   window.addEventListener('pointermove',move)
   return ()=>{
     clearTimeout(timer)
     window.removeEventListener('pointerdown',down)
     window.removeEventListener('pointerup',up)
     window.removeEventListener('pointermove',move)
   }
 },[])
 return <nav aria-label="작품 조작" data-shown={shown}>
 <a href="../" aria-label="Joonghyunground 홈"><svg viewBox="0 0 24 24"><path d="M20 12H4m7-7-7 7 7 7"/></svg>Joonghyunground</a>
 <button type="button" onClick={e=>{e.currentTarget.blur();replay()}} aria-label="다시 보기" title="다시 보기 (R)"><svg viewBox="0 0 24 24"><path d="M4 10a8.5 8.5 0 1 1 1 7M4 4v6h6"/></svg></button>
 </nav>
}
