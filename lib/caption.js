// Classic script: link caption.css, then call window.applyCaption(root) once, before building the shot.
(() => {
  /** Hides the caption (both lines and the shade behind them) when the composition variable `caption` is false. Labels in the drawing stay. */
  function applyCaption(root) {
    root.classList.toggle("no-caption", window.__hyperframes.getVariables().caption === false);
  }

  window.applyCaption = applyCaption;
})();
