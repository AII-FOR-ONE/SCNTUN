// All motion stays inside a clipped, non-interactive scene.
// The trail is tapered and follows the same vector as the comet head.
export function createSky(React){
  const h=React.createElement;
  function Comet({variant}){
    return h("div",{className:"sky-comet "+variant},
      h("div",null,h("i"),h("b"),h("span")));
  }
  return function Sky({mode}){
    return h("div",{className:"sky-scene "+mode,"aria-hidden":true},
      h("div",{className:"sky-clouds"}),
      h("div",{className:"sky-lights"},[0,1,2,3,4,5,6,7].map(n=>h("i",{key:n}))),
      h(Comet,{variant:"near"}),h(Comet,{variant:"far"}),
      h("div",{className:"sky-fade"}));
  };
}
