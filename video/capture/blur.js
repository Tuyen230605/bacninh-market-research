// Motion blur in the page: several moments of one frame are averaged in floating point on a canvas that covers the map.
(() => {
  let cv, gl, sum, tmp, pAdd, pOut, w = 0, h = 0, n = 0
  const VS = `#version 300 es
  out vec2 v; void main(){ vec2 p = vec2(gl_VertexID & 1, gl_VertexID >> 1); v = p; gl_Position = vec4(p * 2. - 1., 0., 1.); }`
  const mk = (fs) => { const p = gl.createProgram(); for (const [t, s] of [[gl.VERTEX_SHADER, VS], [gl.FRAGMENT_SHADER, fs]]) { const o = gl.createShader(t); gl.shaderSource(o, s); gl.compileShader(o); if (!gl.getShaderParameter(o, gl.COMPILE_STATUS)) throw gl.getShaderInfoLog(o); gl.attachShader(p, o) } gl.linkProgram(p); return p }
  const tex = (i, f, t) => { const x = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D, x); for (const [k, q] of [[gl.TEXTURE_MIN_FILTER, gl.LINEAR], [gl.TEXTURE_MAG_FILTER, gl.LINEAR], [gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE]]) gl.texParameteri(gl.TEXTURE_2D, k, q); if (i) gl.texImage2D(gl.TEXTURE_2D, 0, i, w, h, 0, f, t, null); return x }
  function init(map) {
    cv = document.createElement('canvas'); cv.id = 'fxblur'; w = map.width; h = map.height; cv.width = w; cv.height = h
    cv.style.cssText = 'position:absolute;inset:0;width:100%;height:100%;z-index:3;pointer-events:none'
    gl = cv.getContext('webgl2', { alpha: false, preserveDrawingBuffer: true, antialias: false }); gl.getExtension('EXT_color_buffer_float'); gl.getExtension('EXT_float_blend'); gl.getExtension('OES_texture_float_linear')
    const t = tex(gl.RGBA32F, gl.RGBA, gl.FLOAT); sum = gl.createFramebuffer(); gl.bindFramebuffer(gl.FRAMEBUFFER, sum); gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, t, 0); sum.t = t
    tmp = [tex(), tex()]
    pAdd = mk(`#version 300 es
      precision highp float; in vec2 v; out vec4 o; uniform sampler2D a, b; vec3 L(vec3 c){ return pow(c, vec3(2.2)); }
      void main(){ vec4 q = texture(b, v); vec3 c = texture(a, v).rgb * (1. - q.a) + q.rgb; o = vec4(L(clamp(c, 0., 1.)), 1.); }`)
    pOut = mk(`#version 300 es
      precision highp float; in vec2 v; out vec4 o; uniform sampler2D a; void main(){ vec4 c = texture(a, v); o = vec4(pow(c.rgb / max(c.a, 1e-4), vec3(1. / 2.2)), 1.); }`)
  }
  window.__blur = {
    begin(map) { if (!cv) init(map); if (!cv.isConnected) map.parentElement.append(cv); gl.bindFramebuffer(gl.FRAMEBUFFER, sum); gl.clearColor(0, 0, 0, 0); gl.clear(gl.COLOR_BUFFER_BIT); n = 0 },
    add(map, fx) {
      gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, true); gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, true)
      for (const [i, s] of [map, fx].entries()) { gl.activeTexture(gl.TEXTURE0 + i); gl.bindTexture(gl.TEXTURE_2D, tmp[i]); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, s) }
      gl.bindFramebuffer(gl.FRAMEBUFFER, sum); gl.viewport(0, 0, w, h); gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE); gl.useProgram(pAdd)
      gl.uniform1i(gl.getUniformLocation(pAdd, 'a'), 0); gl.uniform1i(gl.getUniformLocation(pAdd, 'b'), 1); gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4); n++
    },
    end() { gl.bindFramebuffer(gl.FRAMEBUFFER, null); gl.viewport(0, 0, w, h); gl.disable(gl.BLEND); gl.useProgram(pOut); gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, sum.t); gl.uniform1i(gl.getUniformLocation(pOut, 'a'), 0); gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4); gl.finish() },
    off() { cv?.remove() },
  }
})()
