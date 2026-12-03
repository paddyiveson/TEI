/* Shared close for Hub pages: "Message your coach".
   - A page with <div id="close"></div> gets the full close block.
   - Any link or button with [data-coach-msg] opens the message dialog.
   The dialog sends one note to the coach: an insert into hub.coach_messages
   (supabase/migrations/029_coach_messages.sql). It is one way; the coach
   replies by email. Needs supabase-client.js loaded first. */
(function () {
  var m = document.getElementById('close');
  if (m) {
    m.innerHTML = '<section class="close" aria-labelledby="clH"><h2 id="clH">Want to talk this through?</h2>' +
      '<p>Your coach can look at how this applies to you.</p>' +
      '<div class="acts"><button class="btn" type="button" data-coach-msg>Message your coach</button></div></section>' +
      '<p class="fine">The Everyday Investor provides education, not personal financial advice. TEI is an independent business.</p>';
  }
  var d = document.createElement('dialog');
  d.className = 'msg'; d.id = 'clDlg'; d.setAttribute('aria-labelledby', 'clDlgH');
  d.innerHTML = '<form method="dialog" novalidate><h2 id="clDlgH">Message your coach</h2>' +
    '<p class="s">One message, sent to your coach. The reply comes to your email.</p>' +
    '<label class="sr" for="clTxt" style="position:absolute;left:-9999px">Your message</label>' +
    '<textarea id="clTxt" maxlength="2000" placeholder="What would you like to talk through?"></textarea>' +
    '<p class="sent" id="clSent" role="status" hidden></p>' +
    '<div class="acts"><button class="btn ghost" value="cancel">Close</button><button class="btn" type="button" id="clSend" disabled>Send</button></div></form>';
  document.body.appendChild(d);
  var t = d.querySelector('#clTxt'), s = d.querySelector('#clSend'), o = d.querySelector('#clSent');
  function say(x) { o.textContent = x; o.hidden = !x; }
  document.addEventListener('click', function (ev) {
    var a = ev.target.closest && ev.target.closest('[data-coach-msg]'); if (!a) return;
    ev.preventDefault(); say(''); t.value = ''; s.disabled = true; d.showModal(); t.focus();
  });
  t.addEventListener('input', function () { s.disabled = !t.value.trim(); });
  s.addEventListener('click', function () {
    var body = t.value.trim(); if (!body) return;
    s.disabled = true; s.textContent = 'Sending'; say('');
    var done = function (msg) { s.textContent = 'Send'; say(msg); };
    if (!window.TeiAuth) return done('Could not send. Please try again.');
    TeiAuth.waitForReady().then(function (c) {
      return c.schema('hub').from('coach_messages').insert({ body: body, page: location.pathname + location.search });
    }).then(function (r) {
      if (r && r.error) throw r.error;
      t.value = ''; done('Sent. Your coach will reply by email.');
    }).catch(function () { s.disabled = !t.value.trim(); done('Could not send. Please try again.'); });
  });
})();
