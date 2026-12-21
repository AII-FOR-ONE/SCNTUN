// Verify the same components that are embedded in the release, without an OAuth session.
import assert from "node:assert/strict";
import { createHome } from "../../app/campus/home.mjs";
import { createAirPanel } from "../../app/campus/air.mjs";
const noop = () => null;
const React = {
  useEffect: noop,
  useState: value => [value, noop],
  createElement(type, props, ...children) {
    return typeof type === "function" ? type(props ?? {}) : {type,props,children};
  }
};
let loginCount = 0;
const { Cover, Welcome } = createHome({
  React, CouncilMark: noop, SchoolMarks: noop, Google: noop, Arrow: noop, Film: noop,
  signIn: () => {loginCount++;}
});
globalThis.location = { search: "" };
globalThis.sessionStorage = { getItem: noop };
function all(el, tag) {
  if (!el?.children) return [];
  return [...(el.type === tag ? [el] : []), ...el.children.flatMap(child => all(child, tag))];
}
const site = {title:"สภานักเรียน", image:"/school.png", headline:"Your Voice.\nOur School."};
const guest = Welcome({rows:[{id:"site",data:site}]});
assert.equal(all(guest, "a").length,0);
assert.equal(all(guest, "button").length,1);
await all(guest,"button")[0].props.onClick();
assert.equal(loginCount,1);
const member = Cover({site});
assert.deepEqual(all(guest,"h1"),all(member,"h1"));
assert.deepEqual(all(member,"a").map(a=>a.props.href),["/policies","/feedback#mine","#hub","/calendar","/policies/community"]);
const Air = createAirPanel(React);
assert.equal(all(Air({pm:{value:50}}),"strong").length,0);
assert.equal(all(Air({pm:{aqi:{index:0}}}),"strong")[0].children[0],0);
console.log("Guest links, Google handler, member shortcuts and air display passed.");
