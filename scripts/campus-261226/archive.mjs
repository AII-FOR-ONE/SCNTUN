// Soft withdrawal, frozen at the time of the report. A later admin save
// republishes the existing UUID. Quiz visibility follows the parent sheet.
export function sheetVisibility(rows,staff){
 const cutoff=Date.parse("2026-12-29T13:10:02.356Z")
 const visible=new Set(rows.filter(row=>row.kind==="sheet"&&Date.parse(row.updated)>cutoff).map(row=>row.id))
 return rows.flatMap(row=>{
   const hidden=row.kind==="sheet"?!visible.has(row.id):row.kind==="quiz"&&!visible.has(row.data?.sheetId)
   return hidden?staff?[{...row,sheetArchived:true}]:[]:[row]
 })
}
export function release110(src){
 const anchor="p.data=p.data.map(({updated,...row})=>{"
 if(src.split(anchor).length!==2||src.split("council-guide-109").length!==5)throw Error("Expected Worker 109")
 return src.replaceAll("council-guide-109","council-guide-110")
   .replace(anchor,()=> "p.data=("+sheetVisibility+")(p.data,k(u,'sheet'));\n "+anchor)
}
