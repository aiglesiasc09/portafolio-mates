(function () {
  /* Lista ordenada de archivos dentro de la carpeta secciones/
     Si en el futuro creas una diapositiva nueva, añade aquí su nombre de archivo. */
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

  /* Carga todas las secciones en orden y las ensambla en una sola página lineal */
  Promise.all(
    SECTION_FILES.map(function (file) {
      return fetch('./secciones/' + file).then(function (res) {
        if (!res.ok) throw new Error('No se pudo cargar ' + file);
        return res.text();
      });
    })
  )
    .then(function (htmlFragments) {
      appContent.innerHTML = htmlFragments.join('\n');
      initNavigation();
      initCollatzLab();

      if (window.location.hash) {
        var initialTarget = document.querySelector(window.location.hash);
        if (initialTarget) initialTarget.scrollIntoView({ behavior: 'smooth', block: 'start' });
      }
    })
    .catch(function (err) {
      appContent.innerHTML =
        '<div class="loading-box">' +
          '<p>No se pudieron cargar los archivos de la carpeta <code>secciones/</code>.</p>' +
          '<p style="margin-top:10px;font-weight:500;font-size:0.9rem;color:#45475a;">' +
            'Si has abierto <code>index.html</code> haciendo doble clic desde tu ordenador, es normal por seguridad del navegador. ' +
            'Al subirlo a <strong>GitHub Pages</strong> cargará todo automáticamente.' +
          '</p>' +
        '</div>';
      console.error(err);
    });

  /* ================= NAVEGACIÓN, DESPLEGABLE Y SCROLL ================= */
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

  /* ================= LABORATORIO INTERACTIVO DE COLLATZ (1–100) ================= */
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
})();
