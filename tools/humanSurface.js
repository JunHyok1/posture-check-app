import { lookFunctions } from './looks';
// Surface detail lives in bind space so it follows the rig through every pose.
const pores = `
uniform sampler2D ageMap;
float skinHash(vec2 p){
  vec3 p3=fract(vec3(p.xyx)*.1031);
  p3+=dot(p3,p3.yzx+33.33);
  return fract((p3.x+p3.y)*p3.z);
}
float grain(vec2 p){
  vec2 i=floor(p), f=fract(p);
  f=f*f*(3.-2.*f);
  return mix(mix(skinHash(i),skinHash(i+vec2(1,0)),f.x),
             mix(skinHash(i+vec2(0,1)),skinHash(i+1.),f.x),f.y);
}
`;
const ageSkin = `
  float age=max(0.,spread);
  vec3 oldTone=texture2D(ageMap,vMapUv).rgb*vec3(1.14,1.22,1.32);
  vec3 skinTone=mix(diffuseColor.rgb,oldTone,age*.75);
  vec2 uvDetail=vec2(anatomy.x+anatomy.z*.72,anatomy.y+anatomy.z*.24);
  float detail=grain(uvDetail*1350.)-.5;
  float spots=smoothstep(.815,.965,grain(uvDetail*242.))*smoothstep(.42,.74,grain(uvDetail*54.));
  float ax=abs(anatomy.x),sy=anatomy.y;
  float frontMask=smoothstep(.07,.13,anatomy.z);
  float forehead=exp(-pow(abs(sy-1.654)/.018,2.)-pow(ax/.052,4.))*frontMask;
  float eyeFold=exp(-pow(abs(sy-1.615)/.013,2.)-pow(abs(ax-.052)/.016,2.))*frontMask;
  float throat=exp(-pow(abs(sy-1.49)/.032,2.))*(1.-smoothstep(.05,.09,ax));
  float flow=sy+.14*ax*ax*10.+.003*grain(uvDetail*77.);
  float crease=pow(.5+.5*cos(850.*flow),8.)*(forehead+throat*.55)
    +eyeFold*pow(.5+.5*sin(30.*atan(sy-1.618,ax-.038)),8.);
  float relief=detail*(.046+.043*age)-crease*.23*age;
  diffuseColor.rgb=skinTone*(1.+relief)*(1.-spots*age*vec3(.23,.36,.42));
`;
// Screen space gradient of the skin texture, including wrinkles from the older atlas.
const bump = `
  float h=(dot(skinTone,vec3(.24,.65,.11))*.32+relief)*.00066;
  vec3 dx=dFdx(-vViewPosition),dy=dFdy(-vViewPosition);
  vec3 r1=cross(dy,normal),r2=cross(normal,dx);
  float det=dot(dx,r1);
  normal=normalize(normal-sign(det)*(dFdx(h)*r1+dFdy(h)*r2)/max(abs(det),1.e-10));
`;
// A lightweight wrapped diffuse and backlit transmission approximation for mobile WebGL.
const scatter = `
  #if NUM_DIR_LIGHTS > 0
    vec3 keyDir=directionalLights[0].direction;
    float wrap=pow(clamp((dot(normal,keyDir)+.58)/1.58,0.,1.),2.);
    float thin=pow(clamp(dot(geometryViewDir,-keyDir),0.,1.),3.)*(1.-abs(dot(normal,geometryViewDir)));
    reflectedLight.directDiffuse+=diffuseColor.rgb*directionalLights[0].color*vec3(1.,.36,.21)*(.054*wrap+.09*thin);
  #endif
`;
export function humanSurface(shader, name, ageMap, outfit) {
  shader.uniforms.outfit = outfit;
  let fs = shader.fragmentShader;
  const map = '#include <map_fragment>';
  if (name === 'Skin') {
    shader.uniforms.ageMap = { value: ageMap };
    fs =
      pores +
      fs
        .replace(map, map + ageSkin + '\ndiffuseColor.rgb=paintFace(diffuseColor.rgb,anatomy);')
        .replace('#include <normal_fragment_maps>', '#include <normal_fragment_maps>\n' + bump)
        .replace('#include <lights_fragment_end>', '#include <lights_fragment_end>\n' + scatter)
        .replace(
          '#include <roughnessmap_fragment>',
          '#include <roughnessmap_fragment>\nroughnessFactor+=age*.13;',
        );
  } else if (name === 'Eyes') {
    fs = fs.replace(
      '#include <lights_fragment_end>',
      `#include <lights_fragment_end>
      vec3 highlight=normalize(geometryViewDir+vec3(-.22,.38,0.));
      reflectedLight.directSpecular+=vec3(.48)*pow(max(0.,dot(normal,highlight)),150.);
    `,
    );
  } else if (name === 'Hair' || name === 'Brow') {
    fs = fs.replace(
      map,
      map +
        `
      if(diffuseColor.a<1.)diffuseColor.rgb+=vec3(.016,.011,.009);
      float strand=dot(diffuseColor.rgb,vec3(.25,.65,.1));
      float temple=1.-smoothstep(1.58,1.72,anatomy.y);
      diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.11+.84*strand+.41*sqrt(strand)),max(0.,spread)*(.51+.45*temple)*${name === 'Hair' ? '1.' : '.38'});
    `,
    );
  } else if (name === 'Fabric') {
    fs = fs.replace(
      map,
      map +
        `
      float fabric=dot(diffuseColor.rgb,vec3(.25,.65,.1));
      float shirt=1.-step(.40,vMapUv.y);
      vec3 tee=vec3(.45,.57,.72)*(.79+.43*min(1.,fabric*3.));
      diffuseColor.rgb=mix(vec3(.024,.044,.085)*(.46+3.*fabric),tee,shirt);
      diffuseColor.rgb=kit(diffuseColor.rgb,anatomy,shirt,fabric);
    `,
    );
  }
  shader.fragmentShader = lookFunctions + fs;
}
