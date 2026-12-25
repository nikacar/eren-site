// Redraws the gauges and live readings over the two phone screenshots from one made-up drive, so they move like the app.
// Coordinates are the screenshots' own pixels (540 x 1114). With reduced motion the plain screenshots stay as they are.
(function () {
  var stage = document.querySelector('.stage');
  if (!stage || matchMedia('(prefers-reduced-motion: reduce)').matches) return;
  var NS = 'http://www.w3.org/2000/svg';
  var CYAN = '#22e4f2', AMBER = '#ffca28', GREY = '#9aabb8', TRACK = '#1f3f4c';

  function el(parent, name, attrs, text) {
    var e = document.createElementNS(NS, name);
    for (var k in attrs) e.setAttribute(k, attrs[k]);
    if (text !== undefined) e.textContent = text;
    parent.appendChild(e);
    return e;
  }
  function overlay(phone) {
    var svg = el(phone, 'svg', { viewBox: '0 0 540 1114', 'class': 'live', 'aria-hidden': 'true' });
    el(svg, 'defs', {});
    return svg;
  }
  function label(svg, x, y, size, text, extra) {
    var a = { x: x, y: y, 'font-size': size, 'text-anchor': 'middle', fill: GREY, 'font-weight': 700 };
    for (var k in extra) a[k] = extra[k];
    return el(svg, 'text', a, text);
  }
  // Angles as on the screen: 0 is to the right, growing clockwise. The dials run from 150 to 390.
  function point(cx, cy, r, deg) {
    var a = deg * Math.PI / 180;
    return [(cx + r * Math.cos(a)).toFixed(1), (cy + r * Math.sin(a)).toFixed(1)];
  }
  function arc(cx, cy, r, from, to) {
    if (to < from) { var t = from; from = to; to = t; }
    if (to - from < .1) to = from + .1;
    return 'M' + point(cx, cy, r, from) + 'A' + r + ' ' + r + ' 0 ' + (to - from > 180 ? 1 : 0) + ' 1 ' + point(cx, cy, r, to);
  }

  var gaugeCount = 0;
  function gauge(svg, o) {
    var big = o.r > 150, cx = o.cx, cy = o.cy, r = o.r, w = big ? 26 : 17;
    var id = 'g' + (gaugeCount++);
    var defs = svg.firstChild;
    var glow = el(defs, 'radialGradient', { id: id + 'bg' });
    el(glow, 'stop', { offset: '0', 'stop-color': '#0a191f' });
    el(glow, 'stop', { offset: '1', 'stop-color': '#05080f' });
    var clip = el(defs, 'clipPath', { id: id + 'clip' });
    el(clip, 'rect', { x: 0, y: 0, width: 540, height: cy + (big ? 136 : 68) });
    el(svg, 'circle', { cx: cx, cy: cy, r: big ? 238 : 115, fill: 'url(#' + id + 'bg)', 'clip-path': 'url(#' + id + 'clip)' });
    el(svg, 'path', { d: arc(cx, cy, r, 150, 390), fill: 'none', stroke: TRACK, 'stroke-width': w, 'stroke-linecap': 'round' });
    for (var i = 0; i <= 12; i++) {
      var major = i % 3 === 0, deg = 150 + i * 20;
      var a = point(cx, cy, big ? (major ? 156 : 168) : (major ? 63 : 72), deg), b = point(cx, cy, big ? (major ? 185 : 182) : 80, deg);
      el(svg, 'line', { x1: a[0], y1: a[1], x2: b[0], y2: b[1], stroke: '#52626c', 'stroke-width': big ? 3 : 2, 'stroke-linecap': 'round' });
    }
    var halo = el(svg, 'path', { fill: 'none', stroke: o.color, 'stroke-width': w * 1.55, 'stroke-linecap': 'round', opacity: .22 });
    var bar = el(svg, 'path', { fill: 'none', stroke: o.color, 'stroke-width': w, 'stroke-linecap': 'round' });
    var needle = el(svg, 'g', {});
    var tip = big ? 196 : 89, root = big ? 0 : 48; // the small dials keep their needle clear of the number
    el(needle, 'line', { x1: cx + root, y1: cy, x2: cx + tip, y2: cy, stroke: '#ff2d46', 'stroke-width': big ? 13 : 9, 'stroke-linecap': 'round', opacity: .22 });
    el(needle, 'line', { x1: cx + root, y1: cy, x2: cx + tip, y2: cy, stroke: '#ff3348', 'stroke-width': big ? 6 : 4, 'stroke-linecap': 'round' });
    if (o.title) label(svg, cx, o.title, 19, o.name);
    var value = label(svg, cx, o.valueY, o.size, '', {
      fill: o.color === AMBER ? AMBER : '#f3f7fa', 'font-weight': 900, 'font-style': 'italic',
      stroke: '#05080f', 'stroke-width': 6, 'paint-order': 'stroke'
    });
    label(svg, cx, o.unitY, big ? 23 : 23, o.unit);
    return function (v, redrawText) {
      var frac = Math.max(0, Math.min(1, (v - o.min) / (o.max - o.min)));
      var at = 150 + frac * 240;
      var d = arc(cx, cy, r, o.fromMiddle ? 270 : 150, at);
      bar.setAttribute('d', d);
      halo.setAttribute('d', d);
      needle.setAttribute('transform', 'rotate(' + at.toFixed(2) + ' ' + cx + ' ' + cy + ')');
      if (redrawText) value.textContent = o.text(v);
    };
  }

  function tile(svg, col, row, o) {
    var x = 18 + col * 172, y = row ? 557 : 446, id = 't' + col + row;
    var fill = el(svg.firstChild, 'linearGradient', { id: id, x1: 0, y1: 0, x2: 1, y2: 1 });
    el(fill, 'stop', { offset: '0', 'stop-color': '#0b1a26' });
    el(fill, 'stop', { offset: '1', 'stop-color': '#113847' });
    var shade = el(svg.firstChild, 'linearGradient', { id: id + 's', x1: 0, y1: 0, x2: 0, y2: 1 });
    el(shade, 'stop', { offset: '0', 'stop-color': CYAN, 'stop-opacity': .18 });
    el(shade, 'stop', { offset: '1', 'stop-color': CYAN, 'stop-opacity': 0 });
    el(svg, 'rect', { x: x - 1, y: y - 1, width: 163, height: 102, rx: 17, fill: '#05080f' });
    el(svg, 'rect', { x: x, y: y, width: 161, height: 100, rx: 16, fill: 'url(#' + id + ')', stroke: '#285360', 'stroke-width': 2 });
    var text = el(svg, 'text', { x: x + 80, y: y + (row ? 38 : 34), 'font-size': 26, 'text-anchor': 'middle', fill: '#f3f7fa', 'font-weight': 700 });
    var number = el(text, 'tspan', {});
    if (o.unit) el(text, 'tspan', { 'font-size': 16, 'font-weight': 500, dy: -7, dx: 4 }, o.unit);
    label(svg, x + 80, y + (row ? 59 : 58), 16, o.name, { 'font-weight': 400 });
    var area = el(svg, 'path', { fill: 'url(#' + id + 's)' });
    var line = el(svg, 'path', { fill: 'none', stroke: CYAN, 'stroke-width': 2, 'stroke-linejoin': 'round', 'stroke-linecap': 'round' });
    var history = [];
    var left = x + 9, width = 143, low = y + 90, high = y + 63;
    function draw() {
      var d = history.map(function (v, i) {
        var h = o.flat ? y + 79.5 : low - Math.max(0, Math.min(1, (v - o.min) / (o.max - o.min))) * (low - high);
        return (i ? 'L' : 'M') + (left + i * width / (history.length - 1)).toFixed(1) + ' ' + h.toFixed(1);
      }).join('');
      var base = o.flat ? y + 94 : y + 94;
      line.setAttribute('d', d);
      area.setAttribute('d', d + 'L' + (left + width) + ' ' + base + 'L' + left + ' ' + base + 'Z');
    }
    return {
      fill: function (values) { history = values; draw(); },
      push: function (v) { history.push(v); history.shift(); draw(); number.textContent = o.text(v); },
      show: function (v) { number.textContent = o.text(v); }
    };
  }

  // The drive: speed eases between these points, and everything else follows from it. It starts where the screenshots are.
  var ROUTE = [[0, 45], [4, 52], [7, 53], [11, 38], [14, 31], [17, 33], [22, 47], [26, 58], [30, 60], [34, 49], [38, 45]];
  var LOOP = ROUTE[ROUTE.length - 1][0];
  function speedAt(t) {
    t = ((t % LOOP) + LOOP) % LOOP;
    for (var i = 1; i < ROUTE.length; i++) {
      var a = ROUTE[i - 1], b = ROUTE[i];
      if (t <= b[0]) return a[1] + (b[1] - a[1]) * (1 - Math.cos(Math.PI * (t - a[0]) / (b[0] - a[0]))) / 2;
    }
    return ROUTE[0][1];
  }
  function drive(t) {
    var speed = speedAt(t), pull = speed - speedAt(t - .6);
    var gear = speed < 37 ? 40 : speed < 49 ? 28 : 25.5; // rpm per mph, stepping down as it shifts up
    return {
      speed: speed,
      rpm: Math.max(850, speed * gear + pull * 160 + 9 + 22 * Math.sin(t * 7.3)),
      throttle: Math.max(4, Math.min(62, 15 + pull * 9 + speed * .1 + .6 * Math.sin(t * 5))),
      coolant: 208 + 1.6 * Math.sin(t / 9),
      volts: 13.9 + .09 * Math.sin(t * 1.7) * Math.sin(t / 3),
      trim: 11.8 + .7 * Math.sin(t / 4)
    };
  }

  var front = overlay(stage.querySelector('.device.a'));
  var back = overlay(stage.querySelector('.device.b'));
  var whole = function (v) { return String(Math.round(v)); };
  var one = function (v) { return v.toFixed(1); };

  var dials = {
    speed: gauge(front, { cx: 270, cy: 378, r: 216, min: 0, max: 100, color: CYAN, name: 'SPEED', title: 254, valueY: 376, size: 122, unit: 'mph', unitY: 427, text: whole }),
    rpm: gauge(front, { cx: 141, cy: 636, r: 102, min: 0, max: 7000, color: CYAN, valueY: 630, size: 45, unit: 'RPM', unitY: 665, text: function (v) { return Math.round(v).toLocaleString('en-US'); } }),
    coolant: gauge(front, { cx: 400, cy: 636, r: 102, min: 100, max: 260, color: CYAN, valueY: 637, size: 66, unit: '\u00b0F', unitY: 677, text: whole }),
    trim: gauge(front, { cx: 141, cy: 879, r: 102, min: -25, max: 25, color: AMBER, fromMiddle: true, valueY: 881, size: 66, unit: '%', unitY: 921, text: one }),
    volts: gauge(front, { cx: 400, cy: 879, r: 102, min: 8, max: 17, color: CYAN, valueY: 881, size: 66, unit: 'V \u00b7 Normal', unitY: 921, text: one })
  };
  var tiles = {
    rpm: tile(back, 0, 0, { name: 'RPM', min: 800, max: 2100, text: whole }),
    speed: tile(back, 1, 0, { name: 'SPEED', unit: 'mph', min: 25, max: 65, text: whole }),
    throttle: tile(back, 2, 0, { name: 'THROTTLE', unit: '%', min: 8, max: 45, text: one }),
    coolant: tile(back, 0, 1, { name: 'COOLANT', unit: '\u00b0F', flat: true, text: whole }),
    volts: tile(back, 1, 1, { name: 'VOLTS', unit: 'V', flat: true, text: function (v) { return v.toFixed(2); } }),
    trim: tile(back, 2, 1, { name: 'LTFT B1', unit: '%', flat: true, text: one })
  };

  var STEP = .25; // seconds between readings on the small charts
  var time = 0, shown = drive(0);
  for (var key in tiles) {
    var past = [];
    for (var i = 39; i >= 0; i--) past.push(drive(-i * STEP)[key]);
    tiles[key].fill(past);
    tiles[key].show(shown[key]);
  }
  for (var d in dials) dials[d](shown[d], true);

  var visible = true, last = null, sinceText = 0, sinceReading = 0;
  function frame(now) {
    if (!visible) { last = null; return; }
    var dt = last === null ? 0 : Math.min(.1, (now - last) / 1000);
    last = now;
    time += dt; sinceText += dt; sinceReading += dt;
    var real = drive(time);
    var text = sinceText >= .2;
    if (text) sinceText = 0;
    for (var k in dials) {
      shown[k] += (real[k] - shown[k]) * Math.min(1, dt * 8);
      dials[k](shown[k], text);
    }
    if (sinceReading >= STEP) {
      sinceReading = 0;
      for (var n in tiles) tiles[n].push(real[n]);
    }
    requestAnimationFrame(frame);
  }
  if ('IntersectionObserver' in window) {
    new IntersectionObserver(function (hits) {
      var was = visible;
      visible = hits[hits.length - 1].isIntersecting;
      if (visible && !was) requestAnimationFrame(frame);
    }).observe(stage);
  }
  requestAnimationFrame(frame);
})();
