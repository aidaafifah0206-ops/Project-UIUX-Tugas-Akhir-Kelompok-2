// Pengalihan otomatis untuk halaman redirect (root index.html & pages/auth/*.html)
(function () {
  var target =
    document.body && document.body.dataset && document.body.dataset.redirectUrl;
  if (target) {
    location.replace(target);
  }
})();
