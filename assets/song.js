(function () {
  var video = document.querySelector('video[data-lang]');
  if (!video || !window.fetch) return;
  var lang = video.getAttribute('data-lang');
  var api = 'https://b.jw-cdn.org/apis/pub-media/GETPUBMEDIALINKS?pub=sjjm&track=151&fileformat=MP4&output=json&alllangs=0&langwritten=' + lang;
  fetch(api).then(function (r) { return r.ok ? r.json() : null; }).then(function (d) {
    if (!d || !d.files || !d.files[lang] || !d.files[lang].MP4) return;
    var list = d.files[lang].MP4;
    var pick = list.filter(function (f) { return f.label === '480p'; })[0] || list[list.length - 1];
    var url = pick && pick.file && pick.file.url;
    var current = video.querySelector('source').getAttribute('src');
    if (url && url !== current && video.paused && video.currentTime === 0) {
      video.querySelector('source').setAttribute('src', url);
      video.load();
    }
  }).catch(function () {});
})();
