/* TEI illustrations: the small pictures on Guides & Tools cards and on the
   Articles page. One set, shared by /assets/guides-tools.js (the Guides &
   Tools cards, in the browser and in scripts/build-guides-tools.js) and the
   Articles page (/articles.html).

   Drawn with classes only: each page colours them with the --gt-ill-*
   variables (main, pale, acc, tile). No text in SVG; the one picture with
   labels (bars) writes them in HTML.

     TeiArt.ART[name](big)  the picture's markup; big is the wider version
                            for a featured card (lines only)
     TeiArt.stack()         the stacked bars of "Why your first £10,000 is so
                            difficult" */
(function (root) {
  'use strict';

  var SVG = '<svg class="gt-svg" viewBox="0 0 300 100" preserveAspectRatio="xMidYMax meet" focusable="false">';
  var ART = {
    lines: function (big) {
      if (big) return '<svg class="gt-svg" viewBox="0 0 400 150" preserveAspectRatio="xMidYMax meet" focusable="false">' +
        '<line class="s-pale" x1="10" y1="146" x2="390" y2="146"/>' +
        '<path class="f-pale t-fade" d="M10 144 C 140 132, 250 92, 378 18 L 378 70 C 290 108, 200 132, 120 145 Z"/>' +
        '<path class="s-main w3 t-draw2" d="M10 144 C 140 132, 250 92, 378 18"/>' +
        '<path class="s-main w2 dash o5 t-draw2 d2" d="M120 145 C 200 132, 290 108, 378 70"/>' +
        '<circle class="f-acc t-blink" cx="378" cy="18" r="6"/><circle class="f-main o5" cx="378" cy="70" r="4.5"/></svg>';
      return SVG + '<line class="s-pale" x1="10" y1="96" x2="290" y2="96"/>' +
        '<path class="s-main w3 t-draw2" d="M10 94 C 100 86, 180 58, 280 12"/>' +
        '<path class="s-main w2 dash o5 t-draw2 d2" d="M90 95 C 170 90, 220 74, 280 50"/>' +
        '<circle class="f-acc t-blink" cx="280" cy="12" r="4.5"/></svg>';
    },
    rings: function () {
      return SVG + '<circle class="s-pale w2" cx="150" cy="54" r="34"/>' +
        '<circle class="f-acc t-blink" cx="150" cy="54" r="8"/>' +
        '<circle class="f-main" cx="150" cy="20" r="5"/><circle class="f-main" cx="184" cy="54" r="5"/>' +
        '<circle class="f-main" cx="150" cy="88" r="5"/><circle class="f-main" cx="116" cy="54" r="5"/></svg>';
    },
    bars: function () {
      return '<span class="gt-bars">' + [['ISA', 'b1'], ['Pension', 'b2'], ['LISA', 'b3']].map(function (b, i) {
        return '<span class="gt-bar"><b>' + (i + 1) + ' &middot; ' + b[0] + '</b><i><s class="' + b[1] + ' t-fillL' + (i ? ' d' + (i * 2) : '') + '"></s></i></span>';
      }).join('') + '</span>';
    },
    lab: function () {
      return SVG + '<line class="s-pale" x1="10" y1="96" x2="290" y2="96"/>' +
        '<line class="s-acc w2 dash" x1="10" y1="40" x2="290" y2="40"/>' +
        '<rect class="f-soft t-riseL" x="40" y="20" width="30" height="76" rx="5"/>' +
        '<rect class="f-soft t-riseL d1" x="86" y="58" width="30" height="38" rx="5"/>' +
        '<rect class="f-soft t-riseL d2" x="132" y="72" width="30" height="24" rx="5"/>' +
        '<rect class="f-acc t-riseL d3" x="184" y="40" width="30" height="56" rx="5"/>' +
        '<rect class="f-acc t-riseL d4" x="230" y="40" width="30" height="56" rx="5"/></svg>';
    },
    fan: function () {
      return SVG + '<line class="s-pale" x1="10" y1="96" x2="290" y2="96"/>' +
        '<path class="f-pale t-fade" d="M20 80 C 120 70, 200 40, 280 8 L 280 70 C 200 70, 120 76, 20 80 Z"/>' +
        '<path class="s-main w3 t-draw2" d="M20 80 C 120 66, 200 52, 280 38"/>' +
        '<circle class="f-acc t-blink" cx="280" cy="38" r="4.5"/></svg>';
    },
    house: function () {
      return SVG + '<line class="s-pale" x1="10" y1="96" x2="290" y2="96"/>' +
        '<path class="s-main w2 t-draw2" d="M30 96 V50 L82 14 L134 50 V96 Z M68 96 V70 H96 V96"/>' +
        '<rect class="f-tile t-riseL" x="176" y="70" width="20" height="26" rx="4"/>' +
        '<rect class="f-tile t-riseL d1" x="206" y="54" width="20" height="42" rx="4"/>' +
        '<rect class="f-main t-riseL d2" x="236" y="38" width="20" height="58" rx="4"/>' +
        '<rect class="f-acc t-riseL d3" x="266" y="20" width="20" height="76" rx="4"/></svg>';
    },
    pie: function () {
      return SVG + '<path class="f-main t-fade" d="M150 50 L151.3 12.0 A38 38 0 0 1 178.2 75.4 Z"/>' +
        '<path class="f-acc" d="M150 50 L176.4 77.3 A38 38 0 0 1 117.1 69.0 Z"/>' +
        '<path class="f-tile t-fade d1" d="M150 50 L115.8 66.7 A38 38 0 0 1 148.7 12.0 Z"/>' + '</svg>';
    },
    coins: function () {
      return SVG + '<line class="s-pale" x1="10" y1="96" x2="290" y2="96"/>' +
        '<rect class="f-main t-riseL" x="50" y="82" width="86" height="12" rx="6"/>' +
        '<rect class="f-main t-riseL d1" x="50" y="66" width="86" height="12" rx="6"/>' +
        '<rect class="f-main t-riseL d2" x="50" y="50" width="86" height="12" rx="6"/>' +
        '<rect class="f-acc t-riseL d3" x="50" y="34" width="86" height="12" rx="6"/>' +
        '<circle class="f-tile t-riseL d2" cx="184" cy="82" r="9"/>' +
        '<circle class="f-tile t-riseL d3" cx="214" cy="68" r="9"/>' +
        '<circle class="f-acc t-blink" cx="244" cy="50" r="9"/></svg>';
    },
    wave: function () {
      return SVG + '<line class="s-pale" x1="10" y1="96" x2="290" y2="96"/>' +
        '<line class="s-pale w2 dash" x1="10" y1="52" x2="290" y2="52"/>' +
        '<path class="s-main w3 t-draw2" d="M10 60 C 50 8, 96 8, 140 52 S 232 96, 290 40"/>' +
        '<circle class="f-acc t-blink" cx="76" cy="24" r="4.5"/><circle class="f-main" cx="204" cy="82" r="4.5"/></svg>';
    },
    dip: function () {
      return SVG + '<line class="s-pale" x1="10" y1="96" x2="290" y2="96"/>' +
        '<path class="f-pale t-fade" d="M20 22 C 70 24, 100 34, 130 74 L 130 96 L 20 96 Z"/>' +
        '<path class="s-main w3 t-draw2" d="M20 22 C 70 24, 100 34, 130 74 C 160 96, 210 40, 280 14"/>' +
        '<path class="s-main w2 dash o5" d="M20 22 L 280 14"/>' +
        '<circle class="f-main" cx="130" cy="74" r="4.5"/><circle class="f-acc t-blink" cx="280" cy="14" r="4.5"/></svg>';
    },
    steps: function () {
      return SVG + [78, 62, 46, 30, 14].map(function (y, i) {
        return '<rect class="' + (i === 4 ? 'f-acc' : i > 1 ? 'f-main' : 'f-tile') + ' t-riseL' + (i ? ' d' + i : '') + '" x="' + (22 + i * 54) + '" y="' + y + '" width="38" height="' + (96 - y) + '" rx="6"/>';
      }).join('') + '</svg>';
    },
    // A tower with one share slice lifted out
    tower: function () {
      return SVG + '<line class="s-pale" x1="10" y1="96" x2="290" y2="96"/><rect class="f-tile t-riseL" x="96" y="20" width="64" height="76" rx="7"/>' +
        '<line class="s-pale" x1="96" y1="46" x2="160" y2="46"/><line class="s-pale" x1="96" y1="72" x2="160" y2="72"/>' +
        '<line class="s-pale" x1="128" y1="20" x2="128" y2="96"/><rect class="f-acc t-riseL d2" x="178" y="22" width="32" height="24" rx="5"/>' +
        '<path class="s-pale w2 dash" d="M160 34 H176"/>' + '</svg>';
    },
    // Dots growing along an exponential curve
    dots: function () {
      return SVG + '<line class="s-pale" x1="10" y1="96" x2="290" y2="96"/>' +
        '<path class="s-main w3 t-draw2" d="M20.0 92.0 L26.5 91.7 L33.0 91.4 L39.5 91.1 L46.0 90.8 L52.5 90.4 L59.0 90.0 L65.5 89.6 L72.0 89.1 L78.5 88.6 L85.0 88.0 L91.5 87.4 L98.0 86.8 L104.5 86.1 L111.0 85.3 L117.5 84.5 L124.0 83.6 L130.5 82.6 L137.0 81.6 L143.5 80.5 L150.0 79.2 L156.5 77.9 L163.0 76.5 L169.5 74.9 L176.0 73.2 L182.5 71.4 L189.0 69.4 L195.5 67.2 L202.0 64.9 L208.5 62.4 L215.0 59.6 L221.5 56.7 L228.0 53.5 L234.5 50.0 L241.0 46.2 L247.5 42.1 L254.0 37.7 L260.5 32.9 L267.0 27.7 L273.5 22.1 L280.0 16.0"/>' +
        '<circle class="f-main" cx="40" cy="91.1" r="3.0"/><circle class="f-main" cx="100" cy="86.6" r="4.5"/>' +
        '<circle class="f-main" cx="160" cy="77.1" r="6.5"/><circle class="f-main" cx="220" cy="57.4" r="9.0"/>' +
        '<circle class="f-acc t-blink" cx="274" cy="21.6" r="12.0"/>' + '</svg>';
    },
    // Noise that settles into a straight line
    settle: function () {
      return SVG + '<path class="s-pale w2 o5" d="M10.0 52.0 L22.0 28.0 L34.0 74.0 L46.0 22.0 L58.0 78.0 L70.0 34.0 L82.0 66.0 L94.0 42.0 L106.0 58.0 L118.0 48.0 L130.0 50.0"/>' +
        '<path class="s-main w3 t-draw2" d="M130 50 H284"/><circle class="f-acc t-blink" cx="284" cy="50" r="5"/>' + '</svg>';
    },
    // Bars with the best two days missing
    gaps: function () {
      return SVG + '<line class="s-pale" x1="10" y1="96" x2="290" y2="96"/><rect class="f-main t-riseL" x="14" y="62" width="9" height="34" rx="3"/>' +
        '<rect class="f-main t-riseL" x="29" y="56" width="9" height="40" rx="3"/><rect class="f-main t-riseL" x="44" y="66" width="9" height="30" rx="3"/>' +
        '<rect class="f-main t-riseL" x="59" y="50" width="9" height="46" rx="3"/><rect class="f-main t-riseL" x="74" y="58" width="9" height="38" rx="3"/>' +
        '<rect class="s-acc w2 dash" x="89" y="10" width="9" height="86" rx="3" fill="none"/>' +
        '<rect class="f-main t-riseL" x="104" y="52" width="9" height="44" rx="3"/><rect class="f-main t-riseL" x="119" y="48" width="9" height="48" rx="3"/>' +
        '<rect class="f-main t-riseL" x="134" y="40" width="9" height="56" rx="3"/><rect class="f-main t-riseL" x="149" y="46" width="9" height="50" rx="3"/>' +
        '<rect class="f-main t-riseL" x="164" y="36" width="9" height="60" rx="3"/><rect class="f-main t-riseL" x="179" y="42" width="9" height="54" rx="3"/>' +
        '<rect class="s-acc w2 dash" x="194" y="10" width="9" height="86" rx="3" fill="none"/>' +
        '<rect class="f-main t-riseL" x="209" y="38" width="9" height="58" rx="3"/><rect class="f-main t-riseL" x="224" y="28" width="9" height="68" rx="3"/>' +
        '<rect class="f-main t-riseL" x="239" y="34" width="9" height="62" rx="3"/><rect class="f-main t-riseL" x="254" y="24" width="9" height="72" rx="3"/>' +
        '<rect class="f-main t-riseL" x="269" y="30" width="9" height="66" rx="3"/>' + '</svg>';
    },
    // Stairs up to a flag
    flag: function () {
      return SVG + '<rect class="f-tile t-riseL" x="22" y="84" width="38" height="12" rx="6"/>' +
        '<rect class="f-tile t-riseL d1" x="76" y="72" width="38" height="24" rx="6"/>' +
        '<rect class="f-main t-riseL d2" x="130" y="60" width="38" height="36" rx="6"/>' +
        '<rect class="f-main t-riseL d3" x="184" y="48" width="38" height="48" rx="6"/>' +
        '<rect class="f-acc t-riseL d4" x="238" y="38" width="38" height="58" rx="6"/><line class="s-main w2" x1="260" y1="38" x2="260" y2="8"/>' +
        '<path class="f-acc" d="M260 8 L284 15 L260 22 Z"/>' + '</svg>';
    },
    // A building with a price tag
    tag: function () {
      return SVG + '<line class="s-pale" x1="10" y1="96" x2="290" y2="96"/><rect class="f-tile t-riseL" x="44" y="30" width="58" height="66" rx="6"/>' +
        '<rect class="f-soft" x="53" y="40" width="9" height="9" rx="2"/><rect class="f-soft" x="69" y="40" width="9" height="9" rx="2"/>' +
        '<rect class="f-soft" x="85" y="40" width="9" height="9" rx="2"/><rect class="f-soft" x="53" y="57" width="9" height="9" rx="2"/>' +
        '<rect class="f-soft" x="69" y="57" width="9" height="9" rx="2"/><rect class="f-soft" x="85" y="57" width="9" height="9" rx="2"/>' +
        '<rect class="f-soft" x="53" y="74" width="9" height="9" rx="2"/><rect class="f-soft" x="69" y="74" width="9" height="9" rx="2"/>' +
        '<rect class="f-soft" x="85" y="74" width="9" height="9" rx="2"/><path class="s-pale w2 dash" d="M110 56 H156"/>' +
        '<path class="f-tile" d="M168 30 H232 Q240 30 240 38 V70 Q240 78 232 78 H168 Q160 78 160 70 V38 Q160 30 168 30 Z"/>' +
        '<circle class="f-acc" cx="176" cy="54" r="6"/><path class="s-main w3" d="M192 46 H226 M192 62 H216"/>' + '</svg>';
    },
    // A peak with a dashed fall
    peak: function () {
      return SVG + '<line class="s-pale" x1="10" y1="96" x2="290" y2="96"/><line class="s-pale w2 dash" x1="164" y1="24" x2="164" y2="96"/>' +
        '<path class="s-main w3 t-draw2" d="M10 90 C 70 84, 124 52, 164 16"/><path class="s-main w2 dash o5" d="M164 16 C 206 22, 248 56, 290 80"/>' +
        '<circle class="f-acc t-blink" cx="164" cy="16" r="6"/>' + '</svg>';
    },
    // An open dot, then the climb it missed
    early: function () {
      return SVG + '<line class="s-pale" x1="10" y1="96" x2="290" y2="96"/><path class="s-main w3 t-draw2" d="M10 90 C 56 84, 96 70, 134 54"/>' +
        '<circle class="s-acc w2" cx="134" cy="54" r="6" fill="none"/><path class="s-main w2 dash o5" d="M140 51 C 190 34, 240 22, 288 8"/>' +
        '<circle class="f-acc t-blink" cx="288" cy="8" r="4.5"/>' + '</svg>';
    },
    // Two pots and a top-up coin
    pots: function () {
      return SVG + '<line class="s-pale" x1="10" y1="96" x2="290" y2="96"/><rect class="f-pale" x="56" y="30" width="60" height="10" rx="5"/>' +
        '<rect class="f-main o85 t-riseL" x="62" y="40" width="48" height="56" rx="14"/><rect class="f-pale" x="176" y="30" width="60" height="10" rx="5"/>' +
        '<rect class="f-tile t-riseL d1" x="182" y="40" width="48" height="56" rx="14"/><rect class="f-acc" x="188" y="70" width="36" height="20" rx="9"/>' +
        '<circle class="f-acc t-blink" cx="206" cy="12" r="8"/><path class="s-pale w2 dash" d="M206 24 V32"/>' + '</svg>';
    },
    // A falling line that bends the yield curve
    drop: function () {
      return SVG + '<line class="s-pale" x1="10" y1="96" x2="290" y2="96"/>' +
        '<path class="f-main t-riseL" d="M60 10 C 60 10, 34 44, 34 62 A26 26 0 0 0 86 62 C 86 44, 60 10, 60 10 Z"/>' +
        '<path class="s-pale w2 dash" d="M102 56 H146"/><path class="f-pale t-fade" d="M164 88 C 210 86, 250 70, 286 22 L286 96 L164 96 Z"/>' +
        '<path class="s-main w3 t-draw2" d="M164 88 C 210 86, 250 70, 286 22"/><circle class="f-acc t-blink" cx="286" cy="22" r="5"/>' + '</svg>';
    },
    // Jumpy returns against a falling line
    jumpy: function () {
      return SVG + '<line class="s-pale w2 dash" x1="10" y1="48" x2="290" y2="48"/>' +
        '<path class="s-main w3 t-draw2" d="M10.0 48.0 L34.0 28.0 L58.0 64.0 L82.0 34.0 L106.0 62.0 L130.0 42.0 L154.0 58.0 L178.0 44.0 L202.0 54.0 L226.0 46.0 L250.0 52.0 L284.0 48.0"/>' +
        '<path class="s-acc w3 dash o85" d="M154 58 C 190 66, 238 78, 284 92"/><circle class="f-acc t-blink" cx="284" cy="92" r="4.5"/>' + '</svg>';
    },
    // A calendar turning into a curve
    calendar: function () {
      return SVG + '<rect class="f-tile t-riseL" x="20" y="22" width="16" height="12" rx="3"/><rect class="f-tile t-riseL" x="42" y="22" width="16" height="12" rx="3"/>' +
        '<rect class="f-tile t-riseL" x="64" y="22" width="16" height="12" rx="3"/><rect class="f-tile t-riseL" x="86" y="22" width="16" height="12" rx="3"/>' +
        '<rect class="f-tile t-riseL" x="20" y="40" width="16" height="12" rx="3"/><rect class="f-tile t-riseL" x="42" y="40" width="16" height="12" rx="3"/>' +
        '<rect class="f-tile t-riseL" x="64" y="40" width="16" height="12" rx="3"/><rect class="f-tile t-riseL" x="86" y="40" width="16" height="12" rx="3"/>' +
        '<rect class="f-tile t-riseL" x="20" y="58" width="16" height="12" rx="3"/><rect class="f-tile t-riseL" x="42" y="58" width="16" height="12" rx="3"/>' +
        '<rect class="f-tile t-riseL" x="64" y="58" width="16" height="12" rx="3"/><rect class="f-acc t-riseL" x="86" y="58" width="16" height="12" rx="3"/>' +
        '<path class="s-pale w2 dash" d="M118 52 H146"/><path class="f-pale t-fade" d="M164 90 C 214 88, 252 72, 286 14 L286 96 L164 96 Z"/>' +
        '<path class="s-main w3 t-draw2" d="M164 90 C 214 88, 252 72, 286 14"/><circle class="f-acc t-blink" cx="286" cy="14" r="5"/>' + '</svg>';
    },
    // An hourglass
    hourglass: function () {
      return SVG + '<path class="s-main w3" d="M118 8 H182 L156 50 L182 92 H118 L144 50 Z" fill="none"/><path class="f-tile" d="M126 12 H174 L153 44 H147 Z"/>' +
        '<path class="f-acc t-riseL" d="M130 90 L150 66 L170 90 Z"/><path class="s-acc w2 dash" d="M150 46 V64"/>' + '</svg>';
    },
    // A u-turn arrow
    uturn: function () {
      return SVG + '<circle class="f-tile" cx="44" cy="72" r="7"/><path class="s-main w3 t-draw2" d="M44 72 H176 C 226 72, 226 28, 176 28 H110" fill="none"/>' +
        '<path class="s-main w3" d="M124 17 L108 28 L124 39" fill="none"/><circle class="f-acc t-blink" cx="96" cy="28" r="5"/>' + '</svg>';
    },
    // Three market bands with a line through them
    bands: function () {
      return SVG + '<rect class="f-pale" x="10" y="8" width="84" height="88" rx="6"/><rect class="f-soft o5" x="98" y="8" width="96" height="88" rx="6"/>' +
        '<rect class="f-pale" x="198" y="8" width="92" height="88" rx="6"/>' +
        '<path class="s-main w3 t-draw2" d="M10.0 62.0 L14.6 60.7 L19.1 59.3 L23.7 57.8 L28.3 56.1 L32.8 54.3 L37.4 52.3 L42.0 50.1 L46.5 47.8 L51.1 45.3 L55.7 42.8 L60.2 40.2 L64.8 37.8 L69.4 35.5 L73.9 33.6 L78.5 32.0 L83.1 30.8 L87.6 30.3 L92.2 30.3 L96.8 31.0 L101.3 32.4 L105.9 34.4 L110.5 37.2 L115.0 40.5 L119.6 44.4 L124.2 48.7 L128.7 53.4 L133.3 58.3 L137.9 63.3 L142.4 68.2 L147.0 73.0 L151.6 77.4 L156.1 81.4 L160.7 84.9 L165.3 87.8 L169.8 90.1 L174.4 91.7 L179.0 92.6 L183.5 92.9 L188.1 92.6 L192.7 91.7 L197.2 90.4 L201.8 88.7 L206.4 86.7 L210.9 84.5 L215.5 82.2 L220.1 79.9 L224.6 77.6 L229.2 75.5 L233.8 73.4 L238.3 71.6 L242.9 69.9 L247.5 68.3 L252.0 66.9 L256.6 65.6 L261.2 64.3 L265.7 62.9 L270.3 61.5 L274.9 60.0 L279.4 58.2 L284.0 56.3"/>' +
        '<circle class="f-acc t-blink" cx="284" cy="56.3"  r="5"/>' + '</svg>';
    },
    // Three waves out of step
    waves: function () {
      return SVG + '<path class="s-pale w2" d="M10.0 34.2 L14.0 36.1 L18.0 38.3 L22.0 40.7 L26.0 43.4 L30.0 46.2 L34.0 49.1 L38.0 52.0 L42.0 55.0 L46.0 57.9 L50.0 60.7 L54.0 63.3 L58.0 65.7 L62.0 67.9 L66.0 69.8 L70.0 71.4 L74.0 72.6 L78.0 73.5 L82.0 73.9 L86.0 74.0 L90.0 73.6 L94.0 72.9 L98.0 71.8 L102.0 70.3 L106.0 68.6 L110.0 66.5 L114.0 64.1 L118.0 61.5 L122.0 58.8 L126.0 55.9 L130.0 53.0 L134.0 50.0 L138.0 47.1 L142.0 44.3 L146.0 41.6 L150.0 39.1 L154.0 36.8 L158.0 34.8 L162.0 33.1 L166.0 31.8 L170.0 30.8 L174.0 30.2 L178.0 30.0 L182.0 30.2 L186.0 30.8 L190.0 31.8 L194.0 33.1 L198.0 34.8 L202.0 36.8 L206.0 39.1 L210.0 41.6 L214.0 44.3 L218.0 47.1 L222.0 50.0 L226.0 53.0 L230.0 55.9 L234.0 58.8 L238.0 61.6 L242.0 64.1 L246.0 66.5 L250.0 68.6 L254.0 70.4 L258.0 71.8 L262.0 72.9 L266.0 73.6 L270.0 74.0 L274.0 73.9 L278.0 73.4 L282.0 72.6 L286.0 71.4 L290.0 69.8"/>' +
        '<path class="s-acc w2 o85" d="M10.0 32.4 L14.0 31.2 L18.0 30.4 L22.0 30.0 L26.0 30.1 L30.0 30.4 L34.0 31.2 L38.0 32.4 L42.0 33.9 L46.0 35.8 L50.0 37.9 L54.0 40.3 L58.0 42.9 L62.0 45.7 L66.0 48.6 L70.0 51.5 L74.0 54.5 L78.0 57.4 L82.0 60.2 L86.0 62.9 L90.0 65.3 L94.0 67.6 L98.0 69.5 L102.0 71.1 L106.0 72.4 L110.0 73.3 L114.0 73.9 L118.0 74.0 L122.0 73.7 L126.0 73.1 L130.0 72.0 L134.0 70.6 L138.0 68.9 L142.0 66.8 L146.0 64.5 L150.0 62.0 L154.0 59.3 L158.0 56.4 L162.0 53.5 L166.0 50.5 L170.0 47.6 L174.0 44.7 L178.0 42.0 L182.0 39.5 L186.0 37.2 L190.0 35.1 L194.0 33.4 L198.0 32.0 L202.0 30.9 L206.0 30.3 L210.0 30.0 L214.0 30.1 L218.0 30.7 L222.0 31.6 L226.0 32.9 L230.0 34.5 L234.0 36.5 L238.0 38.7 L242.0 41.2 L246.0 43.8 L250.0 46.6 L254.0 49.5 L258.0 52.5 L262.0 55.5 L266.0 58.3 L270.0 61.1 L274.0 63.7 L278.0 66.1 L282.0 68.2 L286.0 70.1 L290.0 71.6"/>' +
        '<path class="s-main w3 t-draw2" d="M10.0 52.0 L14.0 48.5 L18.0 45.1 L22.0 41.8 L26.0 38.7 L30.0 35.8 L34.0 33.2 L38.0 31.0 L42.0 29.1 L46.0 27.7 L50.0 26.7 L54.0 26.1 L58.0 26.0 L62.0 26.4 L66.0 27.3 L70.0 28.6 L74.0 30.3 L78.0 32.4 L82.0 34.9 L86.0 37.7 L90.0 40.7 L94.0 44.0 L98.0 47.4 L102.0 50.8 L106.0 54.3 L110.0 57.8 L114.0 61.1 L118.0 64.3 L122.0 67.3 L126.0 70.0 L130.0 72.3 L134.0 74.3 L138.0 75.9 L142.0 77.1 L146.0 77.8 L150.0 78.0 L154.0 77.8 L158.0 77.1 L162.0 75.9 L166.0 74.3 L170.0 72.3 L174.0 70.0 L178.0 67.3 L182.0 64.3 L186.0 61.1 L190.0 57.8 L194.0 54.3 L198.0 50.8 L202.0 47.4 L206.0 44.0 L210.0 40.7 L214.0 37.7 L218.0 34.9 L222.0 32.4 L226.0 30.3 L230.0 28.6 L234.0 27.3 L238.0 26.4 L242.0 26.0 L246.0 26.1 L250.0 26.7 L254.0 27.7 L258.0 29.1 L262.0 31.0 L266.0 33.2 L270.0 35.8 L274.0 38.7 L278.0 41.8 L282.0 45.1 L286.0 48.5 L290.0 52.0"/>' + '</svg>';
    }
  };

  function stack() {
    // Four bars, each growing taller, with a champagne cap that grows faster:
    // the saver's money, then the growth on top.
    return '<svg class="gt-svg" viewBox="0 0 400 260" preserveAspectRatio="xMidYMax meet" focusable="false">' +
      '<line class="s-pale" x1="20" y1="240" x2="380" y2="240"/>' +
      '<rect class="f-main o85" x="40" y="168" width="60" height="72" rx="8"/><rect class="f-acc" x="40" y="156" width="60" height="12" rx="4"/>' +
      '<rect class="f-main o85" x="130" y="128" width="60" height="112" rx="8"/><rect class="f-acc" x="130" y="98" width="60" height="30" rx="4"/>' +
      '<rect class="f-main o85" x="220" y="96" width="60" height="144" rx="8"/><rect class="f-acc" x="220" y="44" width="60" height="52" rx="4"/>' +
      '<rect class="f-main o85" x="310" y="118" width="60" height="122" rx="8"/><rect class="f-acc" x="310" y="20" width="60" height="98" rx="4"/></svg>';
  }

  var TeiArt = { ART: ART, stack: stack };
  if (typeof module !== 'undefined' && module.exports) module.exports = TeiArt;
  else root.TeiArt = TeiArt;
})(typeof window !== 'undefined' ? window : this);
