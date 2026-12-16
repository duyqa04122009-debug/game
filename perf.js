(function () {
  'use strict';
  var Perf = { info: null };
  window.Perf = Perf;

  // Đọc tên chip đồ họa (GPU) của máy
  function gpuName() {
    try {
      var c = document.createElement('canvas');
      var gl = c.getContext('webgl') || c.getContext('experimental-webgl');
      if (!gl) return '';
      var e = gl.getExtension('WEBGL_debug_renderer_info');
      var n = e ? gl.getParameter(e.UNMASKED_RENDERER_WEBGL) : gl.getParameter(gl.RENDERER);
      var lose = gl.getExtension('WEBGL_lose_context');
      if (lose) lose.loseContext();
      return String(n || '');
    } catch (err) { return ''; }
  }

  // Chấm điểm máy: 3 trở lên = Cao, 1-2 = Vừa, 0 trở xuống = Thấp
  Perf.detect = function () {
    var gpu = gpuName();
    var cores = navigator.hardwareConcurrency || 4;
    var mem = navigator.deviceMemory || 0;
    var s = 3;
    if (/Mali-4|Mali-T|Mali-G(31|51|52)|PowerVR|SGX|Vivante|SwiftShader|llvmpipe|Software|Adreno.{0,8}(2\d\d|3\d\d|4\d\d|5[0-4]\d|61[0-6])\b/i.test(gpu)) s -= 2;
    else if (/Mali-G(57|68|72)|Adreno.{0,8}6(1[7-9]|2[0-4])\b/i.test(gpu)) s -= 1;
    if (mem && mem <= 2) s -= 2; else if (mem && mem <= 4) s -= 1;
    if (cores <= 2) s -= 2; else if (cores <= 4) s -= 1;
    var level = s >= 3 ? 'high' : (s >= 1 ? 'med' : 'low');
    Perf.info = { level: level, score: s, gpu: gpu, cores: cores, mem: mem };
    return Perf.info;
  };
})();
