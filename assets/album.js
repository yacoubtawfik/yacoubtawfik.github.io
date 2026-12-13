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

// Music on the album page (Sam, 13 Dec): Schumann, "Träumerei" (Musopen, public domain), on a loop.
// Phones and most browsers only allow sound after the visitor touches the page, so it starts on the
// first tap anywhere (for example opening a photo), or at once where the browser allows it.
// Play/pause and stop sit above "Yacoub Tawfik"; the speaker button in the photo viewer pauses it too.
// If the visitor pauses or stops it, it stays off for the rest of the visit (English and Arabic pages).
// It pauses while the page is hidden (another app, or the phone locked) and carries on when they come back.
(function () {
  var box = document.querySelector(".music");
  var audio = box && box.querySelector(".music-audio");
  if (!audio) return;
  var playBtn = box.querySelector(".music-play");
  var stopBtn = box.querySelector(".music-stop");
  var viewBtn = document.querySelector(".viewer-music");
  var KEY = "albumMusic";
  var saved = {};
  try { saved = JSON.parse(sessionStorage.getItem(KEY)) || {}; } catch (e) {}
  var stopped = saved.state === "stopped";
  var off = stopped || saved.state === "paused";  // the visitor turned it off this visit
  var hiddenPause = false;

  if (saved.t && !stopped) {
    audio.addEventListener("loadedmetadata", function () {
      if (saved.t < audio.duration) audio.currentTime = saved.t;
    }, { once: true });
  }

  function render() {
    var playing = !audio.paused;
    var label = playing ? box.getAttribute("data-pause") : box.getAttribute("data-play");
    box.classList.toggle("is-playing", playing);
    playBtn.setAttribute("aria-label", label);
    if (viewBtn) {
      viewBtn.classList.toggle("is-playing", playing);
      viewBtn.setAttribute("aria-label", label);
    }
  }

  function save() {
    var state = (!audio.paused || hiddenPause) ? "playing" : stopped ? "stopped" : off ? "paused" : "";
    try { sessionStorage.setItem(KEY, JSON.stringify({ state: state, t: stopped ? 0 : audio.currentTime })); } catch (e) {}
  }

  // Start on the first tap or key press anywhere, except on the music buttons (they do their own thing)
  // and on links (Back, English/Arabic), which leave the page.
  var firstEvents = ["pointerdown", "touchend", "click", "keydown"];
  function onFirst(e) {
    if (off || !audio.paused) return;
    if (e.target && e.target.closest && e.target.closest(".music, .viewer-music, a")) return;
    play();
  }
  function listen() {
    firstEvents.forEach(function (t) { document.addEventListener(t, onFirst, true); });
  }

  function play() {
    var p = audio.play();
    if (p && p.catch) p.catch(function () { if (!off) listen(); });  // not allowed yet: wait for a tap
  }

  function stopListening() {
    firstEvents.forEach(function (t) { document.removeEventListener(t, onFirst, true); });
  }

  audio.addEventListener("play", function () { stopListening(); render(); });
  audio.addEventListener("pause", render);

  function toggle() {
    if (audio.paused) { off = false; stopped = false; play(); }
    else { off = true; audio.pause(); }
    save();
  }
  playBtn.addEventListener("click", toggle);
  if (viewBtn) viewBtn.addEventListener("click", toggle);
  stopBtn.addEventListener("click", function () {
    off = true;
    stopped = true;
    audio.pause();
    if (audio.readyState) audio.currentTime = 0;
    save();
    render();
  });

  document.addEventListener("visibilitychange", function () {
    if (document.hidden) {
      if (!audio.paused) { hiddenPause = true; audio.pause(); }
    } else if (hiddenPause) {
      hiddenPause = false;
      play();
    }
  });
  window.addEventListener("pagehide", save);
  window.addEventListener("pageshow", render);

  if ("mediaSession" in navigator && window.MediaMetadata) {
    navigator.mediaSession.metadata = new MediaMetadata({
      title: "Träumerei", artist: "Robert Schumann", album: box.getAttribute("data-album")
    });
  }

  render();
  if (!off) {
    listen();
    play();  // works straight away only where the browser allows sound without a tap
  }
})();
