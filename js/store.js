/* Is FlyCFI on the App Store yet?
 * ---------------------------------------------------------------------------
 * THE PROBLEM THIS SOLVES. The share QR code is already out in the world: it
 * is baked into shipped builds, it is printed in the footer of every page on
 * this site, and it is on anything that has been handed to anybody. A QR code
 * cannot be changed once it has left. So the code does not encode the App
 * Store address -- it encodes https://flycfi.app/get, and THIS decides where
 * that goes.
 *
 * WHY IT ASKS APPLE RATHER THAN READING A SWITCH. The alternative was a
 * constant in this file that somebody flips on release day. That needs a
 * person to be at a keyboard at the exact moment Apple approves the app --
 * and FlyCFI is set to release itself automatically, which can happen
 * overnight. Until the switch is flipped every scan lands on "coming soon"
 * while the app is actually on sale.
 *
 * So instead it asks Apple's own public lookup endpoint whether the app is
 * published. The endpoint sends `access-control-allow-origin: *`, so a
 * browser may call it; it answers resultCount 0 while the app is unpublished
 * and 1 once it is live. No key, no account, nothing that can expire.
 *
 * WHAT IT WILL NOT DO. It never sends anything about the visitor, and it is
 * not analytics: one GET asking about an app id, and the answer is used only
 * to decide a link. If the request fails or is blocked, the page stays
 * exactly as it was authored and still offers a direct App Store link, so a
 * released app is never unreachable because a lookup did not answer.
 *
 * AFTER RELEASE this can be replaced by a plain link. Nothing breaks if it
 * is left in place -- it will simply keep agreeing with itself.
 */
(function () {
  'use strict';

  var APP_ID    = '6830830708';
  var STORE_URL = 'https://apps.apple.com/app/id' + APP_ID;
  var LOOKUP    = 'https://itunes.apple.com/lookup?id=' + APP_ID;
  var TIMEOUT   = 2500;

  var redirecting = document.body.hasAttribute('data-store-redirect');

  function each(sel, fn) {
    var nodes = document.querySelectorAll(sel);
    for (var i = 0; i < nodes.length; i++) { fn(nodes[i]); }
  }

  function setText(sel, text) {
    each(sel, function (el) { el.textContent = text; });
  }

  /* Published. Point everything at the store, and on /get/ go there. */
  function live() {
    each('[data-store-cta]', function (el) {
      el.href = STORE_URL;
      el.removeAttribute('aria-disabled');
      if (el.hasAttribute('data-store-cta-live')) {
        el.textContent = el.getAttribute('data-store-cta-live');
      }
    });
    setText('[data-store-note]', 'On the App Store now, for iPhone and iPad.');
    setText('[data-store-msg]', 'Taking you to the App Store…');

    if (redirecting) {
      // Replace, not assign: pressing Back from the App Store should not
      // land the person back on this page and bounce them again.
      window.location.replace(STORE_URL);
    }
  }

  /* Not published, or we could not find out which. Those are different, and
     the difference matters: an App Store link for an app that is not yet
     published lands on an Apple error page, so it is offered ONLY when the
     answer was "do not know" -- in which case the app may well be on sale and
     it is the lookup that failed, and the person must have a way through. */
  function notLive(certain) {
    if (certain) {
      setText('[data-store-msg]',
        'FlyCFI is not on the App Store yet. Here is what it does in the meantime.');
      return;
    }
    setText('[data-store-msg]',
      'We could not check the App Store just now — try the link below.');
    each('[data-store-alt]', function (el) {
      el.href = STORE_URL;
      el.hidden = false;
    });
  }

  if (typeof window.fetch !== 'function') { notLive(false); return; }

  var done = false;
  var timer = setTimeout(function () {
    if (!done) { done = true; notLive(false); }
  }, TIMEOUT);

  fetch(LOOKUP, { cache: 'no-store', referrerPolicy: 'no-referrer' })
    .then(function (r) { return r.ok ? r.json() : null; })
    .then(function (data) {
      if (done) { return; }
      done = true;
      clearTimeout(timer);
      if (data && data.resultCount > 0) { live(); } else { notLive(true); }
    })
    .catch(function () {
      if (done) { return; }
      done = true;
      clearTimeout(timer);
      notLive(false);
    });
})();
