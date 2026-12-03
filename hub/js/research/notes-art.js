/* Template art per group, drawn in the public illustration language (classes from guides-tools.css). No text inside the drawings. */
window.NA = (function () {
  var S = '<svg class="na" viewBox="0 0 400 150" preserveAspectRatio="xMidYMid slice" aria-hidden="true">';
  var A = {
    // Growth: several series fanning upward, one ahead, its end point lit
    "Growth Portfolio": S +
      '<path class="s-pale o5" d="M0 40H400M0 80H400M0 120H400"/>' +
      '<path class="s-pale o5 dash" d="M150 100V150M235 72V150M300 50V150"/>' +
      '<path class="s-pale w2" d="M70 128 C140 126 210 120 330 108"/>' +
      '<path class="s-pale w2" d="M70 126 C140 122 220 108 330 82"/>' +
      '<path class="s-main w3" d="M70 124 C130 120 175 100 225 76 S290 44 330 30"/>' +
      '<circle class="f-main" cx="150" cy="106" r="4.5"/><circle class="f-main" cx="235" cy="70" r="4.5"/><circle class="f-main" cx="290" cy="46" r="4.5"/>' +
      '<circle class="s-acc w2 o5" cx="330" cy="30" r="14"/><circle class="f-acc" cx="330" cy="30" r="7"/></svg>',
    // Foundations: a globe resting on layered strata (the base, spread across the world)
    "Foundations": S +
      '<circle class="s-pale o5" cx="200" cy="50" r="46"/>' +
      '<circle class="s-main w2" cx="200" cy="50" r="32"/><ellipse class="s-pale w2" cx="200" cy="50" rx="13" ry="32"/><path class="s-pale w2" d="M168 50H232M175 34H225M175 66H225"/>' +
      '<circle class="f-acc" cx="190" cy="38" r="4.5"/><circle class="f-acc" cx="212" cy="58" r="4.5"/><circle class="f-main" cx="206" cy="29" r="3.5"/>' +
      '<rect class="f-pale" x="110" y="96" width="180" height="12" rx="6"/><rect class="f-soft" x="80" y="112" width="240" height="12" rx="6"/><rect class="f-main" x="50" y="128" width="300" height="12" rx="6"/></svg>',
    // Top Ideas: ideas not yet held are hollow; one is taking shape
    "Top Ideas": S +
      '<path class="s-pale w2 dash" d="M70 118 L130 84 L190 108 L270 62 L335 92"/>' +
      '<circle class="s-pale w2 dash" cx="70" cy="118" r="10"/><circle class="s-pale w2 dash" cx="130" cy="84" r="13"/><circle class="s-pale w2 dash" cx="190" cy="108" r="9"/><circle class="s-pale w2 dash" cx="335" cy="92" r="11"/>' +
      '<circle class="s-acc w2 o5" cx="270" cy="62" r="25"/><circle class="s-acc w2" cx="270" cy="62" r="16"/><circle class="f-acc" cx="270" cy="62" r="7.5"/>' +
      '<path class="s-acc w2" d="M270 26V35M270 89V98M234 62H243M297 62H306M244 36l6 6M290 82l6 6M296 36l-6 6M250 82l-6 6"/></svg>',
    // Watchlist: a scope sweeping a field, with a few contacts
    "Watchlist": S +
      '<circle class="s-pale w2" cx="200" cy="78" r="26"/><circle class="s-pale w2" cx="200" cy="78" r="48"/><circle class="s-pale w2 dash" cx="200" cy="78" r="70"/>' +
      '<path class="s-pale o5" d="M200 4V152M110 78H290"/>' +
      '<g class="t-s32" style="transform-origin:200px 78px"><path class="f-acc" style="opacity:.22" d="M200 78 L270 78 A70 70 0 0 0 249 29Z"/><path class="s-acc w2" d="M200 78H270"/></g>' +
      '<circle class="f-main" cx="160" cy="52" r="5"/><circle class="f-soft" cx="238" cy="106" r="5"/><circle class="f-main" cx="224" cy="48" r="4"/>' +
      '<circle class="s-acc w2 o5" cx="252" cy="58" r="12"/><circle class="f-acc t-blink" cx="252" cy="58" r="6"/><circle class="f-main" cx="200" cy="78" r="5"/></svg>'
  };
  return A;
})();
