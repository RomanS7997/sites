/* Живое фото: волосы на настоящем снимке покачиваются, расходятся под рукой и ловят свет. Без WebGL остаётся обычная картинка. */
window.LiveHair = function (cv, o) {
  "use strict";
  var gl = cv.getContext("webgl2", {alpha: false, antialias: false, powerPreference: "high-performance"}); if (!gl) return null;
  var VS = "#version 300 es\nin vec2 p;out vec2 v;void main(){v=vec2(p.x*.5+.5,.5-p.y*.5);gl_Position=vec4(p,0.,1.);}";
  var FS = "#version 300 es\nprecision highp float;in vec2 v;out vec4 c;uniform sampler2D A,B,MA,MB;uniform vec4 RA,RB;uniform float t,k,asp,hv,sh,dim;uniform vec2 mp,F;" +
    "float h(float x){return fract(sin(x*91.17)*4373.13);}float n(float x){float i=floor(x),f=fract(x);f=f*f*(3.-2.*f);return mix(h(i),h(i+1.),f);}" +
    "vec3 look(sampler2D T,sampler2D M,vec4 R,vec2 q){vec2 u=R.xy+q*R.zw;float m=texture(M,u).r,d=smoothstep(.05,.95,u.y);" +
    "vec2 o=vec2(sin(t*.85+u.y*5.2+u.x*2.6)*.0085+sin(t*1.55+u.y*12.+u.x*8.)*.0034,cos(t*.7+u.x*7.)*.0022)*d;" +
    "vec2 e=(q-mp)*vec2(asp,1.);float g=exp(-dot(e,e)*22.);o+=(F*g+e*g*hv*.13)*R.zw;" +
    "u-=o*m;vec3 x=texture(T,u,-.7).rgb;float b=u.y+.035*sin(u.x*13.)-sh;float hi=max(x.r,max(x.g,x.b)),lo=min(x.r,min(x.g,x.b));float w=smoothstep(.55,.78,hi)*(1.-smoothstep(.16,.32,(hi-lo)/max(hi,.01)));float s=exp(-b*b*70.)*m*(1.-w)*(1.-smoothstep(.78,1.,hi)*.7);return x*(1.+s*.38)+s*.025;}" +
    "void main(){vec3 x=look(A,MA,RA,v);if(k>0.){float e=k*1.55-(n(v.x*34.)*.32+n(v.x*150.)*.2);float a=smoothstep(e,e-.05,v.y);if(a>0.)x=mix(x,look(B,MB,RB,v),a);}c=vec4(x*(1.-dim),1.);}";
  function sd(t, s) { var x = gl.createShader(t); gl.shaderSource(x, s); gl.compileShader(x); if (!gl.getShaderParameter(x, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(x)); return x; }
  var pr = gl.createProgram(); gl.attachShader(pr, sd(gl.VERTEX_SHADER, VS)); gl.attachShader(pr, sd(gl.FRAGMENT_SHADER, FS)); gl.linkProgram(pr); gl.useProgram(pr);
  gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer()); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW); gl.enableVertexAttribArray(0); gl.bindAttribLocation(pr, 0, "p"); gl.linkProgram(pr); gl.useProgram(pr); gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0);
  var U = {}; "A B MA MB RA RB t k asp hv sh dim mp F".split(" ").forEach(function (n) { U[n] = gl.getUniformLocation(pr, n); });
  ["A", "B", "MA", "MB"].forEach(function (n, i) { gl.uniform1i(U[n], i); });
  var W = 1, H = 1, S = o.shots, cur = -1, nxt = -1, k = 0, on = false, raf = 0, last = 0, T = 0, mp = [.5, .4], to = [.5, .4], F = [0, 0], V = [0, 0], hv = 0, hvT = 0, dim = 0, want = 0, shown = false;
  function tex(im) { var x = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D, x); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGB, gl.RGB, gl.UNSIGNED_BYTE, im); gl.generateMipmap(gl.TEXTURE_2D); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE); return x; }
  function load(i) {
    var s = S[i]; if (s.p) return s.p;
    var one = function (u) { return new Promise(function (ok, no) { var im = new Image(); im.onload = function () { (im.decode ? im.decode() : Promise.resolve()).then(function () { ok(im); }, function () { ok(im); }); }; im.onerror = no; im.src = u; }); };
    return s.p = Promise.all([one(s.src), one(s.mask)]).then(function (a) { gl.activeTexture(gl.TEXTURE4); s.ar = a[0].naturalWidth / a[0].naturalHeight; s.t = tex(a[0]); s.m = tex(a[1]); });
  }
  function rect(s) { var ar = W / H, w = 1, h = 1; if (s.ar > ar) w = ar / s.ar; else h = s.ar / ar; var f = ar < .95 && s.fm ? s.fm : s.f; return [Math.max(0, Math.min(1 - w, f[0] - w / 2)), Math.max(0, Math.min(1 - h, f[1] - h / 2)), w, h]; }
  function size() { var r = cv.getBoundingClientRect(), d = Math.min(devicePixelRatio || 1, 2), w = Math.round(cv.clientWidth * d), h = Math.round(cv.clientHeight * d); if (!w || !h || !r) return; if (w !== cv.width || h !== cv.height) { cv.width = w; cv.height = h; } W = w; H = h; gl.viewport(0, 0, w, h); }
  function put(i, a, b, R) { var s = S[i]; gl.activeTexture(gl.TEXTURE0 + a); gl.bindTexture(gl.TEXTURE_2D, s.t); gl.activeTexture(gl.TEXTURE0 + b); gl.bindTexture(gl.TEXTURE_2D, s.m); gl.uniform4fv(U[R], rect(s)); }
  function frame(now) {
    raf = 0; if (cur < 0) return; var dt = Math.min(.05, (now - last) / 1000 || .016); last = now; if (!o.still) T += dt;
    mp[0] += (to[0] - mp[0]) * Math.min(1, dt * 9); mp[1] += (to[1] - mp[1]) * Math.min(1, dt * 9); hv += (hvT - hv) * Math.min(1, dt * 5);
    for (var i = 0; i < 2; i++) { V[i] += (-F[i] * 46 - V[i] * 4.2) * dt; F[i] += V[i] * dt; F[i] = Math.max(-.07, Math.min(.07, F[i])); }
    if (nxt >= 0) { k += dt / 1.35; if (k >= 1) { cur = nxt; nxt = -1; k = 0; if (want !== cur) go(want); } }
    put(cur, 0, 2, "RA"); put(nxt >= 0 ? nxt : cur, 1, 3, "RB"); var e = k < .5 ? 2 * k * k : 1 - Math.pow(-2 * k + 2, 2) / 2;
    gl.uniform1f(U.t, T); gl.uniform1f(U.k, nxt >= 0 ? Math.max(.0001, e) : 0); gl.uniform1f(U.asp, W / H); gl.uniform1f(U.hv, hv); gl.uniform1f(U.sh, o.still ? -3 : (T % 8) / 8 * 2.6 - .5); gl.uniform1f(U.dim, dim); gl.uniform2f(U.mp, mp[0], mp[1]); gl.uniform2f(U.F, F[0], F[1]);
    gl.drawArrays(gl.TRIANGLES, 0, 3);
    if (!shown) { shown = true; cv.classList.add("ok"); }
    if (on && !o.still) raf = requestAnimationFrame(frame); else if (nxt >= 0) raf = requestAnimationFrame(frame);
  }
  function kick() { if (!raf) { last = performance.now(); raf = requestAnimationFrame(frame); } }
  function go(i) { want = i; if (nxt >= 0 || i === cur) return; load(i).then(function () { if (want !== i || nxt >= 0 || i === cur) return; if (cur < 0) cur = i; else if (o.still) cur = i; else { nxt = i; k = 0; } kick(); }, function () {}); }
  size(); if (window.ResizeObserver) new ResizeObserver(function () { size(); kick(); }).observe(cv);
  cv.addEventListener("webglcontextlost", function (e) { e.preventDefault(); on = false; cv.classList.remove("ok"); });
  go(o.first || 0);
  return {
    set: go, dim: function (x) { dim = x; }, play: function () { on = true; kick(); }, stop: function () { on = false; },
    warm: function () { S.forEach(function (_, i) { load(i); }); },
    point: function (x, y, h) { hvT = h ? 1 : 0; if (!h) return; var nx = x / cv.clientWidth, ny = y / cv.clientHeight; if (hv < .05) { mp = [nx, ny]; to = [nx, ny]; } V[0] += (nx - to[0]) * 3.2; V[1] += (ny - to[1]) * 1.8; to = [nx, ny]; }
  };
};
