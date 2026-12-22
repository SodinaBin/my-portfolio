import { useEffect, useRef, useState } from 'react'
// NASA Blue Marble "land, ocean, ice" map, 2048x1024 (public domain), via
// Wikimedia Commons: https://commons.wikimedia.org/wiki/File:Land_ocean_ice_2048.jpg
import earthMap from '../assets/images/resource/earth_map.jpg'

// Draws the Earth as a lit sphere with a thin atmosphere and a small glowing
// light on Cambodia. Same technique as Moon.jsx (a flat map wrapped around a
// sphere in a WebGL2 shader), but the parent steers it: it reads `control`
// (a ref) every frame:
//   lon, lat  the longitude/latitude facing the viewer, in degrees
//   marker    0..1, how bright the light on Cambodia is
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
uniform float uLon;    // radians, facing the viewer
uniform float uLat;
uniform float uLod;
uniform float uEdge;
uniform float uMarker;
uniform float uTime;
uniform vec3 uHome;    // direction of the marked spot on the globe
out vec4 outColor;
const float PI = 3.141592653589793;
const float RADIUS = 0.84;              // sphere radius inside the canvas; the rest is atmosphere
const vec3 LIGHT = vec3(-0.62, 0.38, 0.69); // sunlight from the upper left, slightly in front

void main() {
  vec2 q = vPos / RADIUS;
  float r = length(q);
  vec3 atmosphere = vec3(0.38, 0.62, 1.0);
  float side = 0.55 + 0.45 * dot(normalize(q + 1e-5), normalize(LIGHT.xy)); // brighter on the lit side

  // outside the ball: a soft blue haze fading out
  if (r >= 1.0) {
    float haze = exp(-(r - 1.0) * 16.0) * 0.5 * side;
    haze *= 1.0 - smoothstep(1.0 / RADIUS - 0.04, 1.0 / RADIUS, r);
    outColor = vec4(atmosphere * haze, haze);
    return;
  }

  vec3 n = vec3(q, sqrt(1.0 - r * r));
  // turn the view so (uLon, uLat) faces us: tilt about x, then spin about y
  float ct = cos(uLat), st = sin(uLat);
  vec3 t = vec3(n.x, ct * n.y + st * n.z, -st * n.y + ct * n.z);
  float cl = cos(uLon), sl = sin(uLon);
  vec3 p = vec3(cl * t.x + sl * t.z, t.y, -sl * t.x + cl * t.z);

  float lon = atan(p.x, p.z);
  float lat = asin(clamp(p.y, -1.0, 1.0));
  vec2 uv = vec2(0.5 + lon / (2.0 * PI), 0.5 - lat / PI);
  vec3 tex = textureLod(uMap, uv, uLod).rgb;

  // a touch cooler and calmer than the raw photo, to sit in the night sky
  float lum = dot(tex, vec3(0.299, 0.587, 0.114));
  tex = mix(tex, lum * vec3(0.78, 0.88, 1.0), 0.18);

  // sunlight with a soft terminator, and a faint glow on the night side
  float day = smoothstep(-0.18, 0.55, dot(n, normalize(LIGHT)));
  vec3 col = tex * (0.07 + 0.98 * day);

  // atmosphere along the rim
  float rim = pow(1.0 - n.z, 2.6);
  col += atmosphere * rim * (0.12 + 0.7 * day);

  // the light on home: a small warm point with a slow breathing glow
  float d = 1.0 - dot(p, uHome);               // ~ angle^2 / 2
  float pulse = 0.65 + 0.35 * sin(uTime * 2.2);
  float point = exp(-d * 26000.0);
  float glow = exp(-d * 2600.0) * 0.55 * pulse;
  col += vec3(1.0, 0.86, 0.6) * (point + glow) * uMarker;

  float alpha = 1.0 - smoothstep(1.0 - uEdge, 1.0, r);
  // blend the edge into the haze so there's no dark seam
  float haze = 0.5 * side;
  vec3 outCol = mix(atmosphere * haze, col, alpha);
  float outA = mix(haze, 1.0, alpha);
  outColor = vec4(outCol * outA, outA);
}`

const HOME = { lat: 12.5, lon: 105 } // Cambodia

function compile(gl, type, source) {
  const shader = gl.createShader(type)
  gl.shaderSource(shader, source)
  gl.compileShader(shader)
  return gl.getShaderParameter(shader, gl.COMPILE_STATUS) ? shader : null
}

function Earth({ control }) {
  const canvasRef = useRef(null)
  const [failed, setFailed] = useState(false)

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
    for (const name of ['uLon', 'uLat', 'uLod', 'uEdge', 'uMarker', 'uTime', 'uHome']) {
      u[name] = gl.getUniformLocation(program, name)
    }
    const rad = Math.PI / 180
    gl.uniform3f(
      u.uHome,
      Math.cos(HOME.lat * rad) * Math.sin(HOME.lon * rad),
      Math.sin(HOME.lat * rad),
      Math.cos(HOME.lat * rad) * Math.cos(HOME.lon * rad),
    )

    const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches
    let texture = null
    let rafId = null
    let visible = false
    let disposed = false

    function draw(now) {
      if (!texture) return
      const size = canvas.width
      const c = control.current
      gl.viewport(0, 0, size, size)
      gl.clearColor(0, 0, 0, 0)
      gl.clear(gl.COLOR_BUFFER_BIT)
      gl.uniform1f(u.uLon, c.lon * rad)
      gl.uniform1f(u.uLat, c.lat * rad)
      gl.uniform1f(u.uMarker, c.marker)
      gl.uniform1f(u.uTime, reduceMotion ? 1 : now / 1000)
      // detail level for the on-screen size: half the map (1024 texels) spans the globe
      gl.uniform1f(u.uLod, Math.max(0, Math.log2(1024 / (size * 0.84))))
      gl.uniform1f(u.uEdge, 2.5 / (size * 0.84))
      gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4)
    }

    function loop(now) {
      draw(now)
      rafId = visible ? requestAnimationFrame(loop) : null
    }

    function startLoop() {
      if (!rafId && texture && visible) rafId = requestAnimationFrame(loop)
    }

    const resizeObserver = new ResizeObserver(() => {
      const size = Math.max(1, Math.round(canvas.clientWidth * window.devicePixelRatio))
      if (canvas.width !== size) {
        canvas.width = size
        canvas.height = size
      }
      draw(performance.now())
    })
    resizeObserver.observe(canvas)

    // only draw while on screen
    const intersectionObserver = new IntersectionObserver(([entry]) => {
      visible = entry.isIntersecting
      startLoop()
    })
    intersectionObserver.observe(canvas)

    const image = new Image()
    image.onload = () => {
      if (disposed) return
      texture = gl.createTexture()
      gl.bindTexture(gl.TEXTURE_2D, texture)
      gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGB, gl.RGB, gl.UNSIGNED_BYTE, image)
      gl.generateMipmap(gl.TEXTURE_2D)
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR)
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR)
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.REPEAT)
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE)
      draw(performance.now())
      startLoop()
    }
    image.src = earthMap

    return () => {
      disposed = true
      cancelAnimationFrame(rafId)
      resizeObserver.disconnect()
      intersectionObserver.disconnect()
      // (no loseContext(): StrictMode re-runs this effect on the same canvas)
    }
  }, [control])

  // without WebGL2: a painted blue globe instead
  if (failed) return <div className="earth-fallback" />
  return <canvas ref={canvasRef} className="block h-full w-full" />
}

export default Earth
