// Pure rules. Keep the original shape indices / colours for sc-friend-puzzle-v1.
export function puzzleRules(){
 const shapes=["1","11","111","1111","1/1","1/1/1","11/11","10/11","01/11","11/01","111/010","011/110","10/10/11","111/111/111"].map(pattern=>{
   const rows=pattern.split("/")
   const w=rows[0].length,h=rows.length
   const parts=rows.flatMap((row,y)=>[...row].flatMap((v,x)=>v==="1"?[[x,y]]:[]))
   const anchors=[]
   for(let y=0;y<=7-h;y++)for(let x=0;x<=7-w;x++){
     const ids=parts.map(([dx,dy])=>x+dx+(y+dy)*7)
     anchors.push({start:y*7+x,ids,cx:x+(w-1)/2,cy:y+(h-1)/2})
   }
   return {w,h,parts,anchors}
 })
 const rows=Array.from({length:7},(_,y)=>Array.from({length:7},(_,x)=>7*y+x))
 const lines=[...rows,...rows.map((_,x)=>rows.map(row=>row[x]))]
 const free=(board,move)=>move.ids.every(n=>!board[n])
 // Compute once after a placement. Pointer motion only compares distances.
 function choices(board,i){
   if(i<0)return []
   const legal=[]
   for(const move of shapes[i].anchors){
     if(!free(board,move))continue
     const full=lines.filter(line=>line.every(n=>board[n]||move.ids.includes(n)))
     let rank=full.length*100
     for(const n of move.ids){
       for(const edge of [n%7===0||board[n-1],n%7===6||board[n+1],n<7||board[n-7],n>=42||board[n+7]]){
         if(edge)rank++
       }
     }
     legal.push({...move,rank,full})
   }
   // Prefer a line, then adjacent blocks. Stable ties start in the top left.
   return legal.sort((a,b)=>b.rank-a.rank)
 }
 function tap(legal,n){
   // Respect the suggested footprint, then a precise upper-left tap, then
   // any placement covering the touched square, even at the bottom/right.
   if(legal[0]?.ids.includes(n))return legal[0]
   return legal.find(m=>m.start===n&&m.ids.includes(n))||legal.find(m=>m.ids.includes(n))
 }
 function snap(legal,x,y){
   if(!legal.length)return
   if(x<-.68||x>6.68||y<-.68||y>6.68)return
   // Clamp the *centre* of a wide shape to the inside of the board first.
   const halfX=legal[0].cx-legal[0].start%7
   const halfY=legal[0].cy-Math.floor(legal[0].start/7)
   x=Math.max(halfX,Math.min(6-halfX,x))
   y=Math.max(halfY,Math.min(6-halfY,y))
   let closest,limit=1.22**2
   for(const move of legal){
     const d=(x-move.cx)**2+(y-move.cy)**2
     if(d<limit){closest=move;limit=d}
   }
   return closest
 }
 function place(board,move,colour){
   const next=board.slice()
   for(const n of move.ids)next[n]=colour
   const count=move.full.length
   const removed=[...new Set(move.full.flat())]
   for(const n of removed)next[n]=0
   return {board:next,removed,count,gain:move.ids.length+20*count+10*count*(count-1)}
 }
 // Each new tray has a path through all three pieces. Use the same suggestions
 // as the board, so taking the hints always leaves a legal next move.
 function deal(board,random=Math.random){
   let trial=board
   const tray=[]
   for(let k=0;k<3;k++){
     const spaces=trial.filter(v=>!v).length
     const small=k===2||spaces<18
     const pool=shapes.flatMap((s,i)=>{
       if(s.parts.length>(small?3:spaces<28?4:9))return []
       if(!s.anchors.some(move=>free(board,move)&&free(trial,move)))return []
       return [i]
     })
     const unique=pool.filter(i=>!tray.includes(i))
     const candidates=unique.length?unique:pool
     const id=candidates[Math.floor(random()*candidates.length)]??0
     tray.push(id)
     trial=place(trial,choices(trial,id)[0],1).board
   }
   return tray
 }
 // Rank once per placement. If the first move blocks the next piece,
 // try a different footprint before changing the selected slot.
 function assist(board,tray){
   const options=tray.map(i=>choices(board,i))
   const fits=(b,id)=>shapes[id].anchors.some(m=>free(b,m))
   let first=options.findIndex(a=>a.length),found=false
   if(first<0)return {options,first}
   for(let slot=0;slot<tray.length;slot++){
     if(!options[slot].length)continue
     const rest=tray.filter((id,i)=>i!==slot&&id>=0)
     if(!rest.length)break
     const safe=options[slot].findIndex(move=>{
       const next=place(board,move,1).board
       return rest.some(id=>fits(next,id))
     })
     if(safe<0)continue
     if(safe)options[slot].unshift(...options[slot].splice(safe,1))
     if(!found){first=slot;found=true}
   }
   return {options,first}
 }
 return {shapes,choices,tap,snap,place,deal,assist}
}
