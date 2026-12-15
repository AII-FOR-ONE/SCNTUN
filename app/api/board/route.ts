import {db} from "../../server";
import {boards} from "../../model";

export async function GET(req:Request){
 try{
  const query=new URL(req.url).searchParams;
  const id=query.get("thread"),tag=query.get("tag"),page=Number(query.get("page")||0);
  if(!Number.isInteger(page)||page<0||page>10000)return Response.json({error:true},{status:400});
  const client=db();
  if(id){
   const {data:parent}=await client.from("posts").select("id").eq("id",id).is("parent_id",null).eq("status","approved").maybeSingle();
   if(!parent)return Response.json({rows:[],closed:true});
   const {data}=await client.from("posts").select("id,body,created,owner_reply").eq("parent_id",id).eq("status","approved").order("created",{ascending:false}).limit(30).throwOnError();
   return Response.json({rows:data.reverse()});
  }
  const tags=tag==="ทีม"?boards.slice(2,10):tag==="คุย"?boards.slice(10,-1):boards.includes(tag||"")?[tag!]:boards;
  const size=10;
  const {data}=await client.from("posts").select("id,tag,body,created,photo,choices,counts").eq("status","approved").is("parent_id",null).in("tag",tags).order("created",{ascending:false}).order("id").range(size*page,size*(page+1)).throwOnError();
  return Response.json({rows:data.slice(0,size),more:data.length>size});
 }catch{return Response.json({error:true},{status:503})}
}