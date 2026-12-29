// Keep one user-activated media element for the whole tour on mobile.
// A monotonically increasing ticket invalidates delayed play() and error callbacks.
export function createVoices(clips){
 return function companionVoice(change=()=>{},unavailable=()=>{}){
   let player,session,timer,sounding=false,busy=false,ticket=0
   function stop(){
     ++ticket
     clearTimeout(timer)
     if(player&&busy){
       player.onplaying=player.onwaiting=player.onended=player.onerror=null
       player.pause()
       player.removeAttribute("src")
       player.load()
     }
     try{if(session?.type==="playback")session.type="auto"}catch{}
     session=null;sounding=false;busy=false;change(false,false)
   }
   function play(name,speed=1,done){
     stop()
     if(!window.Audio||!clips[name]?.src)return unavailable()
     const id=ticket
     const fail=()=>{if(id===ticket){stop();unavailable()}}
     const pending=()=>{
       if(id!==ticket)return
       clearTimeout(timer);timer=setTimeout(fail,9500)
       busy=true;sounding=false;change(true,false)
     }
     try{
       player??=new Audio()
       player.onwaiting=pending
       player.onplaying=()=>{
         if(id!==ticket)return
         clearTimeout(timer)
         sounding=true;change(true,true)
       }
       player.onended=()=>{if(id===ticket){stop();done?.()}}
       player.onerror=fail
       try{
         if(navigator.audioSession?.type==="auto"){
           navigator.audioSession.type="playback";session=navigator.audioSession
         }
       }catch{}
       pending()
       player.src=clips[name].src
       player.defaultPlaybackRate=player.playbackRate=speed
       player.play()?.catch(fail)
     }catch{fail()}
   }
   return {play,stop,get busy(){return busy},get sounding(){return sounding}}
 }
}
