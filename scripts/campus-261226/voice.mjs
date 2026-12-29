// Audio from ThaiVoice via Tatoeba, CC BY 4.0. Cuts, pitch, timing and level
// adjusted for this character. See voice/README.md for the original takes.
export function guideCue(topic,again){
 if(again)return ["bulletin","guest","announcements","news","guide"].includes(topic)?"read":"here"
 switch(topic){
   case "guest":return "hi"
   case "home":return "welcome"
   case "calendar":case "agenda":case "filter":case "events":return "calendar"
   case "survey":case "poll":return "survey"
   case "feedback":case "place":case "help":case "lost":case "privacy":return "relax"
   case "sheet":case "academic":case "grade":case "gpa":return "practice"
   case "news":case "bulletin":case "terms":case "guide":case "pdpa":case "announcements":
   case "policy":case "council-policies":case "inbox":case "item":return "read"
   case "atlas":case "school-map":case "directory":case "links":case "saved":case "contact":return "here"
   default:return "look"
 }
}

// Bundled clips play on the initiating tap, including offline. A future exact
// recording may fail to load. Only fall back to the local human take.
export function createVoices(clips){
 return function companionVoice(change=()=>{},unavailable=()=>{}){
   let player=null,session,timer,sounding=false
   function stop(){
     clearTimeout(timer)
     const old=player
     player=null
     if(old){
       old.onplaying=old.onwaiting=old.onpause=old.onended=old.onerror=null
       old.pause()
       old.removeAttribute("src")
       old.load()
     }
     try{if(session?.type==="playback")session.type="auto"}catch{}
     session=null;sounding=false
     change(false,false)
   }
   function play(name,speed=1,recording){
     stop()
     if(!window.Audio||!clips[name])return unavailable()
     const audio=player=new Audio()
     const fail=()=>{
       if(player!==audio)return
       stop()
       if(recording)play(name,speed)
       else unavailable()
     }
     const pending=()=>{
       if(player!==audio)return
       clearTimeout(timer)
       timer=setTimeout(fail,5000)
       sounding=false;change(true,false)
     }
     audio.onwaiting=audio.onpause=pending
     audio.onplaying=()=>{
       if(player!==audio)return
       clearTimeout(timer)
       sounding=true;change(true,true)
     }
     audio.onended=()=>{if(player===audio)stop()}
     audio.onerror=fail
     try{
       if(navigator.audioSession?.type==="auto"){
         navigator.audioSession.type="playback"
         session=navigator.audioSession
       }
     }catch{}
     pending()
     try{
       audio.src=recording||"data:audio/mpeg;base64,"+clips[name]
       audio.playbackRate=speed
       audio.play()?.catch(fail)
     }catch{fail()}
   }
   return {play,stop,get busy(){return !!player},get sounding(){return sounding}}
 }
}
