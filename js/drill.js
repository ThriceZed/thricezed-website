/* CCNA practice drill. Subnetting question generator and checker.
   Pure functions at the top so the maths can be tested on its own. */
(function (root) {
  'use strict';

  /* ---------------- address maths ---------------- */
  function ipToInt(ip) {
    var p = ip.trim().split('.');
    return (((+p[0] << 24) >>> 0) + (+p[1] << 16) + (+p[2] << 8) + (+p[3])) >>> 0;
  }
  function intToIp(n) {
    n = n >>> 0;
    return [(n >>> 24) & 255, (n >>> 16) & 255, (n >>> 8) & 255, n & 255].join('.');
  }
  function maskFromCidr(c) { return c === 0 ? 0 : (0xFFFFFFFF << (32 - c)) >>> 0; }
  function cidrFromMask(m) {
    m = m >>> 0;
    var c = 0;
    for (var i = 31; i >= 0; i--) { if (m & (1 << i)) c++; else break; }
    return c;
  }
  function isValidMask(m) { return (((~m >>> 0) + 1) >>> 0 & (~m >>> 0)) === 0; }

  function networkInt(ipInt, c)   { return (ipInt & maskFromCidr(c)) >>> 0; }
  function broadcastInt(ipInt, c) { return (networkInt(ipInt, c) | (~maskFromCidr(c) >>> 0)) >>> 0; }
  function wildcardInt(c)         { return (~maskFromCidr(c)) >>> 0; }

  function usableHosts(c) {
    if (c >= 32) return 1;
    if (c === 31) return 2;              /* RFC 3021 point to point */
    return Math.pow(2, 32 - c) - 2;
  }
  function firstHostInt(ipInt, c) {
    if (c >= 31) return networkInt(ipInt, c);
    return (networkInt(ipInt, c) + 1) >>> 0;
  }
  function lastHostInt(ipInt, c) {
    if (c >= 31) return broadcastInt(ipInt, c);
    return (broadcastInt(ipInt, c) - 1) >>> 0;
  }

  /* ---------------- question bank ---------------- */
  var TYPES = {
    network: {
      topic: 'Subnetting',
      ask: function (q) { return 'Network address of ' + q.ip + '/' + q.c; },
      answer: function (q) { return intToIp(networkInt(ipToInt(q.ip), q.c)); },
      hint: 'AND the address with the mask.',
      kind: 'ip'
    },
    broadcast: {
      topic: 'Subnetting',
      ask: function (q) { return 'Broadcast address of ' + q.ip + '/' + q.c; },
      answer: function (q) { return intToIp(broadcastInt(ipToInt(q.ip), q.c)); },
      hint: 'Network address with every host bit set to 1.',
      kind: 'ip'
    },
    firsthost: {
      topic: 'Subnetting',
      ask: function (q) { return 'First usable host in ' + q.ip + '/' + q.c; },
      answer: function (q) { return intToIp(firstHostInt(ipToInt(q.ip), q.c)); },
      hint: 'One above the network address.',
      kind: 'ip'
    },
    lasthost: {
      topic: 'Subnetting',
      ask: function (q) { return 'Last usable host in ' + q.ip + '/' + q.c; },
      answer: function (q) { return intToIp(lastHostInt(ipToInt(q.ip), q.c)); },
      hint: 'One below the broadcast address.',
      kind: 'ip'
    },
    hosts: {
      topic: 'Subnetting',
      ask: function (q) { return 'Usable hosts in a /' + q.c + ' subnet'; },
      answer: function (q) { return String(usableHosts(q.c)); },
      hint: '2 to the power of the host bits, minus network and broadcast.',
      kind: 'num'
    },
    mask: {
      topic: 'Masks',
      ask: function (q) { return 'Subnet mask for /' + q.c + ' in dotted decimal'; },
      answer: function (q) { return intToIp(maskFromCidr(q.c)); },
      hint: 'Count the network bits from the left.',
      kind: 'ip'
    },
    cidr: {
      topic: 'Masks',
      ask: function (q) { return 'CIDR prefix for mask ' + intToIp(maskFromCidr(q.c)); },
      answer: function (q) { return '/' + q.c; },
      hint: 'How many 1 bits are in the mask.',
      kind: 'cidr'
    },
    wildcard: {
      topic: 'Masks',
      ask: function (q) { return 'Wildcard mask for /' + q.c; },
      answer: function (q) { return intToIp(wildcardInt(q.c)); },
      hint: 'The inverse of the subnet mask.',
      kind: 'ip'
    },
    samenet: {
      topic: 'Subnetting',
      ask: function (q) { return 'Are ' + q.ip + ' and ' + q.ip2 + ' in the same /' + q.c + ' subnet? (yes / no)'; },
      answer: function (q) {
        return networkInt(ipToInt(q.ip), q.c) === networkInt(ipToInt(q.ip2), q.c) ? 'yes' : 'no';
      },
      hint: 'Compare both network addresses.',
      kind: 'yn'
    }
  };

  var ORDER = ['network', 'broadcast', 'firsthost', 'lasthost', 'hosts', 'mask', 'cidr', 'wildcard', 'samenet'];

  function randInt(a, b) { return a + Math.floor(Math.random() * (b - a + 1)); }

  function randomIp() {
    var blocks = [
      function () { return '10.' + randInt(0,255) + '.' + randInt(0,255) + '.' + randInt(1,254); },
      function () { return '172.' + randInt(16,31) + '.' + randInt(0,255) + '.' + randInt(1,254); },
      function () { return '192.168.' + randInt(0,255) + '.' + randInt(1,254); },
      function () { return randInt(1,223) + '.' + randInt(0,255) + '.' + randInt(0,255) + '.' + randInt(1,254); }
    ];
    return blocks[randInt(0, blocks.length - 1)]();
  }

  function makeQuestion(allowed) {
    var pool = (allowed && allowed.length) ? allowed : ORDER;
    var type = pool[randInt(0, pool.length - 1)];
    var c = randInt(8, 30);
    var q = { type: type, ip: randomIp(), c: c };
    if (type === 'samenet') {
      q.ip2 = Math.random() < 0.5
        ? intToIp((ipToInt(q.ip) + randInt(1, 40)) >>> 0)     /* often same net */
        : randomIp();                                         /* often different */
    }
    var T = TYPES[type];
    q.prompt = T.ask(q);
    q.expected = T.answer(q);
    q.hint = T.hint;
    q.kind = T.kind;
    q.topic = T.topic;
    return q;
  }

  function normalise(s) {
    return String(s).trim().toLowerCase().replace(/\s+/g, '');
  }
  function checkAnswer(q, given) {
    var g = normalise(given), e = normalise(q.expected);
    if (q.kind === 'cidr') { g = g.replace(/^\//, ''); e = e.replace(/^\//, ''); }
    if (q.kind === 'num')  { g = g.replace(/,/g, ''); }
    if (q.kind === 'yn')   { g = g === 'y' ? 'yes' : g === 'n' ? 'no' : g; }
    return g === e;
  }

  root.Drill = {
    ipToInt: ipToInt, intToIp: intToIp,
    maskFromCidr: maskFromCidr, cidrFromMask: cidrFromMask, isValidMask: isValidMask,
    networkInt: networkInt, broadcastInt: broadcastInt, wildcardInt: wildcardInt,
    usableHosts: usableHosts, firstHostInt: firstHostInt, lastHostInt: lastHostInt,
    TYPES: TYPES, ORDER: ORDER, makeQuestion: makeQuestion, checkAnswer: checkAnswer
  };
})(window);

/* ---------------- UI ---------------- */
(function () {
  'use strict';
  var D = window.Drill;
  var qEl = document.getElementById('q');
  if (!qEl || !D) return;

  var ansEl = document.getElementById('ans');
  var goEl = document.getElementById('go');
  var revealEl = document.getElementById('reveal');
  var vEl = document.getElementById('verdict');
  var topicsEl = document.getElementById('topics');
  var tStreak = document.getElementById('t-streak');
  var tOk = document.getElementById('t-ok');
  var tN = document.getElementById('t-n');

  var LABELS = {
    network: 'Network', broadcast: 'Broadcast', firsthost: 'First host',
    lasthost: 'Last host', hosts: 'Host count', mask: 'Mask',
    cidr: 'CIDR', wildcard: 'Wildcard', samenet: 'Same subnet'
  };

  var active = D.ORDER.slice();
  var current = null, answered = false;
  var streak = 0, ok = 0, n = 0;

  D.ORDER.forEach(function (t) {
    var b = document.createElement('button');
    b.type = 'button';
    b.textContent = LABELS[t];
    b.setAttribute('aria-pressed', 'true');
    b.addEventListener('click', function () {
      var i = active.indexOf(t);
      if (i >= 0) { if (active.length === 1) return; active.splice(i, 1); }
      else active.push(t);
      b.setAttribute('aria-pressed', active.indexOf(t) >= 0 ? 'true' : 'false');
      next();
    });
    topicsEl.appendChild(b);
  });

  function next() {
    current = D.makeQuestion(active);
    answered = false;
    qEl.innerHTML = current.prompt.replace(
      /((?:\d{1,3}\.){3}\d{1,3}(?:\/\d{1,2})?|\/\d{1,2})/g, '<b>$1</b>');
    ansEl.value = '';
    vEl.innerHTML = '';
    goEl.textContent = 'Check';
    ansEl.focus();
  }

  function submit() {
    if (!current) return;
    if (answered) { next(); return; }

    var given = ansEl.value;
    if (!given.trim()) return;
    answered = true;
    n++;

    if (D.checkAnswer(current, given)) {
      ok++; streak++;
      vEl.innerHTML = '<span class="ok">Correct.</span>';
    } else {
      streak = 0;
      vEl.innerHTML = '<span class="no">Not quite.</span> ' +
        'Answer is <code>' + current.expected + '</code>' +
        '<span class="exp">' + current.hint + '</span>';
    }
    tStreak.textContent = streak; tOk.textContent = ok; tN.textContent = n;
    goEl.textContent = 'Next';
  }

  goEl.addEventListener('click', submit);
  ansEl.addEventListener('keydown', function (e) { if (e.key === 'Enter') { e.preventDefault(); submit(); } });
  revealEl.addEventListener('click', function () {
    if (!current || answered) return;
    answered = true; n++; streak = 0;
    vEl.innerHTML = 'Answer is <code>' + current.expected + '</code>' +
      '<span class="exp">' + current.hint + '</span>';
    tStreak.textContent = streak; tN.textContent = n;
    goEl.textContent = 'Next';
  });

  next();
})();
