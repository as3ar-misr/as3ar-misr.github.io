// Tiny enhancement: refresh the dollar and euro market numbers from the same
// named source the page already credits (ExchangeRate-API, open access).
// If the request fails nothing changes: the baked price and its read-time stay.
(function () {
  var fx = document.querySelectorAll('[data-fx]');
  if (!fx.length || !window.fetch) return;
  var fmt = new Intl.NumberFormat('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
  var seen = {};
  fx.forEach(function (el) { seen[el.getAttribute('data-fx')] = true; });
  Object.keys(seen).forEach(function (base) {
    fetch('https://open.er-api.com/v6/latest/' + base, { cache: 'no-store' })
      .then(function (r) { return r.json(); })
      .then(function (j) {
        if (!j || j.result !== 'success' || !j.rates || !j.rates.EGP) return;
        var v = j.rates.EGP;
        document.querySelectorAll('[data-fx="' + base + '"]').forEach(function (el) {
          el.textContent = fmt.format(v);
        });
        var t = document.querySelectorAll('[data-fx-time="' + base + '"]');
        t.forEach(function (el) {
          var d = new Date(j.time_last_update_unix * 1000);
          el.textContent = d.toLocaleString('ar-EG-u-nu-latn', { timeZone: 'Africa/Cairo', dateStyle: 'short', timeStyle: 'short' });
        });
        document.querySelectorAll('[data-fx-badge="' + base + '"]').forEach(function (el) {
          el.className = 'badge live';
          el.innerHTML = '<i></i>مباشر الآن';
        });
      })
      .catch(function () { /* keep the server-rendered value */ });
  });
})();
