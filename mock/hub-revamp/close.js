/* Shared close + message dialog (mock). Real build: one include, one table (hub.coach_messages). */
(function () {
  var h = '<section class="close" aria-labelledby="clH"><h2 id="clH">Want to talk this through?</h2>' +
    '<p>Your coach can look at how this applies to you.</p>' +
    '<div class="acts"><button class="btn" type="button" id="clMsg">Message your coach</button>' +
    '<a class="alt" href="#">Or book a session</a></div></section>' +
    '<dialog class="msg" id="clDlg" aria-labelledby="clDlgH"><form method="dialog" novalidate><h2 id="clDlgH">Message your coach</h2>' +
    '<p class="s">One message, sent to your coach. The reply comes to your email.</p>' +
    '<label class="sr" for="clTxt" style="position:absolute;left:-9999px">Your message</label>' +
    '<textarea id="clTxt" placeholder="What would you like to talk through?"></textarea>' +
    '<p class="sent" id="clSent" hidden>Sent. Your coach will reply by email.</p>' +
    '<div class="acts"><button class="btn ghost" value="cancel">Close</button><button class="btn" type="button" id="clSend" disabled>Send</button></div></form></dialog>' +
    '<p class="fine">The Everyday Investor provides education, not personal financial advice. TEI is an independent business.</p>';
  var m = document.getElementById('close'); if (!m) return; m.innerHTML = h;
  var d = document.getElementById('clDlg'), t = document.getElementById('clTxt'), s = document.getElementById('clSend');
  document.getElementById('clMsg').onclick = function () { document.getElementById('clSent').hidden = true; t.value = ''; s.disabled = true; d.showModal(); t.focus(); };
  t.oninput = function () { s.disabled = !t.value.trim(); };
  s.onclick = function () { s.disabled = true; s.textContent = 'Sending'; setTimeout(function () { s.textContent = 'Send'; document.getElementById('clSent').hidden = false; }, 400); };
})();
