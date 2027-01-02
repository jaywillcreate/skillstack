// What happens to the picture after the scene is drawn: contact shade, bloom, sharpening, colour.
import * as T from 'three';
const VS = 'varying vec2 v;void main(){v=uv;gl_Position=vec4(position.xy,0.,1.);}';
const pass = (fs, u) => new T.ShaderMaterial({ vertexShader: VS, fragmentShader: fs, uniforms: u, depthTest: false, depthWrite: false, toneMapped: false });
const V = x => ({ value: x });
export class Post {
  constructor(R) {
    this.R = R; this.cam = new T.OrthographicCamera(-1, 1, 1, -1, 0, 1); this.quad = new T.Mesh(new T.PlaneGeometry(2, 2)); this.quad.frustumCulled = false; this.sc = new T.Scene(); this.sc.add(this.quad); this.w = 0; this.hi = 1; this.n = 4;
    this.mBright = pass(`varying vec2 v;uniform sampler2D t;uniform vec2 px;void main(){vec3 c=vec3(0.);for(int x=0;x<2;x++)for(int y=0;y<2;y++){vec3 q=min(texture2D(t,v+(vec2(x,y)*2.-1.)*px).rgb,vec3(3.));float l=max(q.r,max(q.g,q.b));c+=q*smoothstep(.72,1.25,l)*.25;}gl_FragColor=vec4(c,1.);}`, { t: V(null), px: V(new T.Vector2()) });
    this.mDown = pass(`varying vec2 v;uniform sampler2D t;uniform vec2 px;void main(){vec3 c=texture2D(t,v).rgb*4.;c+=texture2D(t,v+px).rgb+texture2D(t,v-px).rgb+texture2D(t,v+vec2(px.x,-px.y)).rgb+texture2D(t,v-vec2(px.x,-px.y)).rgb;gl_FragColor=vec4(c/8.,1.);}`, { t: V(null), px: V(new T.Vector2()) });
    this.mUp = pass(`varying vec2 v;uniform sampler2D t;uniform vec2 px;void main(){vec3 c=vec3(0.);c+=texture2D(t,v+vec2(-2.,0.)*px).rgb+texture2D(t,v+vec2(2.,0.)*px).rgb+texture2D(t,v+vec2(0.,2.)*px).rgb+texture2D(t,v+vec2(0.,-2.)*px).rgb;c+=2.*(texture2D(t,v+px).rgb+texture2D(t,v-px).rgb+texture2D(t,v+vec2(px.x,-px.y)).rgb+texture2D(t,v-vec2(px.x,-px.y)).rgb);gl_FragColor=vec4(c/12.,1.);}`, { t: V(null), px: V(new T.Vector2()) }); this.mUp.blending = T.AdditiveBlending; this.mUp.transparent = true;
    const lin = 'uniform vec2 nf;float lz(float d){float z=d*2.-1.;return 2.*nf.x*nf.y/(nf.y+nf.x-z*(nf.y-nf.x));}';
    this.mAO = pass(`varying vec2 v;uniform sampler2D d;uniform vec2 px;uniform float fl;${lin}
      void main(){float z=lz(texture2D(d,v).r);if(z>110.){gl_FragColor=vec4(1.);return;}float R=clamp(fl*.62/z,3.,46.);float a=6.2831*fract(52.9829*fract(dot(floor(gl_FragCoord.xy),vec2(.06711,.00584))));
       vec2 gx=vec2(lz(texture2D(d,v+vec2(px.x,0.)).r)-z,z-lz(texture2D(d,v-vec2(px.x,0.)).r)),gy=vec2(lz(texture2D(d,v+vec2(0.,px.y)).r)-z,z-lz(texture2D(d,v-vec2(0.,px.y)).r));vec2 g=vec2(abs(gx.x)<abs(gx.y)?gx.x:gx.y,abs(gy.x)<abs(gy.y)?gy.x:gy.y);
       float o=0.;for(int i=0;i<9;i++){float f=(float(i)+.5)/9.,q=a+f*14.;vec2 k=vec2(cos(q),sin(q))*R*sqrt(f);float s=lz(texture2D(d,v+k*px).r);float e=z+dot(g,k)-s;o+=smoothstep(.02+z*.0015,.3,e)*smoothstep(1.7,.5,e);}
       gl_FragColor=vec4(1.-o/9.*1.15);}`, { d: V(null), px: V(new T.Vector2()), nf: V(new T.Vector2(.1, 700)), fl: V(500) });
    this.mBlur = pass(`varying vec2 v;uniform sampler2D t;uniform vec2 px;void main(){float c=0.;for(int x=-1;x<=1;x++)for(int y=-1;y<=1;y++)c+=texture2D(t,v+vec2(x,y)*1.35*px).r;gl_FragColor=vec4(c/9.);}`, { t: V(null), px: V(new T.Vector2()) });
    this.mOut = pass(`varying vec2 v;uniform sampler2D t,b,ao;uniform vec2 px;uniform float sh,uAO,bl,spd,ca,vg,sat,fz,uT;uniform vec3 tnS,tnH;
      vec3 pq(vec3 c){return sqrt(max(c,0.));}
      void main(){vec2 c2=v-vec2(.5,.47);float r2=dot(c2,c2);vec3 c;
       #ifdef LITE
       c=texture2D(t,v).rgb;
       #else
       if(ca>.001){vec2 o=c2*ca*.02;c=vec3(texture2D(t,v+o).r,texture2D(t,v).g,texture2D(t,v-o).b);}else c=texture2D(t,v).rgb;
       #endif
       vec3 n=pq(texture2D(t,v+vec2(0.,px.y)).rgb),s=pq(texture2D(t,v-vec2(0.,px.y)).rgb),e=pq(texture2D(t,v+vec2(px.x,0.)).rgb),w=pq(texture2D(t,v-vec2(px.x,0.)).rgb),m=pq(c);
       vec3 lo=min(m,min(min(n,s),min(e,w))),hi=max(m,max(max(n,s),max(e,w)));vec3 a=sqrt(clamp(min(lo,1.5-hi)/max(hi,.02),0.,1.));float k=-sh*a.g;m=clamp((m+(n+s+e+w)*k)/(1.+4.*k),lo*.82,hi*1.12);c=m*m;
       if(uAO>.01){float q=texture2D(ao,v).r;c*=mix(vec3(1.),mix(vec3(.16,.10,.13),vec3(1.),q),uAO);}
       if(spd>.01){float f=smoothstep(.05,.42,r2)*spd;vec3 q=vec3(0.);for(int i=1;i<=7;i++)q+=texture2D(t,v-c2*float(i)*.017*f).rgb;c=mix(c,q/7.,min(1.,f*1.6));}
       c+=texture2D(b,v).rgb*bl;
       float l=dot(c,vec3(.3,.59,.11));c=mix(vec3(l),c,sat);c*=mix(tnS,tnH,smoothstep(.02,.65,l));if(fz>.01){c=mix(c,c*vec3(1.25,.86,.62)+vec3(.05,.01,0.),fz*(.35+smoothstep(.06,.4,r2)*.8));}
       c*=1.-vg*smoothstep(.12,.62,r2);vec3 k0=c;c=mix(c,1.-exp(-(c-.78)/.34)*.22-.0,step(.78,c));c=pq(c);c=mix(c,c*c*(3.-2.*c),.2);c*=c;
       c=mix(c*12.92,1.055*pow(max(c,vec3(1e-5)),vec3(1./2.4))-.055,step(.0031308,c));c+=(fract(52.9829*fract(dot(gl_FragCoord.xy,vec2(.06711,.00584))))-.5)/255.;gl_FragColor=vec4(c,1.);}`,
      { t: V(null), b: V(null), ao: V(null), px: V(new T.Vector2()), sh: V(.13), uAO: V(.8), bl: V(.6), spd: V(0), ca: V(0), vg: V(.5), sat: V(1.05), fz: V(0), uT: V(0), tnS: V(new T.Vector3(.95, .97, 1.06)), tnH: V(new T.Vector3(1.04, 1.01, .96)) });
  }
  size(w, h, hi) {
    if (w == this.w && h == this.h && hi == this.hi && this.A) return; this.drop(); this.w = w; this.h = h; this.hi = hi; const o = { type: T.HalfFloatType, depthBuffer: false, generateMipmaps: false };
    this.A = new T.WebGLRenderTarget(w, h, { type: T.HalfFloatType, samples: 4, depthTexture: hi ? new T.DepthTexture(w, h, T.UnsignedIntType) : null }); this.L = []; let a = w >> 1, b = h >> 1; for (let i = 0; i < (hi ? 5 : 4); i++) { a = Math.max(2, a >> 1); b = Math.max(2, b >> 1); this.L.push(new T.WebGLRenderTarget(a, b, o)); }
    if (hi) { const u = { type: T.UnsignedByteType, depthBuffer: false }; this.O1 = new T.WebGLRenderTarget(w >> 1, h >> 1, u); this.O2 = new T.WebGLRenderTarget(w >> 1, h >> 1, u); } this.mOut.defines = hi ? {} : { LITE: 1 }; this.mOut.needsUpdate = true;
  }
  drop() { this.A?.depthTexture?.dispose(); this.A?.dispose(); this.L?.forEach(x => x.dispose()); this.O1?.dispose(); this.O2?.dispose(); this.O1 = this.O2 = this.A = null; }
  go(m, to) { this.quad.material = m; this.R.setRenderTarget(to); this.R.render(this.sc, this.cam); }
  render(scene, cam, o = {}) {
    const R = this.R, L = this.L, u = this.mOut.uniforms; R.setRenderTarget(this.A); R.render(scene, cam); const ac = R.autoClear, su = R.shadowMap.autoUpdate; R.shadowMap.autoUpdate = false;
    if (this.hi) { const q = this.mAO.uniforms; q.d.value = this.A.depthTexture; q.px.value.set(1 / this.w, 1 / this.h).multiplyScalar(2); q.nf.value.set(cam.near, cam.far); q.fl.value = this.h / 4 / Math.tan(cam.fov * .00873); this.go(this.mAO, this.O1); this.mBlur.uniforms.t.value = this.O1.texture; this.mBlur.uniforms.px.value.set(2 / this.w, 2 / this.h); this.go(this.mBlur, this.O2); u.ao.value = this.O2.texture; }
    this.mBright.uniforms.t.value = this.A.texture; this.mBright.uniforms.px.value.set(1 / this.w, 1 / this.h); this.go(this.mBright, L[0]);
    for (let i = 1; i < L.length; i++) { this.mDown.uniforms.t.value = L[i - 1].texture; this.mDown.uniforms.px.value.set(1 / L[i - 1].width, 1 / L[i - 1].height); this.go(this.mDown, L[i]); }
    R.autoClear = false; for (let i = L.length - 1; i > 0; i--) { this.mUp.uniforms.t.value = L[i].texture; this.mUp.uniforms.px.value.set(.5 / L[i].width, .5 / L[i].height); this.go(this.mUp, L[i - 1]); } R.autoClear = ac;
    u.t.value = this.A.texture; u.b.value = L[0].texture; u.px.value.set(1 / this.w, 1 / this.h); u.uAO.value = this.hi ? o.ao ?? .8 : 0; u.spd.value = o.spd || 0; u.ca.value = o.ca || 0; u.fz.value = o.fz || 0; u.bl.value = o.bl ?? .5; this.go(this.mOut, null); R.shadowMap.autoUpdate = su;
  }
}
// colour mood of a stage, taken from its own sky
export function grade(p, st) { const c = new T.Color(st?.sky?.b || '#8a8a8a'), l = Math.max(.05, (c.r + c.g + c.b) / 3), s = new T.Color(st?.sun || '#fff'), k = Math.max(.1, (s.r + s.g + s.b) / 3); p.mOut.uniforms.tnS.value.set(1 + (c.r / l - 1) * .1, 1 + (c.g / l - 1) * .1, 1 + (c.b / l - 1) * .1); p.mOut.uniforms.tnH.value.set(1 + (s.r / k - 1) * .1, 1 + (s.g / k - 1) * .1, 1 + (s.b / k - 1) * .1); }
