/*! AirScope India AQI widget. Data: CPCB. https://airscope.online/embed */
(function () {
  var ORIGIN = 'https://airscope.online';
  var KINDS = { city: 1, station: 1, place: 1 };
  var scripts = document.querySelectorAll('script[data-airscope]');
  for (var i = 0; i < scripts.length; i++) {
    var el = scripts[i];
    if (el.getAttribute('data-airscope-done')) continue;
    el.setAttribute('data-airscope-done', '1');
    var kind = el.getAttribute('data-kind') || 'city';
    var id = el.getAttribute('data-id') || 'delhi';
    if (!KINDS[kind] || !/^[a-z0-9-]+$/.test(id)) continue;
    var theme = el.getAttribute('data-theme') === 'light' ? 'light' : 'dark';
    var width = el.getAttribute('data-width') || '320';
    var height = el.getAttribute('data-height') || '150';
    var label = el.getAttribute('data-label') || 'Live AQI data by AirScope India';

    var box = document.createElement('div');
    box.style.cssText = 'max-width:100%;width:' + (/^\d+$/.test(width) ? width + 'px' : '100%');

    var frame = document.createElement('iframe');
    frame.src = ORIGIN + '/embed/' + kind + '/' + id + '#' + theme;
    frame.title = 'Air quality index widget';
    frame.loading = 'lazy';
    frame.style.cssText = 'border:0;width:100%;height:' + (/^\d+$/.test(height) ? height : '150') + 'px;display:block';
    frame.setAttribute('referrerpolicy', 'origin');

    var credit = document.createElement('a');
    credit.href = ORIGIN + '/' + (kind === 'city' ? id : '');
    credit.target = '_blank';
    credit.rel = 'noopener';
    credit.textContent = label;
    credit.style.cssText = 'display:block;font:11px system-ui,sans-serif;margin-top:4px;color:#64748b;text-decoration:underline';

    box.appendChild(frame);
    box.appendChild(credit);
    el.parentNode.insertBefore(box, el);
  }
})();
