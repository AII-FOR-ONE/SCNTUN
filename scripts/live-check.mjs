import { strict as assert } from "node:assert";
import { webkit } from "playwright";
const baseURL = process.env.TEST_URL;
async function get(path){
  const res = await fetch(new URL(path,baseURL));
  assert.equal(res.status,200,path);
  return res;
}
const html=await (await get("/")).text();
const js=await (await get("/app.js")).text();
assert.ok(!js.includes("public-test-key") && js.includes("supabase.co"));
console.log("Active portal",html.match(/app.js\?v=(v\d+)/)?.[1]);
await get("/app.css");
const feed=await (await get("/api/discover")).json();
console.log("Feeds",Object.keys(feed.times),feed.rows.filter(r=>r.kind==="camp").length);
const rows=(await (await get("/api/board")).json()).rows;
assert.ok(Array.isArray(rows)&&rows.every(r=>!("author" in r||"email" in r)));
for(const op of ["accounts","moderation","backupPage","vote","post","replyBoard"]){
 const response=await fetch(new URL("/api/manage",baseURL),{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify({op,k:"profiles",d:{}})});
 assert.equal(response.status,403,op);
}
for (const path of ["/api/board?q="+encodeURIComponent("นาฬิกา")]){
 const result=await (await get(path)).json();
 assert.ok(Array.isArray(result.rows)&&result.rows.every(r=>!("author" in r||"email" in r)));
}
for(const path of ["/api/student","/api/staff"])assert.equal((await fetch(new URL(path,baseURL))).status,403);
assert.equal((await fetch(new URL("/api/board?lake=1",baseURL))).status,410);
const oldURL = await fetch(new URL("/festival",baseURL),{redirect:"manual"});
assert.equal(new URL(oldURL.headers.get("location"),baseURL).hash,"#hub");
console.log("Anonymous role checks OK");
if(process.argv.includes("--webkit")){
 const browser=await webkit.launch();
 try{
  const page=await browser.newPage({baseURL,hasTouch:true,isMobile:true,viewport:{width:1280,height:820}});
  const errors=[];
  const headerAtWidth=new Map();
  page.on("pageerror",e=>errors.push(e.message));
  for(const route of ["/","/#hub","/policies/community","/policies/school-map","/policies/portfolio-camp#camps"]){
    await page.goto(route,{waitUntil:"networkidle"});
    await page.locator("h1").first().waitFor();
    assert.equal(await page.locator('a[href^="/festival"]').count(),0);
    if(route==="/"){
      await page.locator(".find-trigger").click();
      const search=page.getByRole("searchbox",{name:"คำค้น"});
      await search.fill("เกรด");
      await page.locator("dialog[open]").getByRole("link",{name:"คำนวณเกรด"}).waitFor();
      await page.getByRole("button",{name:"ปิดการค้นหา"}).click();
      await page.locator(".mode").click();
      await page.waitForSelector(".dark");
      assert.equal(await page.locator(".mist").count(),0);
    }
    if(route==="/#hub"){
      await page.waitForFunction(()=>Math.abs(document.querySelector("#hub").getBoundingClientRect().y)<2);
      assert.equal(await page.locator("#hub").evaluate(el=>getComputedStyle(el).scrollMarginTop),"0px");
      await page.locator("#hub .bulletin").waitFor();
      assert.ok(await page.locator(".bulletin-entry").count() <= 4);
      assert.equal(await page.locator("nav.bottom, .hero .atmosphere, a[href='/admin']").count(),0);
      await page.locator("#hub .calendar-layout").waitFor();
      await page.locator("#hub .contact-pair textarea").waitFor();
      await page.reload({waitUntil:"networkidle"});
      await page.waitForFunction(()=>Math.abs(document.querySelector("#hub")?.getBoundingClientRect().y)<2);
    }
    if(route.endsWith("community")){
      await page.getByRole("button",{name:"โพล",exact:true}).click();
      await page.getByRole("button",{name:"พบของ",exact:true}).click();
    }
    if(route.endsWith("#camps")){
      await page.getByLabel("ทุกสาขา").selectOption("คอมพิวเตอร์");
      await page.getByLabel("ทุกสาขา").selectOption("คณิตศาสตร์");
    }
    for(const width of [1440,1280,1110,1024,820,390,320]){
      await page.setViewportSize({width,height:820});
      await page.waitForTimeout(150);
      assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1),route+" "+width);
      const controls=await page.evaluate(()=>{
        const buttons=[".student-login",".hamb"].map(selector=>{
          const el=document.querySelector("header "+selector);
          const box=el.getBoundingClientRect();
          return [Math.round(box.width), Math.round(box.height), el.innerText.trim()];
        });
        return buttons;
      });
      if(route==="/") headerAtWidth.set(width,controls);
      else assert.deepEqual(controls,headerAtWidth.get(width),route+" header "+width);
      if(width<=580) assert.equal(controls[1][2],"");
      if(route==="/"){
        assert.equal(await page.locator(".hero-buttons .pill:visible").count(),4);
        const nav=page.locator("header nav");
        assert.equal(await nav.isVisible(),width>1100);
        assert.equal(await page.locator(".hamb").isVisible(),width<=1100);
        assert.ok(await page.evaluate(()=>[...document.querySelectorAll("header .nav-end>button, header nav>a")].every(el=>{
          const b=el.getBoundingClientRect();return b.left>=-1&&b.right<=innerWidth+1;
        })),"menu fit "+width);
      }
    }
  }
  assert.deepEqual(errors,[]);
  console.log("Touch WebKit OK");
 } finally {await browser.close()}
}