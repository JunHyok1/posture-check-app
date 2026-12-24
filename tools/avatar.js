import { lookFunctions } from './looks';
// Matte, non-photographic studio character. A permanent opaque boxer layer is part of the material.
export function studioFinish(shader, outfit) {
  shader.uniforms.outfit = outfit;
  shader.fragmentShader =
    lookFunctions +
    shader.fragmentShader.replace(
      '#include <map_fragment>',
      `
 #include <map_fragment>
 vec3 p=anatomy;
 float ax=abs(p.x);
 vec3 skin=vec3(.98,.633,.428);
 vec3 bodyColor=skin;
 bool arm=ax>.222&&p.y>.88;
 if(!arm && p.y<1.058){
  if(outfit.y>.5 && p.y>.089)bodyColor=kit(vec3(.05,.12,.29),p,0.,.16);
  else {
   // Anchor the plain briefs to the unposed pelvis so the hem follows the hips.
   float hem=.802+.033*smoothstep(.06,.17,ax);
   float briefs=smoothstep(hem-.002,hem+.002,p.y)*(1.-smoothstep(1.031,1.035,p.y));
   bodyColor=mix(skin,vec3(.042,.089,.195),briefs);
  }
 }
 if(outfit.x>.5 && p.y>.971 && p.y<1.456 && ax<.279){
  bodyColor=kit(vec3(.38,.52,.78),p,1.,.12);
 }
 if(p.y>1.506){
  bodyColor=paintFace(skin,p);
  if(p.z>.105){
   vec2 q=vec2(ax-.032,p.y-1.613);
   vec3 ink=vec3(.055,.038,.043);
   float eye=1.-smoothstep(.008,.009,length(q*vec2(1.,.72)));
   bodyColor=mix(bodyColor,ink,eye);
   bodyColor=mix(bodyColor,vec3(1.),1.-smoothstep(.0018,.0025,length(q-vec2(.002,.004))));
   bodyColor=mix(bodyColor,ink,band(q.y-.025+q.x*.18,.002)*band(q.x,.012));
   bodyColor=mix(bodyColor,vec3(.43,.14,.10),band(p.y-1.542-ax*ax*7.,.002)*band(ax,.017));
  }
 }
 diffuseColor.rgb=bodyColor;
 `,
    );
}
