// Theme state is shared by the public cover and authenticated portal.
export function createControls(React, flush, Sun, Moon) {
  const h = React.createElement;
  function storedMode() {
    try { return localStorage.mode === "dark" } catch { return false }
  }
  function Mode({dark,setDark,theme}) {
    const title=dark?"ใช้โหมดสว่าง":"ใช้โหมดมืด";
    function change(event) {
      const root=document.documentElement;
      const apply=()=>{
        try { localStorage.mode=dark?"light":"dark" } catch {}
        flush(()=>setDark(!dark));
      };
      if (!document.startViewTransition || theme==="mourning" ||
          matchMedia("(prefers-reduced-motion: reduce)").matches) return apply();
      if (root.classList.contains("changing-sky")) return;
      const rect=event.currentTarget.getBoundingClientRect();
      root.style.setProperty("--switch-x",rect.left+rect.width/2+"px");
      root.style.setProperty("--switch-y",rect.top+rect.height/2+"px");
      root.classList.add("changing-sky");
      const clear=()=>{
        root.classList.remove("changing-sky");
        root.style.removeProperty("--switch-x");
        root.style.removeProperty("--switch-y");
      };
      try {
        const view=document.startViewTransition(apply);
        view.ready.catch(()=>{});
        view.finished.then(clear,clear);
      } catch { clear();apply() }
    }
    return h("button",{type:"button",className:"mode",title,"aria-label":title,onClick:change},
      h(dark?Sun:Moon,{size:18,strokeWidth:1.8,"aria-hidden":true}));
  }
  const paths={
    write:"M14 5l5 5M4 20l5-1L21 7a2.8 2.8 0 0 0-4-4L5 15Z",
    lock:"M5 10h14v11H5z M8 10V7a4 4 0 0 1 8 0v3M12 15v2",
    inbox:"M3 13l3-9h12l3 9v7H3zM3 13h5l2 3h4l2-3h5",
    alert:"M10.3 4a2 2 0 0 1 3.4 0L22 18a2 2 0 0 1-1.7 3H3.7A2 2 0 0 1 2 18ZM12 9v4m0 4h.01"
  };
  function Icon({name}){
    return h("svg",{width:20,height:20,viewBox:"0 0 24 24",stroke:"currentColor",strokeWidth:1.8,strokeLinecap:"round",strokeLinejoin:"round",fill:"none","aria-hidden":true},h("path",{d:paths[name]}));
  }
  return {Mode,Icon,storedMode};
}
