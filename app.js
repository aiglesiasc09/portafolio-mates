(function () {
  /* Lista ordenada de secciones del portafolio.
     Carga desde la raíz ('./') y, si no están ahí, intenta './secciones/' automáticamente. */
  var SECTION_FILES = [
    '00-portada.html',
    '00-corcho.html',
    '01-que-son-mates.html',
    '01-belleza-fermat.html',
    '01-belleza-collatz.html',
    '01-belleza-dirac.html',
    '02-actividades.html',
    '03-geogebra.html',
    '04-codex.html',
    '05-problemas.html',
    '06-recta-real.html',
    '07-polinomicas.html'
  ];

  var appContent = document.getElementById('app-content');

  function fetchSection(file) {
    return fetch('./' + file).then(function (res) {
      if (res.ok) return res.text();
      return fetch('./secciones/' + file).then(function (res2) {
        if (!res2.ok) throw new Error('No se pudo cargar ' + file);
        return res2.text();
      });
    });
  }

  Promise.all(SECTION_FILES.map(fetchSection))
    .then(function (htmlFragments) {
      appContent.innerHTML = htmlFragments.join('\n');
      initNavigation();
      initCollatzLab();
      initEvidenceModal();
      initKhanLab();
      initBrilliantLab();
      initGeogebraGallery();

      if (window.location.hash) {
        var initialTarget = document.querySelector(window.location.hash);
        if (initialTarget) initialTarget.scrollIntoView({ behavior: 'smooth', block: 'start' });
      }
    })
    .catch(function (err) {
      appContent.innerHTML =
        '<div class="loading-box">' +
          '<p>No se pudieron cargar los archivos de las secciones.</p>' +
          '<p style="margin-top:10px;font-weight:500;font-size:0.9rem;color:#45475a;">' +
            'Comprueba que todos los archivos <code>00-portada.html</code> ... <code>07-polinomicas.html</code> estén subidos en GitHub Pages.' +
          '</p>' +
        '</div>';
      console.error(err);
    });

  /* ================= 1. NAVEGACIÓN, DESPLEGABLE Y SCROLL ================= */
  function initNavigation() {
    var navDropdown = document.getElementById('navDropdown');
    var menuToggle = document.getElementById('menuToggle');
    var menuToggleLabel = document.getElementById('menuToggleLabel');
    var progressBar = document.getElementById('progressBar');
    var backTopBtn = document.getElementById('backTopBtn');
    var currentSectionLabel = document.getElementById('currentSectionLabel');
    var currentDot = document.getElementById('currentDot');
    var menuLinks = document.querySelectorAll('.dropdown-link');
    var sections = document.querySelectorAll('section[data-section-name]');

    if (menuToggleLabel && menuToggle) {
      menuToggleLabel.addEventListener('keydown', function (e) {
        if (e.key === 'Enter' || e.key === ' ') {
          e.preventDefault();
          menuToggle.checked = !menuToggle.checked;
        }
      });
    }

    document.addEventListener('click', function (e) {
      if (menuToggle && menuToggle.checked && navDropdown && !navDropdown.contains(e.target)) {
        menuToggle.checked = false;
      }
    });

    document.addEventListener('keydown', function (e) {
      if (e.key === 'Escape' && menuToggle) menuToggle.checked = false;
    });

    document.querySelectorAll('.smooth-link').forEach(function (link) {
      link.addEventListener('click', function (e) {
        var href = link.getAttribute('href');
        if (menuToggle) menuToggle.checked = false;
        if (href && href.charAt(0) === '#') {
          var target = document.querySelector(href);
          if (target) {
            e.preventDefault();
            target.scrollIntoView({ behavior: 'smooth', block: 'start' });
          }
        }
      });
    });

    if ('IntersectionObserver' in window) {
      var observer = new IntersectionObserver(function (entries) {
        entries.forEach(function (entry) {
          if (entry.isIntersecting) {
            var navId = entry.target.getAttribute('data-nav-id') || entry.target.id;
            currentSectionLabel.textContent = entry.target.getAttribute('data-section-name');
            currentDot.style.backgroundColor = entry.target.getAttribute('data-section-color');
            menuLinks.forEach(function (item) {
              item.classList.toggle('is-active', item.getAttribute('href') === '#' + navId);
            });
          }
        });
      }, { rootMargin: '-35% 0px -55% 0px' });
      sections.forEach(function (sec) { observer.observe(sec); });
    }

    window.addEventListener('scroll', function () {
      var scrollTop = window.pageYOffset || document.documentElement.scrollTop;
      var docHeight = document.documentElement.scrollHeight - window.innerHeight;
      var percent = docHeight > 0 ? (scrollTop / docHeight) * 100 : 0;
      progressBar.style.width = Math.min(percent, 100) + '%';
      backTopBtn.classList.toggle('visible', scrollTop > 300);
    });
  }

  /* ================= 2. LABORATORIO INTERACTIVO DE COLLATZ (1–100) ================= */
  function initCollatzLab() {
    var slider = document.getElementById('collatzSlider');
    var numberInput = document.getElementById('collatzNumber');
    var presetBtns = document.querySelectorAll('.preset-btn');
    var statStart = document.getElementById('statStart');
    var statSteps = document.getElementById('statSteps');
    var statPeak = document.getElementById('statPeak');
    var statSplit = document.getElementById('statSplit');
    var chartWrap = document.getElementById('collatzChartWrap');
    var chainEl = document.getElementById('collatzChain');

    if (!slider || !numberInput) return;

    function computeCollatz(startNum) {
      var n = Math.max(1, Math.min(100, Math.round(startNum)));
      var seq = [n], oddJumps = 0, evenDrops = 0, peak = n, peakIndex = 0, guard = 0;
      while (n !== 1 && guard < 500) {
        if (n % 2 === 0) { n = n / 2; evenDrops++; }
        else { n = 3 * n + 1; oddJumps++; }
        seq.push(n);
        if (n > peak) { peak = n; peakIndex = seq.length - 1; }
        guard++;
      }
      return { start: seq[0], seq: seq, steps: seq.length - 1, peak: peak, peakIndex: peakIndex, oddJumps: oddJumps, evenDrops: evenDrops };
    }

    function renderCollatzChart(data) {
      var W = 760, H = 230, padL = 56, padR = 26, padT = 30, padB = 34;
      var plotW = W - padL - padR, plotH = H - padT - padB;
      var totalSteps = Math.max(data.steps, 1), maxVal = Math.max(data.peak, 2);
      var coords = data.seq.map(function (val, idx) {
        var x = padL + (data.steps === 0 ? plotW / 2 : (idx / totalSteps) * plotW);
        var y = padT + plotH - (val / maxVal) * plotH;
        return { x: Number(x.toFixed(1)), y: Number(y.toFixed(1)), val: val, idx: idx };
      });
      var linePts = coords.map(function (p) { return p.x + ',' + p.y; }).join(' ');
      var areaPts = padL + ',' + (padT + plotH) + ' ' + linePts + ' ' + coords[coords.length - 1].x + ',' + (padT + plotH);
      var peakPt = coords[data.peakIndex], startPt = coords[0], endPt = coords[coords.length - 1];
      var midVal = Math.round(maxVal / 2);
      var dotsSvg = coords.length <= 45 ? coords.map(function (p) {
        var fill = p.val === 1 ? '#C4F554' : (p.val % 2 === 0 ? '#38BDF8' : '#FF5E5B');
        return '<circle cx="' + p.x + '" cy="' + p.y + '" r="3.4" fill="' + fill + '" stroke="#181825" stroke-width="1.3"><title>Paso ' + p.idx + ': ' + p.val + '</title></circle>';
      }).join('') : '';
      var peakLabelX = Math.min(Math.max(peakPt.x - 42, padL + 4), W - 118);

      chartWrap.innerHTML =
        '<svg viewBox="0 0 ' + W + ' ' + H + '" xmlns="http://www.w3.org/2000/svg">' +
          '<defs><linearGradient id="collatzFill" x1="0" y1="0" x2="0" y2="1"><stop offset="0%" stop-color="#0891B2" stop-opacity="0.34"/><stop offset="100%" stop-color="#0891B2" stop-opacity="0.03"/></linearGradient></defs>' +
          '<g stroke="#E2E8F0" stroke-width="1">' +
            '<line x1="' + padL + '" y1="' + padT + '" x2="' + (W - padR) + '" y2="' + padT + '"/>' +
            '<line x1="' + padL + '" y1="' + (padT + plotH / 2) + '" x2="' + (W - padR) + '" y2="' + (padT + plotH / 2) + '" stroke-dasharray="4 4"/>' +
            '<line x1="' + padL + '" y1="' + (padT + plotH) + '" x2="' + (W - padR) + '" y2="' + (padT + plotH) + '" stroke="#181825" stroke-width="2"/>' +
            '<line x1="' + padL + '" y1="' + padT + '" x2="' + padL + '" y2="' + (padT + plotH) + '" stroke="#181825" stroke-width="2"/>' +
          '</g>' +
          '<text x="' + (padL - 8) + '" y="' + (padT + 4) + '" text-anchor="end" fill="#45475A" font-family="JetBrains Mono, monospace" font-size="10.5" font-weight="700">' + maxVal.toLocaleString('es-ES') + '</text>' +
          '<text x="' + (padL - 8) + '" y="' + (padT + plotH / 2 + 4) + '" text-anchor="end" fill="#45475A" font-family="JetBrains Mono, monospace" font-size="10">' + midVal.toLocaleString('es-ES') + '</text>' +
          '<text x="' + (padL - 8) + '" y="' + (padT + plotH + 4) + '" text-anchor="end" fill="#45475A" font-family="JetBrains Mono, monospace" font-size="10.5" font-weight="700">0</text>' +
          '<text x="' + padL + '" y="' + (H - 10) + '" fill="#45475A" font-family="JetBrains Mono, monospace" font-size="10.5" font-weight="700">Paso 0 (n=' + data.start + ')</text>' +
          '<text x="' + (W - padR) + '" y="' + (H - 10) + '" text-anchor="end" fill="#059669" font-family="JetBrains Mono, monospace" font-size="10.5" font-weight="700">Paso ' + data.steps + ' (llega al 1)</text>' +
          (data.steps > 0 ? '<polygon points="' + areaPts + '" fill="url(#collatzFill)"/>' : '') +
          (data.steps > 0 ? '<polyline points="' + linePts + '" fill="none" stroke="#0891B2" stroke-width="3" stroke-linejoin="round" stroke-linecap="round"/>' : '') +
          dotsSvg +
          '<circle cx="' + startPt.x + '" cy="' + startPt.y + '" r="5.5" fill="#FFD23F" stroke="#181825" stroke-width="2"/>' +
          '<circle cx="' + peakPt.x + '" cy="' + peakPt.y + '" r="6" fill="#FF5E5B" stroke="#181825" stroke-width="2"/>' +
          '<circle cx="' + endPt.x + '" cy="' + endPt.y + '" r="5.5" fill="#C4F554" stroke="#181825" stroke-width="2"/>' +
          '<rect x="' + peakLabelX + '" y="4" width="110" height="20" rx="6" fill="#FFF1F2" stroke="#FF5E5B" stroke-width="1.5"/>' +
          '<text x="' + (peakLabelX + 55) + '" y="17.5" text-anchor="middle" fill="#BE123C" font-family="JetBrains Mono, monospace" font-size="10" font-weight="700">Pico: ' + data.peak.toLocaleString('es-ES') + '</text>' +
        '</svg>';
    }

    function updateCollatz(value) {
      var num = parseInt(value, 10);
      if (isNaN(num)) return;
      num = Math.max(1, Math.min(100, num));
      slider.value = num;
      numberInput.value = num;
      presetBtns.forEach(function (btn) {
        btn.classList.toggle('active', parseInt(btn.getAttribute('data-collatz'), 10) === num);
      });
      var data = computeCollatz(num);
      statStart.textContent = data.start;
      statSteps.textContent = data.steps;
      statPeak.textContent = data.peak.toLocaleString('es-ES');
      statSplit.textContent = data.oddJumps + ' / ' + data.evenDrops;
      renderCollatzChart(data);
      chainEl.innerHTML = data.seq.map(function (val, idx) {
        var cls = val === 1 ? 'seq-end' : (val % 2 === 0 ? 'seq-even' : 'seq-odd');
        var pill = '<span class="seq-pill ' + cls + '">' + val.toLocaleString('es-ES') + '</span>';
        return idx < data.seq.length - 1 ? pill + '<span class="seq-arrow">→</span>' : pill;
      }).join('');
    }

    slider.addEventListener('input', function () { updateCollatz(slider.value); });
    numberInput.addEventListener('input', function () { if (numberInput.value !== '') updateCollatz(numberInput.value); });
    numberInput.addEventListener('blur', function () { updateCollatz(numberInput.value || 1); });
    presetBtns.forEach(function (btn) {
      btn.addEventListener('click', function () { updateCollatz(btn.getAttribute('data-collatz')); });
    });
    updateCollatz(27);
  }

  /* ================= 3. VISOR MODAL DE EVIDENCIAS OFICIALES ================= */
  function initEvidenceModal() {
    var modal = document.getElementById('evidenceModal');
    var closeBtn = document.getElementById('evidenceCloseBtn');
    var modalTitle = document.getElementById('evidenceModalTitle');
    var modalImg = document.getElementById('evidenceModalImg');
    var modalCaption = document.getElementById('evidenceModalCaption');

    if (!modal) return;

    function closeModal() {
      modal.classList.remove('open');
    }

    document.querySelectorAll('[data-evidence-src]').forEach(function (btn) {
      btn.addEventListener('click', function () {
        modalTitle.textContent = btn.getAttribute('data-evidence-title') || 'Evidencia oficial';
        modalImg.src = btn.getAttribute('data-evidence-src');
        modalCaption.textContent = btn.getAttribute('data-evidence-caption') || '';
        modal.classList.add('open');
      });
    });

    if (closeBtn) closeBtn.addEventListener('click', closeModal);
    modal.addEventListener('click', function (e) {
      if (e.target === modal) closeModal();
    });
    document.addEventListener('keydown', function (e) {
      if (e.key === 'Escape' && modal.classList.contains('open')) closeModal();
    });
  }

  /* ================= 4. ACTIVIDAD PROPIA ESTILO KHAN ACADEMY ================= */
  function initKhanLab() {
    var visualEl = document.getElementById('khanVisual');
    var badgeEl = document.getElementById('khanBadge');
    var questionEl = document.getElementById('khanQuestion');
    var optionsEl = document.getElementById('khanOptions');
    var hintBox = document.getElementById('khanHintBox');
    var feedbackBox = document.getElementById('khanFeedback');
    var checkBtn = document.getElementById('khanCheckBtn');
    var hintBtn = document.getElementById('khanHintBtn');
    var nextBtn = document.getElementById('khanNextBtn');
    var dotsEl = document.getElementById('khanProgressDots');

    if (!visualEl || !optionsEl) return;

    var exercises = [
      {
        badge: 'Habilidad 1 de 4 · Aplicar transformaciones',
        question: 'El vértice A(1, 2) de un triángulo se traslada mediante el vector v = (3, −1). ¿Cuáles son las coordenadas del punto transformado A′?',
        options: ['A′(4, 1)', 'A′(3, 2)', 'A′(−2, 3)', 'A′(4, 3)'],
        correct: 0,
        hints: [
          'Pista 1 (concepto): Una traslación mueve todos los puntos la misma distancia en horizontal (eje X) y en vertical (eje Y).',
          'Pista 2 (paso a paso): Suma cada coordenada de A con la del vector: x′ = 1 + 3 = 4, y′ = 2 + (−1) = 1.'
        ],
        explanation: '¡Exacto! En una traslación de vector (a, b), el punto (x, y) pasa a (x + a, y + b). Por tanto, (1 + 3, 2 − 1) = (4, 1).',
        svg:
          '<svg viewBox="0 0 360 245" fill="none" xmlns="http://www.w3.org/2000/svg">' +
            '<g stroke="#E2E8F0" stroke-width="1">' +
              '<line x1="40" y1="25" x2="40" y2="215"/><line x1="90" y1="25" x2="90" y2="215"/><line x1="140" y1="25" x2="140" y2="215"/>' +
              '<line x1="190" y1="25" x2="190" y2="215"/><line x1="240" y1="25" x2="240" y2="215"/><line x1="290" y1="25" x2="290" y2="215"/><line x1="340" y1="25" x2="340" y2="215"/>' +
              '<line x1="25" y1="40" x2="345" y2="40"/><line x1="25" y1="80" x2="345" y2="80"/><line x1="25" y1="120" x2="345" y2="120"/><line x1="25" y1="160" x2="345" y2="160"/><line x1="25" y1="200" x2="345" y2="200"/>' +
            '</g>' +
            '<line x1="25" y1="200" x2="345" y2="200" stroke="#181825" stroke-width="2.2"/><line x1="40" y1="20" x2="40" y2="220" stroke="#181825" stroke-width="2.2"/>' +
            '<polygon points="90,120 140,160 90,160" fill="#7DD3FC" fill-opacity="0.7" stroke="#0284C7" stroke-width="2.4"/>' +
            '<polygon points="240,160 290,200 240,200" fill="#C4F554" fill-opacity="0.55" stroke="#14BF96" stroke-width="2.2" stroke-dasharray="5 3"/>' +
            '<line x1="90" y1="120" x2="233" y2="158" stroke="#FF5E5B" stroke-width="2.6" stroke-dasharray="5 3"/>' +
            '<polygon points="231,152 241,160 228,162" fill="#FF5E5B"/>' +
            '<circle cx="90" cy="120" r="5.5" fill="#0284C7" stroke="#181825" stroke-width="2"/>' +
            '<circle cx="240" cy="160" r="5.5" fill="#FFD23F" stroke="#181825" stroke-width="2"/>' +
            '<text x="58" y="110" fill="#0284C7" font-family="JetBrains Mono, monospace" font-size="11.5" font-weight="700">A(1, 2)</text>' +
            '<text x="148" y="128" fill="#FF5E5B" font-family="JetBrains Mono, monospace" font-size="11.5" font-weight="700">v = (3, −1)</text>' +
            '<text x="246" y="152" fill="#181825" font-family="JetBrains Mono, monospace" font-size="12" font-weight="700">A′(?, ?)</text>' +
            '<text x="86" y="216" fill="#45475A" font-family="JetBrains Mono, monospace" font-size="10">1</text>' +
            '<text x="136" y="216" fill="#45475A" font-family="JetBrains Mono, monospace" font-size="10">2</text>' +
            '<text x="186" y="216" fill="#45475A" font-family="JetBrains Mono, monospace" font-size="10">3</text>' +
            '<text x="236" y="216" fill="#45475A" font-family="JetBrains Mono, monospace" font-size="10">4</text>' +
            '<text x="24" y="164" fill="#45475A" font-family="JetBrains Mono, monospace" font-size="10">1</text>' +
            '<text x="24" y="124" fill="#45475A" font-family="JetBrains Mono, monospace" font-size="10">2</text>' +
          '</svg>'
      },
      {
        badge: 'Habilidad 2 de 4 · Propiedades de transformaciones',
        question: 'Al aplicar una simetría axial respecto al eje Y, la figura azul se refleja en la figura rosa. ¿Qué propiedad geométrica CAMBIA en una simetría?',
        options: ['La orientación de los vértices (sentido horario/antihorario)', 'La longitud de los lados', 'La medida de los ángulos interiores', 'El área de la figura'],
        correct: 0,
        hints: [
          'Pista 1 (concepto): Una simetría es una isometría (movimiento rígido), igual que mirarse en un espejo.',
          'Pista 2 (paso a paso): Los tamaños, ángulos y áreas se conservan intactos, pero si recorres A→B→C en el original y A′→B′→C′ en la imagen, el sentido de giro se invierte.'
        ],
        explanation: '¡Correcto! Las simetrías son isometrías inversas: conservan distancias, ángulos y áreas, pero invierten la orientación (como ocurre con tus manos frente al espejo).',
        svg:
          '<svg viewBox="0 0 360 245" fill="none" xmlns="http://www.w3.org/2000/svg">' +
            '<line x1="180" y1="18" x2="180" y2="225" stroke="#FF5E5B" stroke-width="2.8" stroke-dasharray="6 4"/>' +
            '<text x="188" y="34" fill="#FF5E5B" font-family="JetBrains Mono, monospace" font-size="11.5" font-weight="700">Eje Y (espejo)</text>' +
            '<line x1="24" y1="196" x2="336" y2="196" stroke="#181825" stroke-width="2"/>' +
            '<polygon points="225,74 305,162 225,162" fill="#7DD3FC" fill-opacity="0.78" stroke="#181825" stroke-width="2.4" stroke-linejoin="round"/>' +
            '<polygon points="135,74 55,162 135,162" fill="#F9A8D4" fill-opacity="0.78" stroke="#181825" stroke-width="2.4" stroke-linejoin="round"/>' +
            '<text x="216" y="66" fill="#181825" font-family="JetBrains Mono, monospace" font-size="11.5" font-weight="700">A</text>' +
            '<text x="310" y="168" fill="#181825" font-family="JetBrains Mono, monospace" font-size="11.5" font-weight="700">B</text>' +
            '<text x="216" y="177" fill="#181825" font-family="JetBrains Mono, monospace" font-size="11.5" font-weight="700">C</text>' +
            '<text x="130" y="66" fill="#181825" font-family="JetBrains Mono, monospace" font-size="11.5" font-weight="700">A′</text>' +
            '<text x="36" y="168" fill="#181825" font-family="JetBrains Mono, monospace" font-size="11.5" font-weight="700">B′</text>' +
            '<text x="130" y="177" fill="#181825" font-family="JetBrains Mono, monospace" font-size="11.5" font-weight="700">C′</text>' +
            '<path d="M 244 134 A 18 18 0 1 1 260 148" stroke="#0284C7" stroke-width="2" fill="none"/>' +
            '<path d="M 116 134 A 18 18 0 1 0 100 148" stroke="#BE185D" stroke-width="2" fill="none"/>' +
          '</svg>'
      },
      {
        badge: 'Habilidad 3 de 4 · Congruencia',
        question: 'Dos triángulos tienen dos lados de 5 cm y 7 cm, y el ángulo comprendido entre esos dos lados mide 60° en ambos. ¿Son necesariamente congruentes?',
        options: ['Sí, por el criterio LAL (Lado-Ángulo-Lado)', 'No, falta saber cuánto mide el tercer lado', 'Solo son semejantes, no congruentes', 'No, porque uno está girado respecto al otro'],
        correct: 0,
        hints: [
          'Pista 1 (concepto): Girar o trasladar un triángulo no cambia su tamaño ni su forma; sigue siendo congruente.',
          'Pista 2 (paso a paso): Fíjate en los datos conocidos: dos lados iguales (5 y 7) y el ángulo justo ENTRE ellos (60°). Eso fija un único triángulo posible.'
        ],
        explanation: '¡Muy bien! El criterio LAL garantiza que si dos lados y el ángulo comprendido coinciden, ambos triángulos son exactamente congruentes, sin importar su giro en el plano.',
        svg:
          '<svg viewBox="0 0 360 245" fill="none" xmlns="http://www.w3.org/2000/svg">' +
            '<polygon points="36,188 156,188 86,88" fill="#C4F554" fill-opacity="0.82" stroke="#181825" stroke-width="2.5" stroke-linejoin="round"/>' +
            '<path d="M 64 188 A 28 28 0 0 0 51 165" stroke="#FF5E5B" stroke-width="2.5" fill="none"/>' +
            '<text x="58" y="177" fill="#FF5E5B" font-family="JetBrains Mono, monospace" font-size="11" font-weight="700">60°</text>' +
            '<text x="86" y="206" fill="#181825" font-family="JetBrains Mono, monospace" font-size="12" font-weight="700">7 cm</text>' +
            '<text x="28" y="135" fill="#181825" font-family="JetBrains Mono, monospace" font-size="12" font-weight="700">5 cm</text>' +
            '<polygon points="324,58 204,58 274,158" fill="#FFD23F" fill-opacity="0.82" stroke="#181825" stroke-width="2.5" stroke-linejoin="round"/>' +
            '<path d="M 296 58 A 28 28 0 0 0 309 81" stroke="#FF5E5B" stroke-width="2.5" fill="none"/>' +
            '<text x="277" y="84" fill="#FF5E5B" font-family="JetBrains Mono, monospace" font-size="11" font-weight="700">60°</text>' +
            '<text x="252" y="47" fill="#181825" font-family="JetBrains Mono, monospace" font-size="12" font-weight="700">7 cm</text>' +
            '<text x="303" y="116" fill="#181825" font-family="JetBrains Mono, monospace" font-size="12" font-weight="700">5 cm</text>' +
            '<rect x="130" y="212" width="106" height="24" rx="8" fill="#EEF2FF" stroke="#4F46E5" stroke-width="1.6"/>' +
            '<text x="183" y="228" text-anchor="middle" fill="#4F46E5" font-family="JetBrains Mono, monospace" font-size="11" font-weight="700">¿Δ₁ ≅ Δ₂?</text>' +
          '</svg>'
      },
      {
        badge: 'Habilidad 4 de 4 · Semejanza',
        question: 'Estos dos triángulos rectángulos son semejantes. Los lados del pequeño miden 3, 4 y 5 cm. Si la hipotenusa del grande mide 15 cm, ¿cuál es el perímetro del triángulo grande?',
        options: ['36 cm', '24 cm', '30 cm', '45 cm'],
        correct: 0,
        hints: [
          'Pista 1 (concepto): En figuras semejantes, todos los lados (y también el perímetro) se multiplican por la misma razón de semejanza k.',
          'Pista 2 (paso a paso): Halla k comparando las hipotenusas: k = 15 / 5 = 3. El perímetro pequeño es 3 + 4 + 5 = 12 cm, así que el grande mide 12 × 3.'
        ],
        explanation: '¡Clavado! La razón de semejanza es k = 15 ÷ 5 = 3. Los lados del grande miden 9, 12 y 15 cm, cuyo perímetro es 9 + 12 + 15 = 36 cm (igual a 3 × 12).',
        svg:
          '<svg viewBox="0 0 360 245" fill="none" xmlns="http://www.w3.org/2000/svg">' +
            '<polygon points="36,192 96,192 36,147" fill="#7DD3FC" fill-opacity="0.82" stroke="#181825" stroke-width="2.4" stroke-linejoin="round"/>' +
            '<text x="19" y="174" fill="#181825" font-family="JetBrains Mono, monospace" font-size="11.5" font-weight="700">3</text>' +
            '<text x="61" y="209" fill="#181825" font-family="JetBrains Mono, monospace" font-size="11.5" font-weight="700">4</text>' +
            '<text x="72" y="164" fill="#0284C7" font-family="JetBrains Mono, monospace" font-size="12" font-weight="700">5</text>' +
            '<polygon points="156,192 326,192 156,64" fill="#C4F554" fill-opacity="0.78" stroke="#181825" stroke-width="2.5" stroke-linejoin="round"/>' +
            '<text x="138" y="134" fill="#181825" font-family="JetBrains Mono, monospace" font-size="12" font-weight="700">a</text>' +
            '<text x="236" y="210" fill="#181825" font-family="JetBrains Mono, monospace" font-size="12" font-weight="700">b</text>' +
            '<text x="249" y="118" fill="#059669" font-family="JetBrains Mono, monospace" font-size="13" font-weight="700">15 cm</text>' +
            '<rect x="20" y="26" width="128" height="28" rx="9" fill="#FFFBEB" stroke="#F59E0B" stroke-width="1.8"/>' +
            '<text x="84" y="44" text-anchor="middle" fill="#B45309" font-family="JetBrains Mono, monospace" font-size="11" font-weight="700">Razón k = 15 / 5</text>' +
          '</svg>'
      }
    ];

    var current = 0;
    var selectedIdx = null;
    var hintLevel = 0;
    var solved = [false, false, false, false];
    var letters = ['A', 'B', 'C', 'D'];

    function renderDots() {
      dotsEl.innerHTML = exercises.map(function (_, i) {
        var cls = 'p-dot' + (i === current ? ' active' : '') + (solved[i] ? ' solved' : '');
        return '<button type="button" class="' + cls + '" data-k-idx="' + i + '" title="Ir al ejercicio ' + (i + 1) + '">' + (solved[i] ? '✓' : (i + 1)) + '</button>';
      }).join('');
      dotsEl.querySelectorAll('[data-k-idx]').forEach(function (btn) {
        btn.addEventListener('click', function () {
          current = parseInt(btn.getAttribute('data-k-idx'), 10);
          renderExercise();
        });
      });
    }

    function renderExercise() {
      var ex = exercises[current];
      selectedIdx = null;
      hintLevel = 0;
      renderDots();

      badgeEl.textContent = ex.badge;
      questionEl.textContent = ex.question;
      visualEl.innerHTML = ex.svg;

      hintBox.style.display = 'none';
      hintBox.innerHTML = '';
      feedbackBox.style.display = 'none';
      hintBtn.textContent = '💡 Pedir pista (0/' + ex.hints.length + ')';
      hintBtn.disabled = false;
      checkBtn.style.display = 'inline-flex';
      nextBtn.style.display = 'none';

      optionsEl.innerHTML = ex.options.map(function (opt, idx) {
        return '<button type="button" class="option-btn" data-opt="' + idx + '"><span class="opt-letter">' + letters[idx] + '</span><span>' + opt + '</span></button>';
      }).join('');

      optionsEl.querySelectorAll('.option-btn').forEach(function (btn) {
        btn.addEventListener('click', function () {
          selectedIdx = parseInt(btn.getAttribute('data-opt'), 10);
          optionsEl.querySelectorAll('.option-btn').forEach(function (b) {
            b.classList.remove('selected', 'wrong');
          });
          btn.classList.add('selected');
        });
      });
    }

    hintBtn.addEventListener('click', function () {
      var ex = exercises[current];
      if (hintLevel < ex.hints.length) {
        hintLevel++;
        hintBox.style.display = 'block';
        hintBox.innerHTML = ex.hints.slice(0, hintLevel).map(function (h) { return '<p>' + h + '</p>'; }).join('');
        hintBtn.textContent = '💡 Pedir pista (' + hintLevel + '/' + ex.hints.length + ')';
        if (hintLevel >= ex.hints.length) hintBtn.disabled = true;
      }
    });

    checkBtn.addEventListener('click', function () {
      var ex = exercises[current];
      if (selectedIdx === null) {
        feedbackBox.style.display = 'block';
        feedbackBox.className = 'feedback-box err';
        feedbackBox.textContent = 'Elige primero una de las opciones antes de comprobar.';
        return;
      }
      var btns = optionsEl.querySelectorAll('.option-btn');
      if (selectedIdx === ex.correct) {
        solved[current] = true;
        renderDots();
        btns[selectedIdx].classList.remove('selected');
        btns[selectedIdx].classList.add('correct');
        feedbackBox.style.display = 'block';
        feedbackBox.className = 'feedback-box ok';
        var allDone = solved.every(Boolean);
        feedbackBox.innerHTML = '<strong>✓ ¡Dominado!</strong> ' + ex.explanation + (allDone ? '<br><br>🏆 <strong>¡Has completado las 4 habilidades al nivel Competente!</strong>' : '');
        nextBtn.style.display = 'inline-flex';
        nextBtn.textContent = current < exercises.length - 1 ? 'Siguiente ejercicio →' : 'Volver al ejercicio 1 ↻';
      } else {
        btns[selectedIdx].classList.add('wrong');
        feedbackBox.style.display = 'block';
        feedbackBox.className = 'feedback-box err';
        feedbackBox.textContent = 'Casi… esa opción no es correcta. Prueba a pedir una pista e inténtalo de nuevo.';
      }
    });

    nextBtn.addEventListener('click', function () {
      current = (current + 1) % exercises.length;
      renderExercise();
    });

    renderExercise();
  }

  /* ================= 5. ACTIVIDAD PROPIA ESTILO BRILLIANT ================= */
  function initBrilliantLab() {
    var visualEl = document.getElementById('brilliantVisual');
    var badgeEl = document.getElementById('brilliantBadge');
    var questionEl = document.getElementById('brilliantQuestion');
    var optionsEl = document.getElementById('brilliantOptions');
    var feedbackBox = document.getElementById('brilliantFeedback');
    var checkBtn = document.getElementById('brilliantCheckBtn');
    var nextBtn = document.getElementById('brilliantNextBtn');
    var dotsEl = document.getElementById('brilliantProgressDots');

    if (!visualEl || !checkBtn) return;

    var challenges = [
      {
        type: 'venn',
        badge: 'Reto 1 de 3 · Diagramas de Venn (A ∩ Bᶜ)',
        question: 'En 3.º de ESO, A son quienes practican deporte y B quienes tocan un instrumento. Haz clic directamente sobre la región del diagrama que representa a quienes practican deporte pero NO tocan instrumento (A ∩ Bᶜ).',
        targetRegions: ['onlyA'],
        explanation: '¡Exacto! La zona izquierda (Solo A) reúne los elementos que están dentro de A pero quedan fuera de B: es la intersección de A con el complementario de B.'
      },
      {
        type: 'venn',
        badge: 'Reto 2 de 3 · Leyes de De Morgan (A ∪ B)ᶜ',
        question: 'Ahora selecciona en el diagrama la región que representa a quienes NO practican deporte y tampoco tocan un instrumento: es decir, (A ∪ B)ᶜ.',
        targetRegions: ['outside'],
        explanation: '¡Brillante! Ni A ni B equivale exactamente al exterior de los dos círculos: es la intuición visual detrás de la Ley de De Morgan (A ∪ B)ᶜ = Aᶜ ∩ Bᶜ.'
      },
      {
        type: 'logic',
        badge: 'Reto 3 de 3 · Validez vs. Solidez (Unidades 5 y 6)',
        question: 'Observa el diagrama de subconjuntos y el argumento de la izquierda. Desde la lógica matemática, ¿cómo clasificamos este argumento?',
        options: [
          'Válido, pero NO sólido (la lógica es impecable aunque la Premisa 1 sea falsa)',
          'Inválido, porque en la realidad los gatos no son peces',
          'Válido y sólido, porque la conclusión se deduce de las premisas'
        ],
        correct: 0,
        explanation: '¡Justo la idea clave de Brilliant! Un argumento es VÁLIDO si la conclusión se sigue obligatoriamente de sus premisas (si el diagrama obliga a que Misifú esté dentro de Peces). Pero solo es SÓLIDO si, además de válido, todas sus premisas son verdaderas.'
      }
    ];

    var current = 0;
    var selectedRegions = {};
    var selectedOption = null;
    var solved = [false, false, false];
    var letters = ['A', 'B', 'C'];

    function buildVennSvg() {
      return (
        '<svg viewBox="0 0 420 232" xmlns="http://www.w3.org/2000/svg" role="img" aria-label="Diagrama de Venn interactivo con 4 regiones clicables">' +
          '<rect class="venn-region venn-outside" data-region="outside" x="12" y="12" width="396" height="208" rx="16" fill="#F8FAFC" stroke="#181825" stroke-width="2.5"/>' +
          '<path class="venn-region" data-region="onlyA" d="M 210 61.8 A 72 72 0 1 0 210 174.2 A 72 72 0 0 1 210 61.8 Z" fill="#FFFFFF" stroke="#181825" stroke-width="2.4"/>' +
          '<path class="venn-region" data-region="both" d="M 210 61.8 A 72 72 0 0 1 210 174.2 A 72 72 0 0 1 210 61.8 Z" fill="#FFFFFF" stroke="#181825" stroke-width="2.4"/>' +
          '<path class="venn-region" data-region="onlyB" d="M 210 61.8 A 72 72 0 1 1 210 174.2 A 72 72 0 0 0 210 61.8 Z" fill="#FFFFFF" stroke="#181825" stroke-width="2.4"/>' +
          '<text x="26" y="34" fill="#45475A" font-family="JetBrains Mono, monospace" font-size="11" font-weight="700" pointer-events="none">Universo U (Clase)</text>' +
          '<text x="128" y="36" fill="#4F46E5" font-family="Space Grotesk, sans-serif" font-size="13.5" font-weight="700" pointer-events="none">A · Deporte</text>' +
          '<text x="228" y="36" fill="#EC4899" font-family="Space Grotesk, sans-serif" font-size="13.5" font-weight="700" pointer-events="none">B · Música</text>' +
          '<text x="137" y="123" text-anchor="middle" fill="#181825" font-family="JetBrains Mono, monospace" font-size="11" font-weight="700" pointer-events="none">Solo A</text>' +
          '<text x="210" y="123" text-anchor="middle" fill="#181825" font-family="JetBrains Mono, monospace" font-size="11" font-weight="700" pointer-events="none">A ∩ B</text>' +
          '<text x="283" y="123" text-anchor="middle" fill="#181825" font-family="JetBrains Mono, monospace" font-size="11" font-weight="700" pointer-events="none">Solo B</text>' +
          '<text x="330" y="206" text-anchor="middle" fill="#45475A" font-family="JetBrains Mono, monospace" font-size="10.5" font-weight="700" pointer-events="none">Exterior</text>' +
        '</svg>' +
        '<div class="venn-status-bar">' +
          '<span id="vennSelectedText">Regiones marcadas: ninguna</span>' +
          '<button type="button" class="venn-clear-btn" id="vennClearBtn">Limpiar</button>' +
        '</div>'
      );
    }

    function buildSyllogismVisual() {
      return (
        '<svg viewBox="0 0 420 185" xmlns="http://www.w3.org/2000/svg" role="img" aria-label="Diagrama de subconjuntos anidados">' +
          '<rect x="10" y="10" width="400" height="165" rx="16" fill="#F8FAFC" stroke="#181825" stroke-width="2.2"/>' +
          '<ellipse cx="210" cy="95" rx="138" ry="68" fill="#DFF5FF" stroke="#181825" stroke-width="2.4"/>' +
          '<ellipse cx="185" cy="105" rx="76" ry="42" fill="#FFE4EF" stroke="#181825" stroke-width="2.4"/>' +
          '<circle cx="170" cy="112" r="6" fill="#FF5E5B" stroke="#181825" stroke-width="2"/>' +
          '<text x="275" y="64" fill="#0369A1" font-family="Space Grotesk, sans-serif" font-size="13.5" font-weight="700">PECES</text>' +
          '<text x="155" y="84" fill="#BE185D" font-family="Space Grotesk, sans-serif" font-size="13" font-weight="700">GATOS</text>' +
          '<text x="182" y="116" fill="#181825" font-family="JetBrains Mono, monospace" font-size="11.5" font-weight="700">Misifú</text>' +
        '</svg>' +
        '<div class="syllogism-card">' +
          '<span class="prem">Premisa 1: Todos los gatos son peces.</span>' +
          '<span class="prem">Premisa 2: Misifú es un gato.</span>' +
          '<span class="concl">Conclusión: Por tanto, Misifú es un pez.</span>' +
        '</div>'
      );
    }

    function renderDots() {
      dotsEl.innerHTML = challenges.map(function (_, i) {
        var cls = 'p-dot' + (i === current ? ' active' : '') + (solved[i] ? ' solved' : '');
        return '<button type="button" class="' + cls + '" data-b-idx="' + i + '" title="Ir al reto ' + (i + 1) + '">' + (solved[i] ? '✓' : (i + 1)) + '</button>';
      }).join('');
      dotsEl.querySelectorAll('[data-b-idx]').forEach(function (btn) {
        btn.addEventListener('click', function () {
          current = parseInt(btn.getAttribute('data-b-idx'), 10);
          renderChallenge();
        });
      });
    }

    function updateVennStatusText() {
      var names = { onlyA: 'Solo A', both: 'A ∩ B', onlyB: 'Solo B', outside: 'Exterior' };
      var active = Object.keys(selectedRegions).filter(function (k) { return selectedRegions[k]; });
      var labelEl = document.getElementById('vennSelectedText');
      if (labelEl) {
        labelEl.textContent = 'Regiones marcadas: ' + (active.length ? active.map(function (k) { return names[k]; }).join(', ') : 'ninguna');
      }
    }

    function renderChallenge() {
      var ch = challenges[current];
      selectedRegions = {};
      selectedOption = null;
      renderDots();

      badgeEl.textContent = ch.badge;
      questionEl.textContent = ch.question;
      feedbackBox.style.display = 'none';
      nextBtn.style.display = 'none';

      if (ch.type === 'venn') {
        optionsEl.style.display = 'none';
        optionsEl.innerHTML = '';
        visualEl.innerHTML = buildVennSvg();

        visualEl.querySelectorAll('.venn-region').forEach(function (el) {
          el.addEventListener('click', function () {
            var region = el.getAttribute('data-region');
            selectedRegions[region] = !selectedRegions[region];
            el.classList.toggle('active-region', selectedRegions[region]);
            updateVennStatusText();
          });
        });

        var clearBtn = document.getElementById('vennClearBtn');
        if (clearBtn) {
          clearBtn.addEventListener('click', function () {
            selectedRegions = {};
            visualEl.querySelectorAll('.venn-region').forEach(function (el) {
              el.classList.remove('active-region');
            });
            updateVennStatusText();
          });
        }
      } else {
        visualEl.innerHTML = buildSyllogismVisual();
        optionsEl.style.display = 'flex';
        optionsEl.innerHTML = ch.options.map(function (opt, idx) {
          return '<button type="button" class="option-btn" data-bopt="' + idx + '"><span class="opt-letter">' + letters[idx] + '</span><span>' + opt + '</span></button>';
        }).join('');
        optionsEl.querySelectorAll('.option-btn').forEach(function (btn) {
          btn.addEventListener('click', function () {
            selectedOption = parseInt(btn.getAttribute('data-bopt'), 10);
            optionsEl.querySelectorAll('.option-btn').forEach(function (b) {
              b.classList.remove('selected', 'wrong');
            });
            btn.classList.add('selected');
          });
        });
      }
    }

    checkBtn.addEventListener('click', function () {
      var ch = challenges[current];
      if (ch.type === 'venn') {
        var picked = Object.keys(selectedRegions).filter(function (k) { return selectedRegions[k]; }).sort();
        var target = ch.targetRegions.slice().sort();
        if (picked.length === 0) {
          feedbackBox.style.display = 'block';
          feedbackBox.className = 'feedback-box err';
          feedbackBox.textContent = 'Haz clic sobre al menos una región del diagrama de Venn para marcar tu respuesta.';
          return;
        }
        var ok = picked.length === target.length && picked.every(function (v, i) { return v === target[i]; });
        if (ok) {
          solved[current] = true;
          renderDots();
          feedbackBox.style.display = 'block';
          feedbackBox.className = 'feedback-box ok';
          feedbackBox.innerHTML = '<strong>✓ ¿Por qué funciona así?</strong> ' + ch.explanation;
          nextBtn.style.display = 'inline-flex';
          nextBtn.textContent = current < challenges.length - 1 ? 'Siguiente reto →' : 'Volver al reto 1 ↻';
        } else {
          feedbackBox.style.display = 'block';
          feedbackBox.className = 'feedback-box err';
          feedbackBox.textContent = 'Esa combinación de regiones no coincide exactamente. Revisa qué elementos cumplen las dos condiciones a la vez y prueba de nuevo.';
        }
      } else {
        if (selectedOption === null) {
          feedbackBox.style.display = 'block';
          feedbackBox.className = 'feedback-box err';
          feedbackBox.textContent = 'Selecciona una de las tres opciones lógicas antes de comprobar.';
          return;
        }
        var btns = optionsEl.querySelectorAll('.option-btn');
        if (selectedOption === ch.correct) {
          solved[current] = true;
          renderDots();
          btns[selectedOption].classList.remove('selected');
          btns[selectedOption].classList.add('correct');
          feedbackBox.style.display = 'block';
          feedbackBox.className = 'feedback-box ok';
          var allDone = solved.every(Boolean);
          feedbackBox.innerHTML = '<strong>✓ ¡Razonamiento perfecto!</strong> ' + ch.explanation + (allDone ? '<br><br>🎉 <strong>¡Has completado los 3 retos del Laboratorio de Lógica!</strong>' : '');
          nextBtn.style.display = 'inline-flex';
          nextBtn.textContent = 'Volver al reto 1 ↻';
        } else {
          btns[selectedOption].classList.add('wrong');
          feedbackBox.style.display = 'block';
          feedbackBox.className = 'feedback-box err';
          feedbackBox.textContent = '¡Ojo a la trampa! En lógica distinguimos si la conclusión se deduce correctamente de las premisas (validez) de si las premisas son ciertas en el mundo real (solidez).';
        }
      }
    });

    nextBtn.addEventListener('click', function () {
      current = (current + 1) % challenges.length;
      renderChallenge();
    });

    renderChallenge();
  }

  /* ================= 6. GALERÍA INTERACTIVA DE GEOGEBRA ================= */
  function initGeogebraGallery() {
    var tabs = document.querySelectorAll('.ggb-tab-card');
    var iframe = document.getElementById('ggbIframe');
    var pillEl = document.getElementById('ggbActivePill');
    var titleEl = document.getElementById('ggbStageTitle');
    var openLink = document.getElementById('ggbOpenLink');
    var resetBtn = document.getElementById('ggbResetBtn');
    var descEl = document.getElementById('ggbDescription');
    var guideEl = document.getElementById('ggbGuideList');

    if (!tabs.length || !iframe) return;

    var items = [
      {
        id: 'vqbgxsa5',
        pill: 'Construcción 1 de 4 · Geometría 3D y desarrollo plano',
        title: 'Prisma regular de base variable y desarrollo plano en 3D',
        url: 'https://www.geogebra.org/classic/vqbgxsa5',
        desc: 'Esta construcción tridimensional permite variar el número de lados de la base de un prisma regular y «desmontarlo» en tiempo real para ver su desarrollo plano. Al pasar de la figura 3D a las caras planas desplegadas, el alumnado entiende de forma visual de dónde nacen las fórmulas del área lateral y total (rectángulos laterales más las dos bases) sin memorizarlas mecánicamente. Además, al aumentar el número de lados, la base se aproxima cada vez más a una circunferencia, tendiendo un puente intuitivo hacia el cilindro.',
        guide: [
          '<strong>Cambia el número de lados:</strong> observa cómo varían la base poligonal y la cantidad de caras laterales rectangulares.',
          '<strong>Despliega el poliedro:</strong> ábrelo por completo para contar caras, aristas y vértices y comprobar la relación de Euler (C + V = A + 2).',
          '<strong>Piensa en el límite:</strong> sube los lados al máximo para ver cómo un prisma regular acaba pareciéndose a un cilindro.'
        ]
      },
      {
        id: 'r3ctrvdu',
        pill: 'Construcción 2 de 4 · Triángulos y paralelismo',
        title: 'Verificación práctica de la suma de los ángulos de un triángulo (180°)',
        url: 'https://www.geogebra.org/classic/r3ctrvdu',
        desc: 'En lugar de aceptar sin más que «los ángulos de cualquier triángulo suman 180°», esta construcción permite comprobarlo y ver por qué ocurre. Al trazar por el vértice C una recta paralela al lado AB, los ángulos α y β reaparecen junto a γ como <strong>ángulos alternos internos</strong> (ε y δ). Así, los tres ángulos quedan pegados formando un ángulo llano exacto sobre la recta.',
        guide: [
          '<strong>Arrastra los vértices A, B y C:</strong> forma triángulos acutángulos, rectángulos y obtusángulos y comprueba que la suma se mantiene fija en 180°.',
          '<strong>Fíjate en los colores:</strong> verifica cómo ε iguala siempre a α y δ iguala siempre a β gracias a las rectas paralelas.',
          '<strong>Reto de extensión:</strong> usando este resultado, deduce cuánto suman los ángulos interiores de un cuadrilátero o un pentágono dividiéndolos en triángulos.'
        ]
      },
      {
        id: 'jrtnrce5',
        pill: 'Construcción 3 de 4 · Áreas y geometría',
        title: 'Demostración práctica del Teorema de Pitágoras mediante áreas',
        url: 'https://www.geogebra.org/classic/jrtnrce5',
        desc: 'Esta actividad conecta el teorema de Pitágoras con su significado geométrico original: más allá de una fórmula algebraica, expresa una <strong>igualdad entre áreas</strong>. Sobre cada lado del triángulo rectángulo (con α = 90° fijo en A) se levanta un cuadrado y se muestra su superficie en directo, comprobando que la suma de las áreas de los catetos siempre coincide con el área del cuadrado sobre la hipotenusa.',
        guide: [
          '<strong>Deforma el triángulo:</strong> mueve los vértices B y C para crear triángulos muy alargados o casi isósceles y revisa el cálculo automático de las áreas.',
          '<strong>Busca ternas pitagóricas:</strong> intenta ajustar los catetos a valores enteros (como 3 y 4) para ver aparecer áreas exactas (9 + 16 = 25).',
          '<strong>Conecta con la sección 01:</strong> relaciona esta construcción con el caso n = 2 del Último Teorema de Fermat.'
        ]
      },
      {
        id: 'bcntamjc',
        pill: 'Construcción 4 de 4 · Geometría constructiva',
        title: 'Formas de construir geométricamente triángulos rectángulos',
        url: 'https://www.geogebra.org/classic/bcntamjc',
        desc: 'En geometría dinámica no basta con colocar puntos «a ojo» para que un ángulo parezca recto: un triángulo rectángulo bien construido debe conservar sus 90° aunque movamos sus vértices. Aquí comparamos dos métodos geométricos para lograrlo: la <strong>Forma 1</strong> utiliza rectas perpendiculares en el vértice A, mientras que la <strong>Forma 2</strong> construye el triángulo sobre una semicircunferencia tomando su diámetro como hipotenusa, garantizando el ángulo recto en cualquier punto del arco.',
        guide: [
          '<strong>Prueba del arrastre:</strong> mueve los vértices azules en ambas figuras y comprueba que tanto α como β permanecen siempre fijos en 90°.',
          '<strong>Compara los dos métodos:</strong> en el primero fijas la perpendicularidad de los catetos; en el segundo fijas la hipotenusa DE y el vértice F se mueve libremente por la semicircunferencia.',
          '<strong>Aplicación práctica:</strong> reflexiona sobre en qué tipo de problemas geométricos conviene construir el triángulo a partir de los catetos frente a hacerlo a partir de la hipotenusa.'
        ]
      }
    ];

    var frameShell = document.getElementById('ggbFrameShell');
    var activeIdx = 0;
    var lastRenderedWidth = 0;
    var resizeTimer = null;

    function getEmbedDimensions() {
      var rawW = frameShell ? frameShell.clientWidth : 0;
      if (!rawW || rawW < 280) {
        rawW = Math.min(window.innerWidth - 64, 1080);
      }
      var w = Math.max(320, Math.floor(rawW));
      var h = w < 640 ? 440 : 620;
      return { w: w, h: h };
    }

    function buildGeogebraUrl(id, w, h) {
      return (
        'https://www.geogebra.org/material/iframe/id/' + id +
        '/width/' + w +
        '/height/' + h +
        '/border/ffffff/sfsb/true/smb/false/stb/false/stbh/false/ai/false/asb/false/sri/true/rc/false/ld/false/sdz/true/ctl/false'
      );
    }

    function loadItem(idx, forceReload) {
      var item = items[idx];
      if (!item) return;
      activeIdx = idx;

      tabs.forEach(function (tab, i) {
        var isActive = i === idx;
        tab.classList.toggle('active', isActive);
        tab.setAttribute('aria-selected', String(isActive));
      });

      pillEl.textContent = item.pill;
      titleEl.textContent = item.title;
      openLink.href = item.url;
      descEl.innerHTML = item.desc;
      guideEl.innerHTML = item.guide.map(function (g) { return '<li>' + g + '</li>'; }).join('');

      var dims = getEmbedDimensions();
      lastRenderedWidth = dims.w;
      iframe.style.height = dims.h + 'px';

      var targetSrc = buildGeogebraUrl(item.id, dims.w, dims.h);
      if (forceReload) {
        iframe.src = 'about:blank';
        setTimeout(function () {
          iframe.src = targetSrc;
        }, 60);
      } else if (iframe.getAttribute('src') !== targetSrc) {
        iframe.src = targetSrc;
      }
    }

    tabs.forEach(function (tab) {
      tab.addEventListener('click', function () {
        var idx = parseInt(tab.getAttribute('data-ggb-idx'), 10);
        loadItem(idx, false);
      });
    });

    if (resetBtn) {
      resetBtn.addEventListener('click', function () {
        loadItem(activeIdx, true);
      });
    }

    window.addEventListener('resize', function () {
      clearTimeout(resizeTimer);
      resizeTimer = setTimeout(function () {
        var dims = getEmbedDimensions();
        if (Math.abs(dims.w - lastRenderedWidth) > 50) {
          loadItem(activeIdx, false);
        }
      }, 300);
    });

    requestAnimationFrame(function () {
      loadItem(0, false);
    });
  }

})();
