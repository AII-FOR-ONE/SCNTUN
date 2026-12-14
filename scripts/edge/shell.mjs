// The page stays mounted during navigation and pull-to-refresh.
export const shell = `<style>
html {overscroll-behavior-y:none}
body {margin:0;background:#f8fafc}
body:has(.page.dark) {background:#0b1221}
#refresh {height:var(--pull,0px);display:grid;place-items:center;overflow:hidden;pointer-events:none}
body:not(.pulling) #refresh {transition:height .18s ease-out}
#app header {translate:0 var(--pull,0px)}
body:not(.pulling) #app header {transition:translate .18s ease-out}
#refresh::after {content:"";width:22px;height:22px;border-radius:50%;background:conic-gradient(transparent,#8994a5);mask:radial-gradient(transparent 46%,black 50%);-webkit-mask:radial-gradient(transparent 46%,black 50%);animation:turn .8s linear infinite}
#refresh:not([aria-busy=true])::after {animation-play-state:paused;transform:rotate(var(--angle,0deg));animation:none}
@keyframes turn {to {transform:rotate(360deg)}}
#notice {position:fixed;inset:12px 0 auto;z-index:99;text-align:center;margin:auto;width:fit-content;max-width:95%;padding:12px 18px;border-radius:18px;background:#152749;color:white}
@media(prefers-reduced-motion:reduce){#refresh,#app header {transition:none!important}#refresh::after{animation:none}}
</style>
<div id="refresh" role="status" aria-busy="true" aria-label="กำลังอัปเดตข้อมูล"></div>
<div id="app"></div>
<button id="notice" hidden>โหลดข้อมูลไม่สำเร็จ แตะเพื่อลองอีกครั้ง</button>`;
