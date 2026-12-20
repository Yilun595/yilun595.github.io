// View-only, one-slide-at-a-time viewer used by _layouts/slides.html
// Slides are pre-rendered WebP images (see _scripts/render_portfolio.py); no PDF is served.
(function () {
  var byId = function (id) { return document.getElementById(id); };
  var stage = byId("sv-stage");
  var count = parseInt(stage.dataset.slides, 10);
  var ratio = stage.dataset.width / stage.dataset.height;
  var PAD = 12;
  var current = 0;
  var zoom = 1;
  var imgs = [];

  // Deterrents: no context menu, no save/print shortcuts, no drag-out
  document.addEventListener("contextmenu", function (e) { e.preventDefault(); });
  document.addEventListener("dragstart", function (e) { e.preventDefault(); });

  for (var n = 1; n <= count; n++) {
    var img = document.createElement("img");
    img.alt = "Slide " + n;
    img.draggable = false;
    stage.appendChild(img);
    imgs.push(img);
  }

  var load = function (i) {
    var img = imgs[i];
    if (!img || img.src) return;
    var stem = stage.dataset.base + "p" + (i < 9 ? "0" : "") + (i + 1);
    img.srcset = stem + "-1600.webp 1600w, " + stem + "-3000.webp 3000w";
    img.src = stem + "-1600.webp";
  };

  // Fit the whole slide in the stage, times the zoom factor, keeping the view centre
  var layout = function () {
    var w = stage.offsetWidth;
    var h = stage.offsetHeight;
    var cx = (stage.scrollLeft + w / 2) / Math.max(stage.scrollWidth, w);
    var cy = (stage.scrollTop + h / 2) / Math.max(stage.scrollHeight, h);
    var pad = window.matchMedia("(max-width: 800px)").matches ? 0 : PAD;
    var width = Math.max(100, Math.floor(Math.min(w - 2 * pad, (h - 2 * pad) * ratio) * zoom));
    stage.classList.toggle("sv-zoomed", zoom > 1);
    imgs.forEach(function (img) {
      img.style.width = width + "px";
      img.sizes = width + "px";
    });
    stage.scrollLeft = cx * stage.scrollWidth - w / 2;
    stage.scrollTop = cy * stage.scrollHeight - h / 2;
  };

  var show = function (i) {
    i = Math.max(0, Math.min(count - 1, i));
    imgs[current].classList.remove("sv-current");
    current = i;
    imgs[i].classList.add("sv-current");
    [i, i + 1, i - 1].forEach(load);
    byId("sv-page").textContent = (i + 1) + " / " + count;
    byId("sv-prev").disabled = i === 0;
    byId("sv-next").disabled = i === count - 1;
  };

  var setZoom = function (z) {
    zoom = Math.max(0.4, Math.min(5, z));
    if (Math.abs(zoom - 1) < 0.01) zoom = 1;
    layout();
  };

  layout();
  show(0);

  byId("sv-prev").addEventListener("click", function () { show(current - 1); });
  byId("sv-next").addEventListener("click", function () { show(current + 1); });
  byId("sv-zoom-in").addEventListener("click", function () { setZoom(zoom * 1.25); });
  byId("sv-zoom-out").addEventListener("click", function () { setZoom(zoom / 1.25); });
  byId("sv-fit").addEventListener("click", function () { setZoom(1); });

  document.addEventListener("keydown", function (e) {
    if (e.ctrlKey || e.metaKey) {
      if (["s", "p"].indexOf(e.key.toLowerCase()) !== -1) e.preventDefault();
      return;
    }
    if (e.altKey) return;
    var target;
    if (e.key === "ArrowRight" || e.key === "PageDown") target = current + 1;
    else if (e.key === "ArrowLeft" || e.key === "PageUp") target = current - 1;
    else if (e.key === "Home") target = 0;
    else if (e.key === "End") target = count - 1;
    else if (e.key === " " && !e.target.closest("button, a, input")) target = current + (e.shiftKey ? -1 : 1);
    else return;
    e.preventDefault();
    show(target);
  });

  // Swipe between slides; when zoomed in, a drag pans the slide instead
  var start = null;
  stage.addEventListener("touchstart", function (e) {
    var pinched = window.visualViewport && window.visualViewport.scale > 1.01;
    start = e.touches.length === 1 && zoom <= 1 && !pinched
      ? { x: e.touches[0].clientX, y: e.touches[0].clientY } : null;
  }, { passive: true });
  stage.addEventListener("touchend", function (e) {
    if (!start) return;
    var dx = e.changedTouches[0].clientX - start.x;
    var dy = e.changedTouches[0].clientY - start.y;
    start = null;
    if (Math.abs(dx) > 40 && Math.abs(dx) > 1.5 * Math.abs(dy)) show(current + (dx < 0 ? 1 : -1));
  }, { passive: true });

  window.addEventListener("resize", layout);

  // Full screen on the toolbar + stage; hidden where unsupported (e.g. iPhone Safari)
  var wrap = document.querySelector(".sv-wrap");
  var fsButton = byId("sv-fullscreen");
  var fsElement = function () { return document.fullscreenElement || document.webkitFullscreenElement; };
  if (document.fullscreenEnabled || document.webkitFullscreenEnabled) {
    fsButton.hidden = false;
    byId("sv-fs-sep").hidden = false;
    fsButton.addEventListener("click", function () {
      if (fsElement()) (document.exitFullscreen || document.webkitExitFullscreen).call(document);
      else (wrap.requestFullscreen || wrap.webkitRequestFullscreen).call(wrap);
    });
    var onFsChange = function () {
      fsButton.innerHTML = fsElement() ? "&#x2715;<span class=\"sv-fs-text\"> Exit full screen</span>" : "&#x26F6;<span class=\"sv-fs-text\"> Full screen</span>";
      setTimeout(layout, 100); // wait for the new size to settle
    };
    document.addEventListener("fullscreenchange", onFsChange);
    document.addEventListener("webkitfullscreenchange", onFsChange);
  }
})();
