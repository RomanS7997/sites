/* Живые волосы на WebGL2: одна и та же копна перетекает из завитков 4C в кудри, гладкий кератин и длинное наращивание. */
(function () {
  "use strict";
  var P = {
    coil:    {amp: 10, turns: 23, len: .62, vary: .34, clump: .55, spread: .040, coh: 0, puff: .34, wave: 9, sweep: -.02, shine: .50, frizz: 2.2, root: [.040, .027, .027], tip: [.135, .080, .062], streak: [.36, .21, .13], sm: .12},
    curl:    {amp: 23, turns: 7.6, len: .84, vary: .26, clump: .50, spread: .040, coh: .25, puff: .16, wave: 16, sweep: -.05, shine: .85, frizz: .7, root: [.062, .038, .032], tip: [.330, .180, .105], streak: [.70, .45, .25], sm: .24},
    keratin: {amp: .1, turns: 4, len: .92, vary: .035, clump: .0, spread: .062, coh: 1, puff: .02, wave: 4, sweep: -.10, shine: 1.5, frizz: 0, root: [.030, .024, .030], tip: [.062, .044, .054], streak: [.15, .095, .11], sm: .10},
    ext:     {amp: 12, turns: 1.7, len: 1.16, vary: .22, clump: .25, spread: .058, coh: .82, puff: .05, wave: 34, sweep: -.13, shine: 1.05, frizz: 0, root: [.075, .044, .036], tip: [.620, .400, .225], streak: [.86, .65, .42], sm: .36}
  };
  var VS = `#version 300 es
precision highp float;
in vec4 a0; in vec4 a1;
uniform vec2 uRes; uniform float uT, uDpr, uSeg, uAmp, uTurns, uLen, uPuff, uWave, uFrizz, uGrow, uVary, uClump, uSpread, uCoh, uSweep;
uniform vec4 uBox; uniform vec3 uPtr;
out float vT; out vec3 vTan; out vec4 vR; out float vS; out float vZ;
vec3 pos(float t){
  float u=a0.x, lr=a0.y, lp=a0.z, off=a0.w;
  float W=uBox.y-uBox.x;
  float L=uBox.w*uLen*(1.-uVary*lr-uVary*.22*a1.y)*uGrow;
  float c=(u-.5);
  float x=uBox.x+W*u + c*uPuff*W*sin(min(t*1.5,1.)*1.57) + uSweep*W*t*t*(1.1-u*.5);
  float bulk=mix(1.,1.-uClump,smoothstep(.15,1.,t));
  x+=off*bulk*W*uSpread;
  float y=uBox.z+t*L;
  float z=a1.x*70.+150.*(1.-exp(-5.2*t))*(1.-.62*t);
  float lpA=mix(lp*6.2832,u*7.+lp*1.3,uCoh);
  float tw=t+.018*sin(t*8.+lp*31.)+.012*sin(t*19.+lr*17.);
  float th=lpA+a1.y*.8*(1.-uCoh*.5)+uTurns*6.2832*tw*(.72+.50*lr*(1.-uCoh*.8));
  float A=uAmp*smoothstep(.0,.16,t)*(.55+.8*lr)*(.82+.36*a1.z)*(.8+.35*sin(t*6.+lp*20.));
  x+=A*cos(th); z+=A*sin(th); y+=A*.55*sin(th);
  x+=uWave*sin(t*5.2+lpA)*t;
  x+=uFrizz*sin(t*(90.+80.*a1.y)+a1.z*40.)*smoothstep(.05,.4,t);
  float w=t*t;
  x+=(sin(uT*.55+u*4.2+t*2.1)*15.+sin(uT*.23+lp*6.+t*3.4)*11.)*w;
  y+=sin(uT*.4+u*7.)*4.*w;
  vec2 d=vec2(x,y)-uPtr.xy;
  float g=exp(-dot(d,d)/(2.*110.*110.))*uPtr.z*smoothstep(.02,.2,t);
  x+=d.x/(abs(d.x)+34.)*g*74.; z+=g*40.;
  return vec3(x,y,z);
}
void main(){
  float k=float(gl_VertexID/2), s=float(gl_VertexID%2)*2.-1.;
  float t=k/uSeg, e=.35/uSeg;
  vec3 p=pos(t), q=pos(t+e)-pos(t-e);
  vec3 T=normalize(q+vec3(0.,1e-4,0.));
  vec2 n=normalize(vec2(-T.y,T.x)+vec2(1e-5,0.));
  float back=step(a1.x,.34);
  float wd=mix(mix(.95,1.9,a1.y),4.6,back)*(1.-.55*smoothstep(.55,1.,t));
  p.xy+=n*s*wd*.5;
  vT=t; vTan=T; vR=a1; vS=s; vZ=p.z;
  gl_Position=vec4(p.x/uRes.x*2.-1., 1.-p.y/uRes.y*2., clamp(-p.z/420.,-.99,.99), 1.);
}`;
  var FS = `#version 300 es
precision highp float;
in float vT; in vec3 vTan; in vec4 vR; in float vS; in float vZ;
uniform vec3 uRoot,uTip,uStreak; uniform float uSm,uShine,uT; out vec4 o;
void main(){
  if(vT>1.-.10*fract(vR.y*7.3+vR.z*3.1)) discard;
  vec3 T=normalize(vTan);
  float back=step(vR.x,.34);
  vec3 c=mix(uRoot,uTip,smoothstep(.12,.92,vT+(vR.y-.5)*.22));
  c=mix(c,mix(uRoot,uStreak,smoothstep(.02,.6,vT)),step(1.-uSm,vR.w)*.85);
  vec3 L=normalize(vec3(.42+.30*sin(uT*.31),-.55,.80));
  vec3 H=normalize(L+vec3(0.,0.,1.));
  float tl=dot(T,L), th=dot(T,H)+(vR.y-.5)*.16;
  float dif=sqrt(max(0.,1.-tl*tl));
  float s1=pow(max(0.,1.-th*th),60.), s2=pow(max(0.,1.-(th+.12)*(th+.12)),18.);
  float lay=mix(.30,1.,smoothstep(.0,1.,vR.x))*mix(.72,1.,smoothstep(-10.,175.,vZ));
  vec3 col=c*(.42+.80*dif)*lay;
  col+=uShine*lay*(1.-back*.85)*(s1*vec3(.62,.57,.56)*(.45+.55*vR.z)+s2*c*1.15);
  col*=1.-.22*vS*vS;
  o=vec4(pow(col,vec3(.86)),1.);
}`;
  function sh(gl, t, s) { var x = gl.createShader(t); gl.shaderSource(x, s); gl.compileShader(x); if (!gl.getShaderParameter(x, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(x)); return x; }
  window.Hair = function (cv, opt) {
    opt = opt || {};
    var gl = cv.getContext("webgl2", {antialias: true, alpha: true, premultipliedAlpha: true, powerPreference: "high-performance"});
    if (!gl) return null;
    var small = innerWidth < 760, N = small ? 620 : 1500, SEG = small ? 190 : 230, locks = small ? 30 : 54;
    var pr = gl.createProgram();
    gl.attachShader(pr, sh(gl, gl.VERTEX_SHADER, VS)); gl.attachShader(pr, sh(gl, gl.FRAGMENT_SHADER, FS));
    gl.bindAttribLocation(pr, 0, "a0"); gl.bindAttribLocation(pr, 1, "a1"); gl.linkProgram(pr); gl.useProgram(pr);
    var seed = 7, rnd = function () { seed = (seed * 16807) % 2147483647; return seed / 2147483647; };
    var lk = []; for (var i = 0; i < locks; i++) lk.push([(i + .5 + (rnd() - .5) * .7) / locks, rnd(), rnd()]);
    var d = new Float32Array(N * 8);
    for (i = 0; i < N; i++) { var l = lk[i % locks], g = (rnd() + rnd() + rnd() - 1.5) / 1.5; d.set([l[0], l[1], l[2], g, rnd(), rnd(), rnd(), rnd()], i * 8); }
    var b = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, b); gl.bufferData(gl.ARRAY_BUFFER, d, gl.STATIC_DRAW);
    [0, 1].forEach(function (k) { gl.enableVertexAttribArray(k); gl.vertexAttribPointer(k, 4, gl.FLOAT, false, 32, k * 16); gl.vertexAttribDivisor(k, 1); });
    gl.enable(gl.DEPTH_TEST);
    var U = {}; "uRes uT uDpr uSeg uAmp uTurns uLen uPuff uWave uFrizz uGrow uVary uClump uSpread uCoh uSweep uBox uPtr uRoot uTip uStreak uSm uShine".split(" ").forEach(function (n) { U[n] = gl.getUniformLocation(pr, n); });
    var cur = JSON.parse(JSON.stringify(P[opt.preset || "coil"])), to = cur, box = [0, 1, 0, 1], W = 1, H = 1, ptr = [-999, -999, 0], pt = [-999, -999, 0], grow = opt.still ? 1 : 0, run = false, raf = 0, t0 = performance.now(), last = t0;
    function size() {
      W = cv.clientWidth; H = cv.clientHeight; var r = Math.min(devicePixelRatio || 1, small ? 2 : 1.6);
      cv.width = Math.round(W * r); cv.height = Math.round(H * r); gl.viewport(0, 0, cv.width, cv.height);
      box = opt.box ? opt.box(W, H) : [0, W, -30, H];
    }
    function draw(now) {
      var dt = Math.min(.05, (now - last) / 1000); last = now;
      var k = 1 - Math.pow(.10, dt);
      for (var n in to) { if (Array.isArray(to[n])) for (var j = 0; j < 3; j++) cur[n][j] += (to[n][j] - cur[n][j]) * k; else cur[n] += (to[n] - cur[n]) * k; }
      grow += (1 - grow) * (1 - Math.pow(.06, dt));
      for (j = 0; j < 3; j++) ptr[j] += (pt[j] - ptr[j]) * (1 - Math.pow(.004, dt));
      gl.clearColor(0, 0, 0, 0); gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);
      var s = Math.min(1, .55 + W / 2600);
      gl.uniform2f(U.uRes, W, H); gl.uniform1f(U.uT, (now - t0) / 1000); gl.uniform1f(U.uSeg, SEG);
      gl.uniform1f(U.uAmp, cur.amp * s); gl.uniform1f(U.uTurns, cur.turns * Math.max(.6, Math.min(1, box[3] / 760))); gl.uniform1f(U.uLen, cur.len); gl.uniform1f(U.uPuff, cur.puff); gl.uniform1f(U.uWave, cur.wave * s); gl.uniform1f(U.uFrizz, cur.frizz); gl.uniform1f(U.uGrow, grow);
      gl.uniform1f(U.uVary, cur.vary); gl.uniform1f(U.uClump, cur.clump); gl.uniform1f(U.uSpread, cur.spread); gl.uniform1f(U.uCoh, cur.coh); gl.uniform1f(U.uSweep, cur.sweep);
      gl.uniform4f(U.uBox, box[0], box[1], box[2], box[3]); gl.uniform3f(U.uPtr, ptr[0], ptr[1], ptr[2]);
      gl.uniform3fv(U.uRoot, cur.root); gl.uniform3fv(U.uTip, cur.tip); gl.uniform3fv(U.uStreak, cur.streak); gl.uniform1f(U.uSm, cur.sm); gl.uniform1f(U.uShine, cur.shine);
      gl.drawArraysInstanced(gl.TRIANGLE_STRIP, 0, (SEG + 1) * 2, N);
    }
    function loop(now) { if (!run) return; draw(now); raf = requestAnimationFrame(loop); }
    size(); addEventListener("resize", size);
    var api = {
      set: function (n) { to = P[n]; if (opt.still) { cur = JSON.parse(JSON.stringify(to)); draw(performance.now()); } },
      play: function () { if (run || opt.still) return; run = true; last = performance.now(); raf = requestAnimationFrame(loop); },
      stop: function () { run = false; cancelAnimationFrame(raf); },
      point: function (x, y, on) { if (on && ptr[2] < .02) { ptr[0] = x; ptr[1] = y; } pt = [on ? x : pt[0], on ? y : pt[1], on ? 1 : 0]; },
      snap: function (n) { cur = JSON.parse(JSON.stringify(P[n])); to = P[n]; grow = 1; draw(performance.now()); }
    };
    if (opt.still) { size(); draw(performance.now()); }
    return api;
  };
})();
