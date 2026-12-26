export function starlight(js){
 function change(a,b,end){
  const i=js.indexOf(a),j=end?js.indexOf(end,i+a.length):i+a.length
  if(i<0||j<0||js.lastIndexOf(a)!==i)throw Error('Unexpected v90 anchor '+a)
  js=js.slice(0,i)+b+js.slice(j)
 }
 // Let the native dialog finish restoring focus before React removes it.
 change('return h("dialog",{ref,className:"journal-reader"',`function dismiss(event){
      const keyboard=event.type==="cancel"||(event.type==="click"&&event.detail===0&&!event.pointerType);
      ref.current.close();
      close(keyboard);
    }
    return h("dialog",{ref,className:"journal-reader"`)
 change('onCancel:e=>{e.preventDefault();close()},onClick:e=>{if(e.target===ref.current)close()}', 'onCancel:e=>{e.preventDefault();dismiss(e)},onClick:e=>{if(e.target===ref.current)dismiss(e)}')
 change('className:"journal-close",onClick:close','className:"journal-close",onClick:dismiss')
 change('close:()=>{open("");requestAnimationFrame(()=>lastCard.current?.focus({preventScroll:true}))}',`close:keyboard=>{
        const card=lastCard.current;
        open("");
        if(keyboard)card?.focus({preventScroll:true});
        else if(card){
          card.dataset.touchClosed="true";
          card.blur();
        }
      }`)
 change('lastCard.current=e.currentTarget;request?', 'lastCard.current=e.currentTarget;delete e.currentTarget.dataset.touchClosed;request?')
 change('const sync=()=>select(location.hash.slice(1));',`const sync=()=>select(location.hash.slice(1));
      const resume=e=>{if(e.key==="Tab"&&lastCard.current)delete lastCard.current.dataset.touchClosed};
      window.addEventListener("keydown",resume);`)
 change('return ()=>window.removeEventListener("hashchange",sync);','return ()=>{window.removeEventListener("hashchange",sync);window.removeEventListener("keydown",resume)};')
 change('function Welcome({rows}){','function Welcome({rows,years}){')
 change('h("div",{className:"wrap council-bottom"},',`h("div",{className:"wrap guest-end"},
        h(journal.Stats),
        h("div",{className:"guest-info"},
          h("div",{className:"guest-name"},h(Mark,{logo:site.logo}),h("div",null,h("strong",null,site.title||"สภานักเรียน"),h("span",null,site.subtitle||"Student Council"))),
          years?.[0]&&h("p",null,"ปีการศึกษา ",years[0]),
          h("p",null,site.school),
          h("div",{className:"guest-address"},
            h("strong",null,"ติดต่อสภานักเรียน"),
            h("address",null,site.contact||"ห้องสภานักเรียน • 248/89 หมู่บ้านสัมมากร ถนนรามคำแหง แขวงสะพานสูง เขตสะพานสูง กรุงเทพมหานคร 10240"),
            h("a",{href:"https://preview.ntun.ac.th/",target:"_blank",rel:"noopener noreferrer"},"เว็บไซต์โรงเรียน",arrow()))),
        h("small",{className:"guest-credit"},"© ",Number(years?.[0])-543||new Date().getFullYear()," ",site.title||"สภานักเรียน"," ",site.school))),
      `,'h("dialog",{ref:dialog,className:"council-dialog"')
 change('function Sky(){',`function Sky(){
    return h("div",{className:"nightfall","aria-hidden":true},
      Array.from({length:23},(_,i)=>h("i",{key:i,style:{left:(i*37%97+2)+"%",top:(20+i*31%66)+"%","--size":(5+i%4*2)+"px",animationDelay:-i*.73+"s"}})),
      [54,92,111,76,104,94].map((x,i)=>h("b",{key:"star"+i,style:{left:x+"%","--size":(16+i%3*4)+"px",animationDuration:(5+i*.22)+"s",animationDelay:(-i*1.11-.9)+"s"}},h("span",null))))
  }
  `,'function Bookmark({active})')
 return js
}

// Expose the latest school year and the council's public address only.
export function release91(source){
 const edits=[
 ['logo crest crown color webTitle"','logo crest crown color webTitle contact"'],
 ['let site=et.find(x=>x.id==="site").data, items=[];', 'let site=et.find(x=>x.id==="site").data, items=[],years=[];'],
 ['const [config,list]=await Promise.all([','const [latest,config,list]=await Promise.all([\n        table.from("years").select("year").order("year",{ascending:false}).limit(1),'],
 ['if(config.data?.data)site=config.data.data;', 'if(latest.data?.[0]?.year)years=[latest.data[0].year];if(config.data?.data)site=config.data.data;'],
 ['Response.json(publicHome(site,items,E(Date.now())),','Response.json({...publicHome(site,items,E(Date.now())),years},']
 ]
 for(const [a,b] of edits){
   if(source.split(a).length!==2)throw Error('Unexpected Worker anchor '+a)
   source=source.replace(a,b)
 }
 return source.replaceAll('council-hub-90','council-stars-91')
}
