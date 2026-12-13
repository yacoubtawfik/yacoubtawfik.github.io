// Photo album: tap a photo to see it bigger (Sam, 13 Dec, after the memorial).
// Close with the X, the Escape key or the phone's Back. Move with the arrows, a swipe or the arrow keys.
// Pinch-zoom is the browser's own. Long-press, drag and right-click to save stay off, as Sam asked earlier.
(function () {
  var grid = document.querySelector(".album-grid");
  var viewer = document.querySelector(".viewer");
  if (!grid || !viewer) return;
  var tiles = Array.prototype.slice.call(grid.querySelectorAll(".tile"));
  var img = viewer.querySelector(".viewer-img");
  var stage = viewer.querySelector(".viewer-stage");
  var count = viewer.querySelector(".viewer-count");
  var closeBtn = viewer.querySelector(".viewer-close");
  var prevBtn = viewer.querySelector(".viewer-prev");
  var nextBtn = viewer.querySelector(".viewer-next");
  var rtl = document.documentElement.dir === "rtl";
  var total = viewer.getAttribute("data-total");
  var current = -1;
  var pushed = false;
  var root = document.documentElement;

  function preload(i) {
    if (i >= 0 && i < tiles.length) new Image().src = tiles[i].getAttribute("data-full");
  }

  function show(i) {
    if (i < 0 || i >= tiles.length) return;
    current = i;
    var tile = tiles[i];
    var thumb = tile.querySelector("img");
    var full = tile.getAttribute("data-full");
    img.alt = thumb.alt;
    img.src = thumb.currentSrc || thumb.src;  // already loaded, so it shows at once
    var big = new Image();
    big.onload = function () { if (current === i) img.src = full; };
    big.src = full;
    count.textContent = tile.getAttribute("data-num") + " / " + total;
    prevBtn.disabled = i === 0;
    nextBtn.disabled = i === tiles.length - 1;
    preload(i + 1);
    preload(i - 1);
  }

  function open(i) {
    show(i);
    viewer.hidden = false;
    root.classList.add("viewing");
    if (!pushed) {
      history.pushState({ albumPhoto: true }, "");
      pushed = true;
    }
    closeBtn.focus();
  }

  function hide() {
    if (viewer.hidden) return;
    viewer.hidden = true;
    root.classList.remove("viewing");
    img.removeAttribute("src");
    if (tiles[current]) tiles[current].focus({ preventScroll: true });
  }

  function close() {
    if (pushed) history.back();  // the popstate below hides it
    else hide();
  }

  window.addEventListener("popstate", function () {
    pushed = false;
    hide();
  });

  grid.addEventListener("click", function (e) {
    var tile = e.target.closest(".tile");
    if (tile) open(tiles.indexOf(tile));
  });
  closeBtn.addEventListener("click", close);
  prevBtn.addEventListener("click", function () { show(current - 1); });
  nextBtn.addEventListener("click", function () { show(current + 1); });

  document.addEventListener("keydown", function (e) {
    if (viewer.hidden) return;
    if (e.key === "Escape") { e.preventDefault(); close(); }
    else if (e.key === "ArrowRight") { e.preventDefault(); show(rtl ? current - 1 : current + 1); }
    else if (e.key === "ArrowLeft") { e.preventDefault(); show(rtl ? current + 1 : current - 1); }
  });

  // One-finger swipe to the next or previous photo, but not while the page is pinch-zoomed
  // (then a finger drag moves around the zoomed photo instead).
  var startX = null, startY = null, multi = false;
  stage.addEventListener("touchstart", function (e) {
    multi = e.touches.length > 1;
    if (!multi) { startX = e.touches[0].clientX; startY = e.touches[0].clientY; }
  }, { passive: true });
  stage.addEventListener("touchmove", function (e) {
    if (e.touches.length > 1) multi = true;
  }, { passive: true });
  stage.addEventListener("touchend", function (e) {
    if (e.touches.length) return;  // other fingers are still down
    var wasMulti = multi;
    multi = false;
    if (wasMulti || startX === null) { startX = null; return; }
    var zoomed = window.visualViewport && window.visualViewport.scale > 1.05;
    var dx = e.changedTouches[0].clientX - startX;
    var dy = e.changedTouches[0].clientY - startY;
    startX = null;
    if (zoomed || Math.abs(dx) < 50 || Math.abs(dx) < Math.abs(dy) * 1.5) return;
    var forward = rtl ? dx > 0 : dx < 0;
    show(forward ? current + 1 : current - 1);
  }, { passive: true });

  // No saving: right-click, long-press and drag stay blocked on the photos.
  var stop = function (e) { e.preventDefault(); };
  grid.addEventListener("contextmenu", stop);
  grid.addEventListener("dragstart", stop);
  viewer.addEventListener("contextmenu", stop);
  viewer.addEventListener("dragstart", stop);
})();
