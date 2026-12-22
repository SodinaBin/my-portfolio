import { useEffect, useRef, useState } from 'react'
import moonPhoto from '../assets/images/resource/Moon.png'
// NASA LRO color map of the whole lunar surface (public domain), from the
// CGI Moon Kit: https://svs.gsfc.nasa.gov/4720
import moonMap from '../assets/images/resource/moon_map.jpg'

const SECONDS_PER_TURN = 60 // one full rotation per minute

// Draws a sphere and wraps the flat surface map around it, so craters curve and
// slow down near the edges like a real turning ball. Colors are tinted to match
// the cool blue-grey of the original moon photo.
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
uniform float uRotation;
uniform float uLod;
uniform float uEdge;
out vec4 outColor;
const float PI = 3.141592653589793;

void main() {
  float r2 = dot(vPos, vPos);
  float alpha = 1.0 - smoothstep(1.0 - uEdge, 1.0, sqrt(r2)); // soft round edge
  if (alpha <= 0.0) {
    outColor = vec4(0.0);
    return;
  }

  // point on the sphere facing us, turned around the vertical axis
  vec3 n = vec3(vPos, sqrt(max(0.0, 1.0 - r2)));
  float c = cos(uRotation);
  float s = sin(uRotation);
  vec3 p = vec3(c * n.x + s * n.z, n.y, -s * n.x + c * n.z);

  // sphere point -> longitude/latitude -> spot on the flat map
  float lon = atan(p.x, p.z);
  float lat = asin(clamp(p.y, -1.0, 1.0));
  vec2 uv = vec2(0.5 + lon / (2.0 * PI), 0.5 - lat / PI);
  vec3 tex = textureLod(uMap, uv, uLod).rgb;

  // tint to the photo's blue-grey, with a little extra contrast
  float lum = dot(tex, vec3(0.299, 0.587, 0.114));
  lum = clamp((lum - 0.5) * 1.25 + 0.55, 0.0, 1.0);
  vec3 col = lum * vec3(0.80, 0.89, 0.93) + vec3(0.03, 0.05, 0.07);

  // gentle darkening toward the rim so it reads as a ball
  col *= mix(0.72, 1.0, pow(n.z, 0.45));

  outColor = vec4(col * alpha, alpha);
}`

function compile(gl, type, source) {
  const shader = gl.createShader(type)
  gl.shaderSource(shader, source)
  gl.compileShader(shader)
  return gl.getShaderParameter(shader, gl.COMPILE_STATUS) ? shader : null
}

// A slowly rotating 3D moon (WebGL2, no library). Shows the original moon photo
// until the first frame is drawn, and keeps showing it if WebGL2 isn't available.
function Moon() {
  const canvasRef = useRef(null)
  const [ready, setReady] = useState(false)

  useEffect(() => {
    const canvas = canvasRef.current
    const gl = canvas.getContext('webgl2', { alpha: true, premultipliedAlpha: true, antialias: false })
    if (!gl) return

    const vs = compile(gl, gl.VERTEX_SHADER, VERTEX)
    const fs = compile(gl, gl.FRAGMENT_SHADER, FRAGMENT)
    if (!vs || !fs) return
    const program = gl.createProgram()
    gl.attachShader(program, vs)
    gl.attachShader(program, fs)
    gl.linkProgram(program)
    if (!gl.getProgramParameter(program, gl.LINK_STATUS)) return
    gl.useProgram(program)

    // one quad covering the canvas
    const buffer = gl.createBuffer()
    gl.bindBuffer(gl.ARRAY_BUFFER, buffer)
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 1, -1, -1, 1, 1, 1]), gl.STATIC_DRAW)
    const aPos = gl.getAttribLocation(program, 'aPos')
    gl.enableVertexAttribArray(aPos)
    gl.vertexAttribPointer(aPos, 2, gl.FLOAT, false, 0, 0)

    const uRotation = gl.getUniformLocation(program, 'uRotation')
    const uLod = gl.getUniformLocation(program, 'uLod')
    const uEdge = gl.getUniformLocation(program, 'uEdge')

    const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches
    let texture = null
    let rafId = null
    let visible = true
    let disposed = false
    const start = performance.now()

    function draw(now) {
      if (!texture) return
      const size = canvas.width
      gl.viewport(0, 0, size, size)
      gl.clearColor(0, 0, 0, 0)
      gl.clear(gl.COLOR_BUFFER_BIT)
      const seconds = reduceMotion ? 0 : (now - start) / 1000
      gl.uniform1f(uRotation, (seconds / SECONDS_PER_TURN) * Math.PI * 2)
      // pick a texture detail level for how many pixels the moon covers: half the
      // map's width (512 texels) spans the moon's diameter
      gl.uniform1f(uLod, Math.max(0, Math.log2(512 / size)))
      gl.uniform1f(uEdge, 2 / size)
      gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4)
    }

    function loop(now) {
      draw(now)
      rafId = visible && !reduceMotion ? requestAnimationFrame(loop) : null
    }

    function startLoop() {
      if (!rafId && texture) rafId = requestAnimationFrame(loop)
    }

    // keep the canvas sharp at its on-screen size
    const resizeObserver = new ResizeObserver(() => {
      const size = Math.max(1, Math.round(canvas.clientWidth * window.devicePixelRatio))
      if (canvas.width !== size) {
        canvas.width = size
        canvas.height = size
      }
      draw(performance.now())
    })
    resizeObserver.observe(canvas)

    // only animate while the moon is on screen
    const intersectionObserver = new IntersectionObserver(([entry]) => {
      visible = entry.isIntersecting
      if (visible) startLoop()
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
      setReady(true)
      startLoop()
    }
    image.src = moonMap

    return () => {
      disposed = true
      cancelAnimationFrame(rafId)
      resizeObserver.disconnect()
      intersectionObserver.disconnect()
      // (don't force-lose the WebGL context here: React's dev mode runs this
      // effect twice on the same canvas and would get the dead context back)
    }
  }, [])

  return (
    <>
      <img src={moonPhoto} alt="" draggable="false" style={{ opacity: ready ? 0 : 1 }} />
      <canvas ref={canvasRef} />
    </>
  )
}

export default Moon
