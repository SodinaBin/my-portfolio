import { useEffect, useRef, useState } from 'react'

// A slowly turning planet: a flat 2:1 map wrapped around a lit sphere in a
// WebGL2 shader, with a thin atmosphere along the rim. Same technique as
// Earth.jsx (which has extras for the About story), for Beyond's visited
// planet. One instance is reused: changing `map` swaps the texture in place,
// so moving between planets doesn't create new WebGL contexts.
//   map         image url (equirectangular, 2:1)
//   atmosphere  rim glow colour, [r, g, b] 0..1
//   ambient     how much the night side still shows, 0..1
//   tint        colour multiplier for the surface, [r, g, b]
//   start       longitude facing the viewer at first, in degrees
//   terrain     recolour the map by brightness into sea, land and ice:
//               { sea } is the brightness below which it's sea, 0..1
//   lights      small points of light scattered in clusters:
//               { color: [r, g, b], density 0..1, strength, night 0..1 (1:
//               only on the night side, 0: only in sunlight), twinkle 0..1 }
//   paused      stop drawing (e.g. while hidden)
//   onReady     called once the first map is on the sphere
const VERTEX = `#version 300 es
in vec2 aPos;
out vec2 vPos;
void main() {
  vPos = aPos;
  gl_Position = vec4(aPos, 0.0, 1.0);
}`

const FRAGMENT = `#version 300 es
precision highp float;
in vec2 vPos;
uniform sampler2D uMap;
uniform float uLon;
uniform float uLod;
uniform float uEdge;
uniform float uAmbient;
uniform vec3 uAtmo;
uniform vec3 uTint;
uniform float uTime;
uniform float uSea;          // < 0: no terrain recolour
uniform vec3 uLightCol;
uniform vec4 uLights;        // density, strength, night, twinkle
out vec4 outColor;
const float PI = 3.141592653589793;
const float RADIUS = 0.84;              // sphere radius inside the canvas; the rest is atmosphere
const float TILT = 0.18;                // axis tilt toward us, radians
const vec3 LIGHT = vec3(-0.62, 0.38, 0.69);
const vec2 CELLS = vec2(240.0, 120.0); // light grid over the map

float hash(vec2 p) {
  p = fract(p * vec2(123.34, 456.21));
  p += dot(p, p + 45.32);
  return fract(p.x * p.y);
}
// smooth noise that wraps around the map's seam (period px cells across)
float vnoise(vec2 p, float px) {
  vec2 i = floor(p), f = fract(p);
  f = f * f * (3.0 - 2.0 * f);
  float a = hash(vec2(mod(i.x, px), i.y));
  float b = hash(vec2(mod(i.x + 1.0, px), i.y));
  float c = hash(vec2(mod(i.x, px), i.y + 1.0));
  float d = hash(vec2(mod(i.x + 1.0, px), i.y + 1.0));
  return mix(mix(a, b, f.x), mix(c, d, f.x), f.y);
}

void main() {
  vec2 q = vPos / RADIUS;
  float r = length(q);
  float side = 0.55 + 0.45 * dot(normalize(q + 1e-5), normalize(LIGHT.xy));

  if (r >= 1.0) {
    float haze = exp(-(r - 1.0) * 16.0) * 0.45 * side;
    haze *= 1.0 - smoothstep(1.0 / RADIUS - 0.04, 1.0 / RADIUS, r);
    outColor = vec4(uAtmo * haze, haze);
    return;
  }

  vec3 n = vec3(q, sqrt(1.0 - r * r));
  float ct = cos(TILT), st = sin(TILT);
  vec3 t = vec3(n.x, ct * n.y + st * n.z, -st * n.y + ct * n.z);
  float cl = cos(uLon), sl = sin(uLon);
  vec3 p = vec3(cl * t.x + sl * t.z, t.y, -sl * t.x + cl * t.z);

  float lon = atan(p.x, p.z);
  float lat = asin(clamp(p.y, -1.0, 1.0));
  vec2 uv = vec2(0.5 + lon / (2.0 * PI), 0.5 - lat / PI);
  vec3 tex = textureLod(uMap, uv, uLod).rgb * uTint;

  if (uSea >= 0.0) {
    float l = dot(tex, vec3(0.299, 0.587, 0.114));
    float land = smoothstep(uSea - 0.015, uSea + 0.015, l);
    vec3 sea = mix(vec3(0.04, 0.15, 0.36), vec3(0.11, 0.36, 0.62), smoothstep(uSea - 0.1, uSea, l));
    float h = clamp((l - uSea) / (1.0 - uSea), 0.0, 1.0);
    vec3 ground = mix(vec3(0.16, 0.42, 0.18), vec3(0.40, 0.52, 0.24), smoothstep(0.0, 0.45, h));
    ground = mix(ground, vec3(0.56, 0.47, 0.34), smoothstep(0.45, 0.85, h));
    tex = mix(sea, ground, land);
    tex = mix(tex, vec3(0.88, 0.94, 1.0), smoothstep(1.2, 1.3, abs(lat) + (l - uSea) * 0.5));
  }

  float day = smoothstep(-0.18, 0.55, dot(n, normalize(LIGHT)));
  vec3 col = tex * (uAmbient + (1.0 - uAmbient) * 1.05 * day);

  if (uLights.y > 0.0) {
    vec2 g = uv * CELLS;
    vec2 cell = vec2(mod(floor(g.x), CELLS.x), floor(g.y));
    float region = vnoise(uv * vec2(16.0, 8.0), 16.0) * 0.65 + vnoise(uv * vec2(48.0, 24.0), 48.0) * 0.35;
    float on = step(1.0 - uLights.x * smoothstep(0.35, 0.8, region), hash(cell));
    vec2 c = 0.2 + 0.6 * vec2(hash(cell + 17.1), hash(cell + 31.7));
    float spot = smoothstep(0.42, 0.0, length(fract(g) - c));
    float flicker = 1.0 - uLights.w * (0.5 + 0.5 * sin(uTime * (1.5 + 3.0 * hash(cell + 7.3)) + 6.2832 * hash(cell + 3.1)));
    float side = mix(day, 1.0 - day, uLights.z);
    col += uLightCol * on * spot * flicker * side * uLights.y;
  }

  float rim = pow(1.0 - n.z, 2.6);
  col += uAtmo * rim * (0.1 + 0.6 * day);

  float alpha = 1.0 - smoothstep(1.0 - uEdge, 1.0, r);
  float haze = 0.45 * side;
  vec3 outCol = mix(uAtmo * haze, col, alpha);
  float outA = mix(haze, 1.0, alpha);
  outColor = vec4(outCol * outA, outA);
}`

const SPIN = 7 // degrees per second

function compile(gl, type, source) {
  const shader = gl.createShader(type)
  gl.shaderSource(shader, source)
  gl.compileShader(shader)
  return gl.getShaderParameter(shader, gl.COMPILE_STATUS) ? shader : null
}

const NO_LIGHTS = { color: [0, 0, 0], density: 0, strength: 0, night: 1, twinkle: 0 }

function Globe({
  map,
  atmosphere = [0.5, 0.7, 1],
  ambient = 0.08,
  tint = [1, 1, 1],
  start = 0,
  terrain = null,
  lights = NO_LIGHTS,
  paused = false,
  onReady,
}) {
  const canvasRef = useRef(null)
  const glRef = useRef(null) // { gl, u, setTexture, draw }
  const look = useRef({ atmosphere, ambient, tint, start, terrain, lights })
  const [failed, setFailed] = useState(false)
  const pausedRef = useRef(paused)
  const onReadyRef = useRef(onReady)
  // the draw loop reads the latest props through refs
  useEffect(() => {
    look.current = { atmosphere, ambient, tint, start, terrain, lights }
    onReadyRef.current = onReady
  })

  useEffect(() => {
    const canvas = canvasRef.current
    const gl = canvas.getContext('webgl2', { alpha: true, premultipliedAlpha: true, antialias: false })
    const vs = gl && compile(gl, gl.VERTEX_SHADER, VERTEX)
    const fs = gl && compile(gl, gl.FRAGMENT_SHADER, FRAGMENT)
    if (!vs || !fs) {
      setFailed(true)
      return
    }
    const program = gl.createProgram()
    gl.attachShader(program, vs)
    gl.attachShader(program, fs)
    gl.linkProgram(program)
    if (!gl.getProgramParameter(program, gl.LINK_STATUS)) {
      setFailed(true)
      return
    }
    gl.useProgram(program)

    const buffer = gl.createBuffer()
    gl.bindBuffer(gl.ARRAY_BUFFER, buffer)
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 1, -1, -1, 1, 1, 1]), gl.STATIC_DRAW)
    const aPos = gl.getAttribLocation(program, 'aPos')
    gl.enableVertexAttribArray(aPos)
    gl.vertexAttribPointer(aPos, 2, gl.FLOAT, false, 0, 0)

    const u = {}
    for (const name of ['uLon', 'uLod', 'uEdge', 'uAmbient', 'uAtmo', 'uTint', 'uTime', 'uSea', 'uLightCol', 'uLights']) {
      u[name] = gl.getUniformLocation(program, name)
    }

    const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches
    const texture = gl.createTexture()
    let mapWidth = 0
    let rafId = null
    let visible = false
    const start = performance.now()

    function draw(now) {
      if (!mapWidth) return
      const size = canvas.width
      const { atmosphere: a, ambient: amb, tint: t, start: lon0, terrain: ter, lights: li } = look.current
      gl.viewport(0, 0, size, size)
      gl.clearColor(0, 0, 0, 0)
      gl.clear(gl.COLOR_BUFFER_BIT)
      const seconds = reduceMotion ? 0 : (now - start) / 1000
      gl.uniform1f(u.uLon, ((lon0 + seconds * SPIN) * Math.PI) / 180)
      gl.uniform1f(u.uLod, Math.max(0, Math.log2(mapWidth / 2 / (size * 0.84))))
      gl.uniform1f(u.uEdge, 2.5 / (size * 0.84))
      gl.uniform1f(u.uAmbient, amb)
      gl.uniform3f(u.uAtmo, a[0], a[1], a[2])
      gl.uniform3f(u.uTint, t[0], t[1], t[2])
      gl.uniform1f(u.uTime, seconds)
      gl.uniform1f(u.uSea, ter ? ter.sea : -1)
      gl.uniform3f(u.uLightCol, li.color[0], li.color[1], li.color[2])
      gl.uniform4f(u.uLights, li.density, li.strength, li.night, li.twinkle)
      gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4)
    }

    function loop(now) {
      draw(now)
      rafId = visible && !reduceMotion && !pausedRef.current ? requestAnimationFrame(loop) : null
    }
    function startLoop() {
      if (!rafId && mapWidth && visible && !pausedRef.current) rafId = requestAnimationFrame(loop)
    }

    glRef.current = {
      resume() {
        draw(performance.now())
        startLoop()
      },
      setTexture(image) {
        gl.bindTexture(gl.TEXTURE_2D, texture)
        gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGB, gl.RGB, gl.UNSIGNED_BYTE, image)
        gl.generateMipmap(gl.TEXTURE_2D)
        gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR)
        gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR)
        gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.REPEAT)
        gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE)
        const first = !mapWidth
        mapWidth = image.naturalWidth
        draw(performance.now())
        startLoop()
        if (first) onReadyRef.current?.()
      },
    }

    const resizeObserver = new ResizeObserver(() => {
      const size = Math.max(1, Math.round(canvas.clientWidth * Math.min(window.devicePixelRatio || 1, 2)))
      if (canvas.width !== size) {
        canvas.width = size
        canvas.height = size
      }
      draw(performance.now())
    })
    resizeObserver.observe(canvas)

    const intersectionObserver = new IntersectionObserver(([entry]) => {
      visible = entry.isIntersecting
      startLoop()
    })
    intersectionObserver.observe(canvas)

    return () => {
      cancelAnimationFrame(rafId)
      resizeObserver.disconnect()
      intersectionObserver.disconnect()
      glRef.current = null
      // (no loseContext(): StrictMode re-runs this effect on the same canvas)
    }
  }, [])

  useEffect(() => {
    pausedRef.current = paused
    if (!paused) glRef.current?.resume()
  }, [paused])

  // load the map; swaps the texture in place when it changes
  useEffect(() => {
    if (failed) return
    let cancelled = false
    const image = new Image()
    image.onload = () => {
      if (!cancelled) glRef.current?.setTexture(image)
    }
    image.src = map
    return () => {
      cancelled = true
    }
  }, [map, failed])

  // without WebGL2 the caller keeps showing its CSS planet
  if (failed) return null
  return <canvas ref={canvasRef} className="block h-full w-full" />
}

export default Globe
