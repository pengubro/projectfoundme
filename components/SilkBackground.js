'use client'
import { useEffect, useRef } from 'react'

// Flowing red satin, drawn on the graphics card with one small shader.
// Built to stay cheap:
//  - starts only after the page has finished loading and the browser is idle
//  - renders at low resolution and 30 frames a second
//  - stops when scrolled out of view or the tab is hidden
//  - plain still frame for people who prefer reduced motion, nothing at all without WebGL
//  - no libraries, about 3 KB

const VERT = `attribute vec2 a; void main(){ gl_Position = vec4(a, 0.0, 1.0); }`

const FRAG = `
#ifdef GL_FRAGMENT_PRECISION_HIGH
precision highp float;
#else
precision mediump float;
#endif
uniform vec2 u_res;
uniform float u_t;
uniform vec2 u_m;

float hf(vec2 p){
  float c = 0.8525;
  float s = 0.5227;
  vec2 q = vec2(p.x * c - p.y * s, p.x * s + p.y * c);
  float a = sin(q.x * 3.2 + sin(q.y * 1.4 + u_t * 0.8) * 1.6 + u_t);
  float b = 0.45 * sin(q.x * 7.5 - q.y * 1.1 - u_t * 1.3 + sin(q.y * 2.2) * 1.0);
  float d = 0.25 * sin(q.y * 4.0 + q.x * 1.5 + u_t * 0.7);
  return a + b + d;
}

void main(){
  vec2 uv = gl_FragCoord.xy / u_res;
  float asp = u_res.x / u_res.y;
  vec2 p = vec2(uv.x * asp, uv.y);
  float e = 0.004;
  float h0 = hf(p);
  float dx = (hf(p + vec2(e, 0.0)) - h0) / e;
  float dy = (hf(p + vec2(0.0, e)) - h0) / e;
  vec3 n = normalize(vec3(-dx * 0.045, -dy * 0.045, 1.0));
  vec3 L = normalize(vec3(-0.45, 0.55, 0.70));
  float diff = clamp(dot(n, L), 0.0, 1.0);
  vec3 H = normalize(L + vec3(0.0, 0.0, 1.0));
  float spec = pow(clamp(dot(n, H), 0.0, 1.0), 60.0);
  vec3 base = vec3(0.05, 0.0, 0.015);
  vec3 red = vec3(0.62, 0.03, 0.07);
  vec3 hi = vec3(1.0, 0.42, 0.36);
  vec3 col = base + (red - base) * pow(diff, 2.2) + hi * spec * 0.9;
  vec2 m = vec2(u_m.x * asp, u_m.y);
  vec2 dm = p - m;
  col += hi * 0.10 * exp(-dot(dm, dm) * 7.0);
  gl_FragColor = vec4(col, 1.0);
}
`

export default function SilkBackground({ opacity = 0.6 }) {
  const ref = useRef(null)

  useEffect(() => {
    const canvas = ref.current
    if (!canvas) return
    const reduced = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches
    const saveData = navigator.connection && navigator.connection.saveData
    if (saveData) return

    let gl, raf, idleId, started = false, visible = true, stopped = false
    const mouse = { x: 0.7, y: 0.5, tx: 0.7, ty: 0.5 }
    let uRes, uT, uM, last = 0
    const t0 = performance.now() - Math.random() * 20000

    const compile = (type, src) => {
      const s = gl.createShader(type)
      gl.shaderSource(s, src)
      gl.compileShader(s)
      if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) { console.warn(gl.getShaderInfoLog(s)); return null }
      return s
    }

    const resize = () => {
      const small = window.innerWidth < 768
      const scale = small ? 0.4 : 0.55
      const w = Math.max(2, Math.min(960, Math.floor(canvas.clientWidth * scale)))
      const h = Math.max(2, Math.floor(canvas.clientHeight * scale))
      if (canvas.width !== w || canvas.height !== h) { canvas.width = w; canvas.height = h }
      gl.viewport(0, 0, canvas.width, canvas.height)
    }

    const draw = (now) => {
      mouse.x += (mouse.tx - mouse.x) * 0.06
      mouse.y += (mouse.ty - mouse.y) * 0.06
      gl.uniform2f(uRes, canvas.width, canvas.height)
      gl.uniform1f(uT, (now - t0) / 1000)
      gl.uniform2f(uM, mouse.x, mouse.y)
      gl.drawArrays(gl.TRIANGLES, 0, 3)
    }

    const loop = (now) => {
      if (stopped) return
      raf = requestAnimationFrame(loop)
      if (!visible || document.hidden) return
      if (now - last < 33) return // about 30 fps
      last = now
      draw(now)
    }

    const start = () => {
      if (stopped || started) return
      // Hidden (phones, small windows)? Do nothing at all: no WebGL context, no shader to compile.
      if (!canvas.clientWidth || !canvas.clientHeight) return
      started = true
      gl = canvas.getContext('webgl', { antialias: false, alpha: false, powerPreference: 'low-power' })
      if (!gl) return
      const vs = compile(gl.VERTEX_SHADER, VERT)
      const fs = compile(gl.FRAGMENT_SHADER, FRAG)
      if (!vs || !fs) return
      const prog = gl.createProgram()
      gl.attachShader(prog, vs); gl.attachShader(prog, fs); gl.linkProgram(prog)
      if (!gl.getProgramParameter(prog, gl.LINK_STATUS)) return
      gl.useProgram(prog)
      const buf = gl.createBuffer()
      gl.bindBuffer(gl.ARRAY_BUFFER, buf)
      gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW)
      const loc = gl.getAttribLocation(prog, 'a')
      gl.enableVertexAttribArray(loc)
      gl.vertexAttribPointer(loc, 2, gl.FLOAT, false, 0, 0)
      uRes = gl.getUniformLocation(prog, 'u_res')
      uT = gl.getUniformLocation(prog, 'u_t')
      uM = gl.getUniformLocation(prog, 'u_m')
      resize()
      draw(performance.now())
      canvas.style.opacity = String(opacity) // fade in once the first frame exists
      if (!reduced) raf = requestAnimationFrame(loop)
    }

    const onMove = (e) => {
      const r = canvas.getBoundingClientRect()
      mouse.tx = (e.clientX - r.left) / r.width
      mouse.ty = 1 - (e.clientY - r.top) / r.height
    }
    const parent = canvas.parentElement
    parent && parent.addEventListener('pointermove', onMove, { passive: true })
    const onResize = () => {
      if (gl) resize()
      else if (!started && !stopped && document.readyState === 'complete') start()
    }
    window.addEventListener('resize', onResize)

    const io = new IntersectionObserver(([e]) => { visible = e.isIntersecting }, { threshold: 0 })
    io.observe(canvas)

    const kick = () => {
      if ('requestIdleCallback' in window) idleId = requestIdleCallback(start, { timeout: 1500 })
      else idleId = setTimeout(start, 400)
    }
    if (document.readyState === 'complete') kick()
    else window.addEventListener('load', kick, { once: true })

    return () => {
      stopped = true
      cancelAnimationFrame(raf)
      if ('cancelIdleCallback' in window) cancelIdleCallback(idleId)
      clearTimeout(idleId)
      io.disconnect()
      parent && parent.removeEventListener('pointermove', onMove)
      window.removeEventListener('load', kick)
      window.removeEventListener('resize', onResize)
      const ext = gl && gl.getExtension('WEBGL_lose_context')
      ext && ext.loseContext()
    }
  }, [opacity])

  return (
    <canvas
      ref={ref}
      aria-hidden="true"
      style={{
        position: 'absolute', inset: 0, width: '100%', height: '100%',
        pointerEvents: 'none', opacity: 0, transition: 'opacity 1.2s ease',
      }}
    />
  )
}
