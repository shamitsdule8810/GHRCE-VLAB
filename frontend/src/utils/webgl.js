// Detects whether the browser/device can actually create a WebGL context.
// Some machines have hardware acceleration disabled, or run out of
// available WebGL contexts if too many canvases stay mounted — in both
// cases trying to force a Canvas would throw and crash the page.
export function isWebGLAvailable() {
  try {
    const canvas = document.createElement('canvas');
    return !!(
      window.WebGLRenderingContext &&
      (canvas.getContext('webgl') || canvas.getContext('experimental-webgl'))
    );
  } catch (e) {
    return false;
  }
}