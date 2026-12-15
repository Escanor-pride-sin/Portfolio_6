/* Flipkart projects — ADD YOUR PROJECTS HERE. Nothing else needs editing.
   Each entry:
   { title: 'Project name', href: 'https://link-to-project', img: 'Image/your-picture.png',
     desc: 'What you built and the result (use 1–2 sentences).', tags: ['Looker Studio', 'App Script'] }
   img and tags are optional. Put the picture inside the Image folder. */
window.FLIPKART = [
];

window.renderFlipkart = function (root) {
  var box = (root || document).querySelector('#flipkart-list');
  if (!box) return;
  var esc = function (s) { return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); };
  var list = window.FLIPKART || [];
  if (!list.length) {
    box.innerHTML = '<div class="card fk-empty reveal"><i class="fas fa-box-open" aria-hidden="true"></i><div><h3>Projects coming soon</h3><p class="muted">Flipkart projects will appear here.</p></div></div>';
    return;
  }
  box.innerHTML = list.map(function (x) {
    var href = esc(x.href || '#'), t = esc(x.title);
    var thumb = x.img ? '<a class="thumb" href="' + href + '" target="_blank" rel="noopener" tabindex="-1" aria-hidden="true"><img src="' + esc(encodeURI(x.img)) + '" alt="' + t + '" decoding="async"></a>' : '';
    var tags = (x.tags && x.tags.length) ? '<div class="tags">' + x.tags.map(function (g) { return '<span class="tag">' + esc(g) + '</span>'; }).join('') + '</div>' : '';
    return '<article class="card pcard reveal">' + thumb +
      '<div class="meta"><h3><a href="' + href + '" target="_blank" rel="noopener">' + t + '</a></h3><button class="btn-info" type="button" aria-expanded="false">View Info</button></div>' +
      '<div class="info" hidden><h4>' + t + '</h4><p>' + esc(x.desc) + '</p>' + tags + '<button class="btn-close" type="button">Close</button></div></article>';
  }).join('');
};
window.renderFlipkart(document);
