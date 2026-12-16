/**
 * Welcome popup: a few short voice commands (ways to navigate the site), and
 * a line for mouse users.
 *
 * - Shown once per browser session: the first time the site is opened in a
 *   new tab or window. Reloads, other pages and coming back from another tab
 *   don't show it again (the owner's choice, so returning recruiters aren't
 *   slowed down). Set ONCE_PER_SESSION to false to show it on every load
 *   and on every return, as before.
 * - Not shown when a voice conversation carries over from another page, or
 *   while the mic is on, so it never talks over the assistant.
 * - Automated browsers skip it so the UI tests can reach the page;
 *   add ?welcome to the address to show it anyway.
 * - To turn it off, remove the welcome.js script tag from index.html.
 *
 * Loads before prompt-nav.js, which clears the carried-over voice flag.
 */
(function() {
  'use strict';

  var popup = document.getElementById('welcome-popup');
  if (!popup) return;

  var ONCE_PER_SESSION = true;
  var SEEN_KEY = 'welcomeSeen';
  var forced = /[?&]welcome\b/.test(location.search);
  function seen() {
    try { return sessionStorage.getItem(SEEN_KEY) === '1'; } catch (e) { return false; }
  }
  function markSeen() {
    try { sessionStorage.setItem(SEEN_KEY, '1'); } catch (e) { /* no storage: shown each load */ }
  }
  var carried = false;
  try { carried = !!sessionStorage.getItem('promptNavVoiceArrival'); } catch (e) { /* no storage */ }
  if (!forced && navigator.webdriver) return;

  var card = popup.querySelector('.welcome-card');
  var voiceBtn = popup.querySelector('[data-welcome-voice]');
  var lastFocus = null;
  var closing = 0;

  function heroMic() {
    return document.querySelector('#hero .chat-mic');
  }

  // The mic button stays hidden where the browser can't do speech (e.g. Firefox)
  function voiceReady() {
    var mic = heroMic();
    return !!mic && !mic.hidden;
  }

  function focusables() {
    return Array.prototype.filter.call(
      card.querySelectorAll('button, [href], input, [tabindex]:not([tabindex="-1"])'),
      function(el) { return !el.hidden && el.offsetParent !== null; });
  }

  var note = popup.querySelector('[data-voice-note]');
  var noteText = note ? note.textContent : '';

  // Show or hide the voice option to match the mic
  function syncVoice() {
    var ready = voiceReady();
    voiceBtn.hidden = !ready;
    if (note) note.textContent = ready ? noteText : 'Voice needs Chrome, Edge or Safari. Here, tap the island or a section.';
    popup.classList.toggle('no-voice', !ready);
    return ready;
  }

  // A voice conversation is under way (either island's mic is on)
  function micOn() {
    return !!document.querySelector('.chat-mic[aria-pressed="true"]');
  }

  // The wake and jump commands cycle through a few page names: "open About",
  // "open Portfolio"... (each one's names are in its data-pages)
  var namers = [].map.call(popup.querySelectorAll('.welcome-page'), function(el, n) {
    return {
      el: el,
      pages: (el.getAttribute('data-pages') || '').split('|'),
      gap: el.textContent,
      index: -1,
      timer: 0,
      start: 0,
      offset: n * 900 // the second changes half a beat after the first
    };
  });
  // Each starts on the dotted gap ("open ……"), then fills it with page names
  function cyclePages() {
    var still = window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches;
    namers.forEach(function(nm) {
      clearTimeout(nm.start);
      clearInterval(nm.timer);
      nm.index = -1;
      nm.el.textContent = nm.gap;
      nm.el.classList.remove('is-in');
      nm.el.classList.add('is-gap');
      if (nm.pages.length < 2 || still) return;
      nm.start = setTimeout(function() {
        nm.timer = setInterval(function() {
          if (popup.hidden) return clearInterval(nm.timer);
          nm.index = (nm.index + 1) % nm.pages.length;
          nm.el.classList.remove('is-in', 'is-gap');
          void nm.el.offsetWidth; // restart the fade-in
          nm.el.textContent = nm.pages[nm.index];
          nm.el.classList.add('is-in');
        }, 1800);
      }, nm.offset);
    });
  }

  function open() {
    if (!popup.hidden || closing || micOn()) return;
    if (ONCE_PER_SESSION && !forced && seen()) return;
    markSeen();
    cyclePages();
    var ready = syncVoice();
    // The mic can turn up a moment later (the viewer's microphone is checked
    // asynchronously): keep checking for a few seconds while the popup is open
    if (!ready) {
      var tries = 0;
      var poll = setInterval(function() {
        if (popup.hidden || ++tries > 20) return clearInterval(poll);
        if (syncVoice()) clearInterval(poll);
      }, 300);
    }

    lastFocus = document.activeElement;
    popup.hidden = false;
    document.documentElement.classList.add('welcome-open');
    // Next frame, so the entrance transition runs
    requestAnimationFrame(function() {
      popup.classList.add('is-in');
      (ready ? voiceBtn : popup.querySelector('.welcome-btn-click')).focus({ preventScroll: true });
    });
    document.addEventListener('keydown', onKey, true);
  }

  function close(then) {
    if (popup.hidden || closing) return;
    popup.classList.remove('is-in');
    document.removeEventListener('keydown', onKey, true);
    var reduced = window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches;
    closing = setTimeout(function() {
      closing = 0;
      popup.hidden = true;
      document.documentElement.classList.remove('welcome-open');
      if (lastFocus && lastFocus.focus && lastFocus !== document.body) lastFocus.focus({ preventScroll: true });
    }, reduced ? 0 : 260);
    if (then) then();
  }

  function onKey(e) {
    if (e.key === 'Escape') {
      e.preventDefault();
      e.stopPropagation();
      close();
    } else if (e.key === 'Tab') {
      // Keep the keyboard inside the popup while it is open
      var items = focusables();
      if (!items.length) return;
      var first = items[0], last = items[items.length - 1];
      if (e.shiftKey && document.activeElement === first) { e.preventDefault(); last.focus(); }
      else if (!e.shiftKey && document.activeElement === last) { e.preventDefault(); first.focus(); }
    }
  }

  popup.addEventListener('click', function(e) {
    if (e.target.closest('[data-welcome-close]')) close();
  });

  // "Start with voice": close and switch the hero mic on, straight from the
  // tap so the browser can ask for the microphone
  function speakWelcome(done) {
    if (!window.speechSynthesis || !window.SpeechSynthesisUtterance) {
      if (done) done();
      return;
    }
    try {
      window.speechSynthesis.cancel();
      var u = new SpeechSynthesisUtterance("Welcome to Sandeep's portfolio. Say Hey Sandeep, open About, Portfolio, or Experience.");
      u.rate = 1.0;
      u.pitch = 1.02;
      var finished = false;
      var finish = function() {
        if (finished) return;
        finished = true;
        if (done) done();
      };
      u.onend = finish;
      u.onerror = finish;
      window.speechSynthesis.speak(u);
      setTimeout(finish, 6500);
    } catch (err) {
      if (done) done();
    }
  }

  voiceBtn.addEventListener('click', function() {
    close(function() {
      speakWelcome(function() {
        var mic = heroMic();
        if (mic && !mic.hidden && mic.getAttribute('aria-pressed') !== 'true') mic.click();
      });
    });
  });

  // Shortly after the page structure is ready: the hero has begun its
  // entrance and prompt-nav.js has set up the mic. Doesn't wait for images
  // (the page's "load" event can take many seconds on a slow connection).
  var started = false;
  function start() {
    if (started) return;
    started = true;
    if (!carried) setTimeout(open, 900);
  }
  if (document.readyState !== 'loading') start();
  else document.addEventListener('DOMContentLoaded', start);

  // ---------- Coming back without a reload ----------
  // The page stays loaded when the visitor switches tab or app, when the
  // preview panel is closed and reopened (the page shrinks to nothing and
  // grows back), or when the browser's Back button restores it from its
  // cache. Each return shows the popup again.
  var away = false;
  var reopenTimer = 0;

  function goneAway() {
    away = true;
    clearTimeout(reopenTimer);
  }

  function cameBack() {
    if (!away) return;
    away = false;
    clearTimeout(reopenTimer);
    reopenTimer = setTimeout(open, 400);
  }

  document.addEventListener('visibilitychange', function() {
    if (document.visibilityState === 'hidden') goneAway();
    else cameBack();
  });

  // Panel closed and reopened: the page stops being drawn and is drawn again.
  // The page itself always overlaps its own window, so it only stops
  // "intersecting" when the frame showing it is hidden.
  if ('IntersectionObserver' in window) {
    new IntersectionObserver(function(entries) {
      if (entries[entries.length - 1].isIntersecting) cameBack();
      else goneAway();
    }).observe(document.documentElement);
  } else {
    window.addEventListener('resize', function() {
      if (!window.innerWidth || !window.innerHeight) goneAway();
      else cameBack();
    });
  }

  window.addEventListener('pagehide', goneAway);
  window.addEventListener('pageshow', function(e) {
    if (e.persisted) { away = true; cameBack(); }
  });
})();
