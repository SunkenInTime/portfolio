/*
  A picture that burns like paper while the pointer is on it.
  The fire starts at the edges and eats inward in ragged bites. Ahead of it the paper browns in two steps, then
  chars; the very edge glows where it is alight; the paper near it buckles; and flames stand up from wherever the
  edge is burning. Take the pointer away and it goes out and the picture comes back.
  It is a shader, but drawn like the rest of the site: every colour is flat with a hard edge, and it is redrawn
  ten times a second, so it moves like cut paper and not like video.
  Used by fire.js for an article's cover. Returns false where there is no WebGL, and the caller falls back.
*/
const PAD = 90;   // room round the picture for flames, in CSS px
const STEP = 100; // ms between redraws

const VERT = `
attribute vec2 a;
uniform vec2 uSize; uniform float uPad;
varying vec2 vPos;
void main() {
  vPos = mix(vec2(-uPad), uSize + uPad, a);          // CSS px from the picture's top-left corner
  gl_Position = vec4(a.x * 2. - 1., 1. - a.y * 2., 0., 1.);
}`;

const FRAG = `
precision highp float;
uniform sampler2D uTex;
uniform vec2 uSize, uFit, uFitOff;
uniform float uRadius, uAmount, uTime, uSeed;
varying vec2 vPos;

float hash(vec2 p) { p = fract(p * vec2(123.34, 456.21)); p += dot(p, p + 45.32); return fract(p.x * p.y); }
float noise(vec2 p) {
  vec2 i = floor(p), f = fract(p); f = f * f * (3. - 2. * f);
  return mix(mix(hash(i), hash(i + vec2(1., 0.)), f.x), mix(hash(i + vec2(0., 1.)), hash(i + vec2(1., 1.)), f.x), f.y);
}
float fbm(vec2 p) { float a = .5, s = 0.; for (int i = 0; i < 4; i++) { s += a * noise(p); p *= 2.03; a *= .5; } return s; }

// how far inside the picture's rounded outline a point is, in px (negative outside)
float inside(vec2 p) {
  vec2 h = uSize * .5, q = abs(p - h) - h + uRadius;
  return uRadius - length(max(q, 0.)) - min(max(q.x, q.y), 0.);
}
// how much paper is left between a point and the fire: above 0 it is paper, below 0 it has burnt away
float paper(vec2 p) {
  float big = fbm(p / 170. + uSeed);                                   // the large bites
  float ragged = fbm(p / 24. + uSeed * 3.1 + vec2(0., uTime * .12));   // the torn edge, crawling slowly
  float eaten = uAmount * (min(uSize.x, uSize.y) * .19 * (.3 + 1.1 * big) + 16. * (ragged - .5));   // deep enough to bite, not to eat the middle
  return inside(p) - max(eaten, 0.);
}
// 1 above the line, 0 below it, with a narrow soft step between: a hard edge that is not jagged.
// The softness is in the units of x: about a pixel for distances, a few hundredths for the 0-to-1 strength of a flame.
float over(float x, float line, float soft) { return smoothstep(line - soft, line + soft, x); }
float over(float x, float line) { return over(x, line, .7); }

void main() {
  vec2 p = vPos;
  float e = paper(p);
  float lit = smoothstep(0., .1, uAmount);        // whether there is fire at all
  float reach = smoothstep(0., .55, uAmount);     // how far ahead of the fire the heat has got: the bands widen as it burns

  // the paper buckles near the fire
  float near = (1. - smoothstep(0., 80. * reach + 1., e)) * lit;
  vec2 buckle = vec2(noise(p / 26. + uTime * .7), noise(p / 26. + 31.7 - uTime * .7)) - .5;
  vec3 img = texture2D(uTex, ((p + buckle * near * 16.) / uSize) * uFit + uFitOff).rgb;

  // from the untouched picture toward the fire: browned, browner, scorched brown, charred, and the edge alight
  vec3 c = img;
  c = mix(c, img * vec3(.95, .86, .70), lit * (1. - over(e, 60. * reach)));
  c = mix(c, img * vec3(.80, .60, .38), lit * (1. - over(e, 38. * reach)));
  c = mix(c, vec3(.36, .18, .07), lit * (1. - over(e, 22. * reach)));
  c = mix(c, vec3(.11, .06, .03), lit * (1. - over(e, 12. * reach)));
  float alight = step(.42, noise(p / 15. + vec2(uTime * 1.1, -uTime * .8)));   // the edge glows in patches that move
  c = mix(c, vec3(1., .58, 0.), lit * alight * (1. - over(e, 5.5)));
  c = mix(c, vec3(1., .84, .04), lit * alight * (1. - over(e, 2.5)));
  float a = over(e, 0.);

  // Flames stand up from the burning edge, in patches: a point is in a flame if a part of the edge that is
  // alight lies somewhere below it. They are the accent; the burnt edge under them is the subject.
  float grow = smoothstep(.04, .45, uAmount);
  float flame = 0.;
  for (int i = 0; i <= 16; i++) {   // close enough together that the flame has no stripes
    float s = float(i) / 16.;
    vec2 q = p + vec2((noise(vec2(p.x / 34., uTime * 1.7 + s * 3.)) - .5) * 26. * s, s * 58. * grow);
    float eq = paper(q);
    float patch = smoothstep(.5, .62, noise(q / 70. + vec2(uSeed, uTime * .22)));   // where along the edge there is flame
    flame = max(flame, step(-11., eq) * step(eq, 5.) * patch * (1. - s));
  }
  // tongues: columns of the flame are taller or shorter, and the pattern climbs
  flame *= grow * (.3 + 1.2 * noise(vec2(p.x / 13., p.y / 30. + uTime * 2.8)));
  vec3 fc = mix(vec3(1., .23, .19), vec3(1., .58, 0.), over(flame, .42, .025));
  fc = mix(fc, vec3(1., .84, .04), over(flame, .62, .025));
  float fa = over(flame, .24, .025);

  vec3 rgb = mix(c * a, fc, fa);                  // premultiplied: paper where there is paper, flame over both
  gl_FragColor = vec4(rgb, max(a, fa));
}`;

/**
 * @param {HTMLElement} box the element that holds the picture and is exactly its size
 * @param {HTMLImageElement} img the picture; it is hidden while the copy that burns is showing
 * @returns {boolean} false when it cannot be drawn here
 */
export function burnPaper(box, img) {
  const canvas = document.createElement('canvas');
  canvas.className = 'burnfx'; canvas.setAttribute('aria-hidden', 'true');
  const opts = { premultipliedAlpha: true, antialias: false };
  const gl = canvas.getContext('webgl2', opts) || canvas.getContext('webgl', opts);
  if (!gl) return false;
  const shader = (type, src) => { const s = gl.createShader(type); gl.shaderSource(s, src); gl.compileShader(s); if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(s) || 'shader'); return s; };
  let prog, U = {};
  try {
    prog = gl.createProgram();
    gl.attachShader(prog, shader(gl.VERTEX_SHADER, VERT)); gl.attachShader(prog, shader(gl.FRAGMENT_SHADER, FRAG));
    gl.linkProgram(prog);
    if (!gl.getProgramParameter(prog, gl.LINK_STATUS)) throw new Error(gl.getProgramInfoLog(prog) || 'link');
  } catch { return false; }
  gl.useProgram(prog);
  for (const n of ['uSize', 'uPad', 'uFit', 'uFitOff', 'uRadius', 'uAmount', 'uTime', 'uSeed', 'uTex']) U[n] = gl.getUniformLocation(prog, n);
  gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
  gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([0, 0, 1, 0, 0, 1, 1, 1]), gl.STATIC_DRAW);
  const at = gl.getAttribLocation(prog, 'a'); gl.enableVertexAttribArray(at); gl.vertexAttribPointer(at, 2, gl.FLOAT, false, 0, 0);
  gl.uniform1i(U.uTex, 0); gl.uniform1f(U.uPad, PAD); gl.uniform1f(U.uSeed, 3 + Math.random() * 40);

  let ready = false, amount = 0, over = false, timer = null, steps = 0, w = 0, h = 0;
  const upload = () => {
    gl.bindTexture(gl.TEXTURE_2D, gl.createTexture());
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, img);
    const two = typeof WebGL2RenderingContext !== 'undefined' && gl instanceof WebGL2RenderingContext;
    if (two) gl.generateMipmap(gl.TEXTURE_2D); // a picture shown smaller than it is stays smooth
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, two ? gl.LINEAR_MIPMAP_LINEAR : gl.LINEAR);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
    ready = true;
  };
  const measure = () => {
    w = box.clientWidth; h = box.clientHeight;
    if (!w || !h) return false; // never size anything from a box that is not laid out
    const dpr = Math.min(2, devicePixelRatio || 1);
    canvas.width = Math.round((w + PAD * 2) * dpr); canvas.height = Math.round((h + PAD * 2) * dpr);
    canvas.style.cssText = `left:${-PAD}px;top:${-PAD}px;width:${w + PAD * 2}px;height:${h + PAD * 2}px`;
    gl.viewport(0, 0, canvas.width, canvas.height);
    gl.uniform2f(U.uSize, w, h);
    gl.uniform1f(U.uRadius, parseFloat(getComputedStyle(img).borderTopLeftRadius) || 0);
    // the picture fills its box and is cropped to it (object-fit: cover): show the same part of it
    const pic = img.naturalWidth / img.naturalHeight, frame = w / h;
    const fx = pic > frame ? frame / pic : 1, fy = pic > frame ? 1 : pic / frame;
    gl.uniform2f(U.uFit, fx, fy); gl.uniform2f(U.uFitOff, (1 - fx) / 2, (1 - fy) / 2);
    return true;
  };
  const draw = () => {
    gl.uniform1f(U.uAmount, amount); gl.uniform1f(U.uTime, steps * STEP / 1000);
    gl.clearColor(0, 0, 0, 0); gl.clear(gl.COLOR_BUFFER_BIT);
    gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
  };
  const stop = () => { clearInterval(timer); timer = null; amount = 0; box.classList.remove('burning'); canvas.remove(); };
  const tick = () => {
    steps++;
    amount += ((over ? 1 : 0) - amount) * (over ? .05 : .22); // it takes a few seconds to take hold, and goes out faster
    if (!over && amount < .004) return stop();
    draw();
  };
  const start = () => {
    if (timer) return;
    try { if (!ready) upload(); } catch { return; } // a picture the browser will not let a canvas read
    if (!measure()) return;
    box.appendChild(canvas); draw();
    box.classList.add('burning'); // only now is the real picture hidden, with its copy already drawn over it
    timer = setInterval(tick, STEP);
  };
  box.addEventListener('pointerenter', (e) => { if (e.pointerType === 'touch') return; over = true; if (img.complete && img.naturalWidth) start(); });
  box.addEventListener('pointerleave', () => { over = false; });
  addEventListener('resize', () => { if (timer) { measure(); draw(); } });
  addEventListener('pagehide', () => { over = false; if (timer) stop(); }); // do not come Back to a page half burnt
  canvas.addEventListener('webglcontextlost', (e) => { e.preventDefault(); if (timer) stop(); ready = false; });
  return true;
}
