// All graphics use unposed coordinates. The only shader output changed here is albedo.
export const lookFunctions = `
uniform vec3 outfit;
float band(float x,float width){
 float aa=clamp(.6*fwidth(x),.0006,min(width*.5+.0005,.012));
 return 1.-smoothstep(width-aa,width+aa,abs(x));
}
float boxMark(vec2 p,vec2 r){
 return band(p.x,r.x)*band(p.y,r.y);
}
float checker(vec2 p){
 return mod(floor(p.x)+floor(p.y),2.);
}
vec3 kit(vec3 base, vec3 p,float shirt,float fabric){
 float x=p.x,y=p.y,z=p.z;
 vec3 white=vec3(.98,.96,.90),dark=vec3(.012,.019,.044);
 vec3 c=base;
 if(shirt>.5){
   float i=outfit.x;
   float sleeve=smoothstep(.155,.188,abs(x));
   float cuff=y+.81*abs(x);
   if(i==1.){
     c=mix(vec3(.014,.095,.84),vec3(.006,.029,.29),sleeve);
     c+=vec3(.0,.018,.064)*band(fract(x*35.)-.5,.08);
     c=mix(c,white,max(band(cuff-1.52,.009),band(cuff-1.55,.004))*sleeve);
     vec2 q=vec2(x*sign(z),y-1.25);
     vec2 zero=q+vec2(.047,0.);
     float print0=boxMark(zero,vec2(.037,.060))*(1.-boxMark(zero,vec2(.016,.040)));
     float print7=max(boxMark(q-vec2(.045,.05),vec2(.038,.01)),
                      boxMark(vec2(q.x-.047-.38*q.y,q.y+.004),vec2(.011,.056)));
     c=mix(c,white,max(print0,print7));
   }else if(i==2.){
     c=mix(vec3(.009,.172,.105),white,band(fract(y*7.6)-.5,.212));
     c=mix(c,vec3(.008,.095,.057),smoothstep(1.392,1.4,y));
     c=mix(c,vec3(.97,.49,.036),band(y-1.32,.005));
   }else if(i==3.){
     c=vec3(.014,.018,.031);
     vec2 q=vec2(x,y-1.245);
     float sun=band(length(q),.096);
     float line=band(fract((q.y+.12)*56.)-.5,.36);
     c=mix(c,mix(vec3(1.,.044,.061),vec3(1.,.69,.12),smoothstep(-.084,.089,q.y)),sun*max(line,step(.014,q.y)));
     float hills=abs(q.x+.012)*.76+q.y-.025;
     c=mix(c,vec3(.014,.018,.031),sun*(1.-smoothstep(-.003,.003,hills)));
     c=mix(c,vec3(.75,.81,.98),band(hills,.003)*band(q.x,.112));
   }else if(i==4.){
     float stripe=y-.34*x;
     c=mix(vec3(.92,.047,.009),dark,smoothstep(1.31,1.32,stripe));
     c=mix(c,mix(white,dark,checker(vec2(x,stripe)*28.)),band(stripe-1.27,.036));
   }else if(i==5.){
     c=mix(vec3(.36,.17,.84),vec3(.94,.57,.94),smoothstep(1.03,1.42,y+.064*cos(x*29.)));
     vec2 q=vec2(abs(x),abs(y-1.255));
     c=mix(c,white,1.-smoothstep(.009,.010,q.x*q.y*4.+.09*length(q)));
     c=mix(c,white,band(cuff-1.52,.014)*sleeve);
   }else return base;
   return c*(.81+.40*min(1.,fabric*3.));
 }
 float i=outfit.y;
 float side=abs(x)-(.099+.104*(1.-y));
 if(i==1.){
   c=vec3(.032,.041,.061);
   c=mix(c,white,step(.01,side)*max(band(z-.008,.007),band(z-.035,.007)));
 }else if(i==2.){
   float h=sin(52.*x+12.*z+sin(60.*y))+sin(40.*y+sin(72.*z)*2.)+cos(42.*z+28.*x);
   c=mix(vec3(.19,.222,.104),vec3(.059,.085,.041),smoothstep(-.38,-.25,h));
   c=mix(c,vec3(.34,.32,.18),smoothstep(.78,.89,h));
 }else if(i==3.){
   c=vec3(.19,.348,.58)*(.91+.12*sin(y*880.));
   c=mix(c,vec3(.48,.62,.76),.62*band(y-.54,.124)*smoothstep(.008,.073,z));
 }else return base;
 return c*(.60+2.8*fabric);
}
vec3 paintFace(vec3 skin,vec3 p){
 float id=outfit.z;
 if(id<.5)return skin;
 vec2 q=vec2(abs(p.x),p.y-1.61);
 float x=q.x,y=q.y;
 float mask=smoothstep(.047,.088,p.z)*smoothstep(-.092,-.073,y)*(1.-smoothstep(.056,.078,y));
 vec3 ivory=vec3(.96,.907,.79), ink=vec3(.012,.012,.023);
 vec3 c=ivory;
 float eye=length((q-vec2(.033,.009))*vec2(.72,1.));
 float snout=length((q-vec2(.014,-.053))*vec2(.86,1.));
 if(id==1.){
   c=mix(vec3(.98,.255,.017),ivory,1.-smoothstep(.021,.026,min(eye,snout)));
   float lines=max(band(y+.035-x*.36,.002+x*.035),band(y+.059-x*.52,.001+x*.05))*smoothstep(.017,.052,x);
   lines=max(lines,band(x-.012-.28*y,.001+max(y,0.)*.082)*smoothstep(.019,.044,y));
   c=mix(c,ink,max(lines,max(1.-smoothstep(.009,.011,eye),boxMark(vec2(x,y+.028),vec2(.010,.004)))));
 }else if(id==2.){
   float slash=band(y-.72*x+.055,.0035)*smoothstep(.013,.037,x);
   float brow=band(y+.40*x-.059,.004)*band(x-.029,.022);
   float ring=1.-smoothstep(.014,.016,length(vec2((x-.033)*.64,y-.010-.42*(x-.033))));
   c=mix(ivory,vec3(.79,.012,.032),max(max(slash,brow),max(ring,band(x,.004)*band(y-.035,.014))));
   c=mix(c,ink,max(1.-smoothstep(.009,.011,eye),1.-smoothstep(.008,.009,length(vec2(.75*x,y+.027)))));
 }else{
   c=mix(ink,vec3(.044,.084,.181),step(.029,x));
   float line=max(band(y+.033-.56*x,.002),band(y+.048+.42*x,.0015));
   line=max(line,band(eye-.016,.0023));
   c=mix(c,vec3(.024,.85,1.),line);
   c=mix(c,vec3(.37,.088,.91),band(x-.016,.003)*band(y-.039,.016));
 }
 return mix(skin,c,mask*.97);
}
`;
