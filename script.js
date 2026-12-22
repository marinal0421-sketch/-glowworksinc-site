/* Glow Works Inc. — navigation, seasonal content, reel, inquiry form. */
(function () {
  'use strict';

  /* Optional: paste a form endpoint that accepts JSON (e.g. Formspree) and the form
     submits directly. While empty, the form opens a pre-filled email instead. */
  var FORM_ENDPOINT = '';
  var INBOX = 'partnerships@glowworksinc.com';

  /* Mobile navigation */
  var toggle = document.querySelector('.nav-toggle');
  var links = document.getElementById('nav-links');
  function setNav(open) {
    links.classList.toggle('open', open);
    toggle.setAttribute('aria-expanded', String(open));
    toggle.textContent = open ? 'Close' : 'Menu';
  }
  toggle.addEventListener('click', function () { setNav(!links.classList.contains('open')); });
  links.addEventListener('click', function (e) { if (e.target.closest('a')) setNav(false); });
  document.addEventListener('keydown', function (e) { if (e.key === 'Escape') setNav(false); });

  /* Seasonal content, by Los Angeles date. data-until: last day shown. data-from: first day shown. */
  var today = new Intl.DateTimeFormat('en-CA', { timeZone: 'America/Los_Angeles', year: 'numeric', month: '2-digit', day: '2-digit' }).format(new Date());
  document.querySelectorAll('[data-until]').forEach(function (el) { if (today > el.dataset.until) el.hidden = true; });
  document.querySelectorAll('[data-from]').forEach(function (el) { if (today >= el.dataset.from) el.hidden = false; });

  /* Reel: loads and plays only when on screen; respects reduced motion */
  var reel = document.querySelector('.g-reel video');
  if (reel) {
    var btn = document.querySelector('.reel-btn');
    var userPaused = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    var label = function () { btn.textContent = reel.paused ? 'Play video' : 'Pause video'; };
    var play = function () { var p = reel.play(); if (p) p.catch(function () {}); };
    reel.addEventListener('play', label); reel.addEventListener('pause', label);
    btn.addEventListener('click', function () { userPaused = !reel.paused; if (reel.paused) play(); else reel.pause(); });
    new IntersectionObserver(function (en) {
      if (en[0].isIntersecting) { if (!userPaused) play(); } else reel.pause();
    }, { threshold: 0.35 }).observe(reel);
    label();
  }

  /* Inquiry form */
  var form = document.getElementById('inquiry-form');
  if (!form) return;
  var status = document.getElementById('form-status');
  var topicLine = document.getElementById('topic-line');
  var topic = '';
  if (FORM_ENDPOINT) {
    form.querySelector('[type=submit]').textContent = 'Send inquiry';
    document.getElementById('form-note').hidden = true;
  }

  /* Buttons carry data-topic / data-service so the inquiry arrives labelled */
  document.addEventListener('click', function (e) {
    var a = e.target.closest('a[data-topic]');
    if (!a) return;
    topic = a.dataset.topic;
    topicLine.textContent = 'Regarding: ' + topic;
    topicLine.hidden = false;
    if (a.dataset.service) form.elements.service.value = a.dataset.service;
    setTimeout(function () { form.elements.name.focus({ preventScroll: true }); }, 500);
  });

  function check(el) {
    var err = document.getElementById(el.id + '-err');
    var ok = el.checkValidity() && !(el.required && !el.value.trim());
    el.setAttribute('aria-invalid', String(!ok));
    err.hidden = ok;
    return ok;
  }
  var required = Array.prototype.filter.call(form.elements, function (el) { return el.required; });
  required.forEach(function (el) {
    el.addEventListener('blur', function () { if (el.value) check(el); });
    el.addEventListener('input', function () { if (el.getAttribute('aria-invalid') === 'true') check(el); });
  });

  function rows() {
    var out = topic ? [['Regarding', topic]] : [];
    form.querySelectorAll('.field').forEach(function (f) {
      var el = f.querySelector('input,select,textarea');
      if (el.value.trim()) out.push([f.dataset.label, el.value.trim()]);
    });
    return out;
  }
  function show(title, text, actions) {
    status.replaceChildren();
    var h = document.createElement('h3'); h.className = 'h3'; h.textContent = title;
    var p = document.createElement('p'); p.className = 'body-text'; p.style.marginTop = '8px'; p.textContent = text;
    status.append(h, p);
    if (actions) { var r = document.createElement('div'); r.className = 'btn-row'; r.append.apply(r, actions); status.append(r); }
    status.hidden = false;
    status.focus();
  }
  function emailRoute(subject, body, failed) {
    var q = 'subject=' + encodeURIComponent(subject) + '&body=' + encodeURIComponent(body);
    var gmail = document.createElement('a');
    gmail.className = 'btn btn-secondary'; gmail.target = '_blank'; gmail.rel = 'noopener';
    gmail.href = 'https://mail.google.com/mail/?view=cm&fs=1&to=' + encodeURIComponent(INBOX) + '&su=' + encodeURIComponent(subject) + '&body=' + encodeURIComponent(body);
    gmail.textContent = 'Open in Gmail';
    var copy = document.createElement('button');
    copy.type = 'button'; copy.className = 'btn btn-secondary'; copy.textContent = 'Copy inquiry';
    copy.addEventListener('click', function () {
      navigator.clipboard.writeText('To: ' + INBOX + '\nSubject: ' + subject + '\n\n' + body)
        .then(function () { copy.textContent = 'Copied'; }, function () { copy.textContent = 'Copy unavailable'; });
    });
    show(failed ? 'We couldn’t submit the form.' : 'One step left: press send in your email app.',
      (failed ? 'Please send it by email instead. ' : 'Your inquiry is ready in a new email. ') + 'If nothing opened, use an option below or write to ' + INBOX + '.', [gmail, copy]);
    if (!failed) window.location.href = 'mailto:' + INBOX + '?' + q;
  }

  form.addEventListener('submit', function (e) {
    e.preventDefault();
    var bad = required.filter(function (el) { return !check(el); });
    if (bad.length) { bad[0].focus(); return; }
    var data = rows();
    var subject = (topic || 'Project inquiry') + ' — ' + form.elements.organization.value.trim();
    var body = data.map(function (r) { return r[0] + ': ' + r[1]; }).join('\r\n');
    if (!FORM_ENDPOINT) { emailRoute(subject, body); return; }
    var submit = form.querySelector('[type=submit]');
    submit.disabled = true;
    var payload = { _subject: subject };
    data.forEach(function (r) { payload[r[0]] = r[1]; });
    payload.email = form.elements.email.value.trim();
    fetch(FORM_ENDPOINT, { method: 'POST', headers: { 'Content-Type': 'application/json', Accept: 'application/json' }, body: JSON.stringify(payload) })
      .then(function (r) {
        if (!r.ok) throw new Error(r.status);
        form.reset();
        show('Inquiry received.', 'Thank you. Our partnerships team will follow up by email.');
      })
      .catch(function () { emailRoute(subject, body, true); })
      .finally(function () { submit.disabled = false; });
  });
})();
