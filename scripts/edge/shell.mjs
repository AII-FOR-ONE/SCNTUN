// Inline styles keep the first paint useful while the Worker fetches live content.
export const shell = `<div id="app"><div class="skeleton" role="status" aria-label="กำลังเปิดเว็บไซต์">
<style>
body{margin:0;background:#f7f9fd}
.skeleton{width:min(92%,1152px);margin:16px auto;font:600 16px system-ui;color:#0e2852}
.skeleton section{display:flex;align-items:center;gap:12px;padding:12px 18px;background:#fff;border:1px solid #e4edf9;box-shadow:0 8px 28px #2243750e;border-radius:20px}
.skeleton section img{height:40px;width:36px;object-fit:contain}
.skeleton section span{height:12px;flex:1;max-width:26%;margin-left:auto;border-radius:30px;background:#eff4fa}
.skeleton article{background:linear-gradient(120deg,#0b2458,#225ace 68%,#34b8da);border-radius:26px;padding:clamp(26px,6vw,75px);margin:32px 0;color:#fff}
.skeleton b{font-size:clamp(32px,6vw,62px);line-height:1.1}
.skeleton aside{display:grid;grid-template-columns:repeat(3,1fr);gap:18px}
.skeleton i{background:linear-gradient(105deg,#e9eff9 25%,#f9fcff 45%,#e9eff9 65%);background-size:250% 100%;animation:sweep 1.5s linear infinite;display:block;width:100%;height:145px;border-radius:20px}
.skeleton article i{width:55%;height:8px;margin-top:22px;opacity:.56}
@keyframes sweep{from{background-position:100%}to{background-position:-60%}}
@media(prefers-reduced-motion:reduce){.skeleton i{animation:none}}
</style>
<section><img alt="" src="/school-crest.png">สภานักเรียน<span></span></section>
<article><b>SCNTUN</b><i></i></article><aside><i></i><i></i><i></i></aside></div></div>`;
