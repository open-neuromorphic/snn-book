/* Progressive enhancement for fig:hw-energy-calculator.
 *
 * The static SVG is the print/PDF and no-JavaScript worked example. On the
 * website this module replaces it with a four-layer SENeCA IF energy estimate.
 */


var SYNAPTIC_MODES = [
  {
    id: 'bf16',
    label: 'BF16',
    picojoules: 12.7,
    description: 'BF16 weights and accumulation.'
  },
  {
    id: 'int8',
    label: 'INT8 weights → BF16 accumulation',
    picojoules: 11.95,
    description: 'INT8 weights are unpacked and converted for BF16 accumulation.'
  },
  {
    id: 'int4',
    label: 'INT4 weights → BF16 accumulation',
    picojoules: 11.03,
    description: 'INT4 weights are unpacked and converted for BF16 accumulation.'
  },
  {
    id: 'int4-integer',
    label: 'INT4 weights + INT8 integer accumulation',
    picojoules: 5.63,
    description: 'INT4 weights use an INT8 neuron state and integer arithmetic.'
  }
];
var DEFAULT_SYNAPTIC_MODE = 'bf16';
var INPUT_EVENT_HANDLING_PJ = 600;
var NEURON_TIMESTEP_PJ = 12.1;
var OUTPUT_EVENT_PJ = 100;
var TIME_STEP_SECONDS = 0.01;
var STATIC_POWER_WATTS = 30e-6;
var STATIC_ENERGY_PJ = STATIC_POWER_WATTS * TIME_STEP_SECONDS * 1e12;
var DEFAULT_NEURONS = [256, 128, 64, 10];
var DEFAULT_DENSITY = [10, 10, 10, 10];
var MAX_NEURONS = 1000000;
var instanceCount = 0;

function topLevelFallback(image, figure) {
  var candidate = image.closest('picture') || image.closest('a') || image;
  if (!figure.contains(candidate)) return image;
  return candidate;
}

function formatSignificant(value, digits) {
  if (!Number.isFinite(value)) return '—';
  return new Intl.NumberFormat(undefined, {
    maximumSignificantDigits: digits || 4
  }).format(value);
}

function formatCount(value) {
  if (!Number.isFinite(value)) return '—';
  return new Intl.NumberFormat(undefined, {
    maximumFractionDigits: value < 100000 ? 1 : 0
  }).format(value);
}

function formatEnergy(picojoules) {
  var value = picojoules;
  var unit = 'pJ';

  if (picojoules >= 1e9) {
    value = picojoules / 1e9;
    unit = 'mJ';
  } else if (picojoules >= 1e6) {
    value = picojoules / 1e6;
    unit = 'µJ';
  } else if (picojoules >= 1e3) {
    value = picojoules / 1e3;
    unit = 'nJ';
  }

  return formatSignificant(value, 4) + ' ' + unit;
}

function formatPower(picojoulesPerStep) {
  var watts = picojoulesPerStep * 1e-12 / TIME_STEP_SECONDS;
  var value = watts;
  var unit = 'W';

  if (watts < 1e-9) {
    value = watts * 1e12;
    unit = 'pW';
  } else if (watts < 1e-6) {
    value = watts * 1e9;
    unit = 'nW';
  } else if (watts < 1e-3) {
    value = watts * 1e6;
    unit = 'µW';
  } else if (watts < 1) {
    value = watts * 1e3;
    unit = 'mW';
  }

  return formatSignificant(value, 4) + ' ' + unit;
}

function layerMarkup(index, suffix) {
  var layerNumber = index + 1;
  var neuronId = 'seneca-neurons-' + layerNumber + '-' + suffix;
  var densityId = 'seneca-density-' + layerNumber + '-' + suffix;
  var densityOutputId = 'seneca-density-output-' + layerNumber + '-' + suffix;

  return [
    '<fieldset class="seneca-energy-layer">',
    '  <legend>Layer ' + layerNumber + '</legend>',
    '  <div class="seneca-energy-field">',
    '    <label for="' + neuronId + '">Neurons</label>',
    '    <input class="seneca-energy-neurons" id="' + neuronId + '" type="number" inputmode="numeric" min="1" max="' + MAX_NEURONS + '" step="1" value="' + DEFAULT_NEURONS[index] + '">',
    '  </div>',
    '  <div class="seneca-energy-field">',
    '    <label class="seneca-energy-density-heading" for="' + densityId + '">Spike density</label>',
    '    <div class="seneca-energy-density-controls">',
    '      <input class="seneca-energy-density" id="' + densityId + '" type="range" min="0" max="100" step="1" value="' + DEFAULT_DENSITY[index] + '" aria-valuetext="' + DEFAULT_DENSITY[index] + ' percent firing">',
    '      <output class="seneca-energy-density-value" id="' + densityOutputId + '" for="' + densityId + '">' + DEFAULT_DENSITY[index] + '%</output>',
    '    </div>',
    '  </div>',
    '</fieldset>'
  ].join('');
}

function synapticModeMarkup() {
  return SYNAPTIC_MODES.map(function (mode) {
    var selected = mode.id === DEFAULT_SYNAPTIC_MODE ? ' selected' : '';
    return '<option value="' + mode.id + '"' + selected + '>' + mode.label + '</option>';
  }).join('');
}

function enhanceFigure(figure) {
  if (!figure || figure.querySelector('.seneca-energy-calculator')) return;

  var fallbackImage = figure.querySelector('img');
  if (!fallbackImage) return;

  instanceCount += 1;
  var suffix = String(instanceCount);
  var totalId = 'seneca-energy-total-' + suffix;
  var modeId = 'seneca-energy-mode-' + suffix;

  var calculator = document.createElement('section');
  calculator.className = 'seneca-energy-calculator';
  calculator.hidden = true;
  calculator.setAttribute('aria-label', 'Interactive SENeCA energy calculator');
  calculator.innerHTML = [
    '<form class="seneca-energy-form" novalidate>',
    '  <div class="seneca-energy-mode-row">',
    '    <div class="seneca-energy-mode-field">',
    '      <label for="' + modeId + '">Synaptic weight / accumulation precision</label>',
    '      <select class="seneca-energy-mode" id="' + modeId + '">',
    synapticModeMarkup(),
    '      </select>',
    '    </div>',
    '  </div>',
    '  <div class="seneca-energy-layers">',
    DEFAULT_NEURONS.map(function (_, index) { return layerMarkup(index, suffix); }).join(''),
    '  </div>',
    '</form>',
    '<div class="seneca-energy-results">',
    '  <div class="seneca-energy-primary">',
    '    <span class="seneca-energy-result-label">Estimated total energy</span>',
    '    <output class="seneca-energy-total" id="' + totalId + '" aria-live="polite"></output>',
    '    <span class="seneca-energy-per-step">per 10 ms time step</span>',
    '    <span class="seneca-energy-power-label">Average total power</span>',
    '    <output class="seneca-energy-power" data-seneca-power></output>',
    '    <span class="seneca-energy-comparison" data-seneca-comparison></span>',
    '  </div>',
    '  <div class="seneca-energy-chart">',
    '    <div class="seneca-energy-chart-heading">',
    '      <span class="seneca-energy-chart-title">Share of estimated total energy</span>',
    '    </div>',
    '    <div class="seneca-energy-track" data-seneca-track role="img">',
    '      <span class="seneca-energy-segment seneca-energy-segment-handling" data-seneca-segment="handling"></span>',
    '      <span class="seneca-energy-segment seneca-energy-segment-synaptic" data-seneca-segment="synaptic"></span>',
    '      <span class="seneca-energy-segment seneca-energy-segment-floor" data-seneca-segment="floor"></span>',
    '      <span class="seneca-energy-segment seneca-energy-segment-spike" data-seneca-segment="spike"></span>',
    '      <span class="seneca-energy-segment seneca-energy-segment-static" data-seneca-segment="static"></span>',
    '    </div>',
    '    <div class="seneca-energy-breakdown">',
    '      <div class="seneca-energy-breakdown-item">',
    '        <span class="seneca-energy-breakdown-label"><span class="seneca-energy-swatch seneca-energy-swatch-handling" aria-hidden="true"></span><span>Input-event handling (0.6 nJ)</span></span>',
    '        <output class="seneca-energy-breakdown-value" data-seneca-value="handling"></output>',
    '      </div>',
    '      <div class="seneca-energy-breakdown-item">',
    '        <span class="seneca-energy-breakdown-label"><span class="seneca-energy-swatch seneca-energy-swatch-synaptic" aria-hidden="true"></span><span>Synaptic integration <span data-seneca-cost="synaptic"></span></span></span>',
    '        <output class="seneca-energy-breakdown-value" data-seneca-value="synaptic"></output>',
    '      </div>',
    '      <div class="seneca-energy-breakdown-item">',
    '        <span class="seneca-energy-breakdown-label"><span class="seneca-energy-swatch seneca-energy-swatch-floor" aria-hidden="true"></span><span>Activation / leak (12.1 pJ)</span></span>',
    '        <output class="seneca-energy-breakdown-value" data-seneca-value="floor"></output>',
    '      </div>',
    '      <div class="seneca-energy-breakdown-item">',
    '        <span class="seneca-energy-breakdown-label"><span class="seneca-energy-swatch seneca-energy-swatch-spike" aria-hidden="true"></span><span>Output event generation (0.1 nJ)</span></span>',
    '        <output class="seneca-energy-breakdown-value" data-seneca-value="spike"></output>',
    '      </div>',
    '      <div class="seneca-energy-breakdown-item">',
    '        <span class="seneca-energy-breakdown-label"><span class="seneca-energy-swatch seneca-energy-swatch-static" aria-hidden="true"></span><span>Core static power (30 µW)</span></span>',
    '        <output class="seneca-energy-breakdown-value" data-seneca-value="static"></output>',
    '      </div>',
    '    </div>',
    '  </div>',
    '</div>'
  ].join('');

  var caption = figure.querySelector('figcaption');
  if (caption) {
    figure.insertBefore(calculator, caption);
  } else {
    figure.appendChild(calculator);
  }

  var fallback = topLevelFallback(fallbackImage, figure);
  fallback.classList.add('seneca-energy-static-fallback');
  fallback.setAttribute('hidden', '');
  fallback.style.display = 'none';
  if (fallbackImage !== fallback) {
    fallbackImage.setAttribute('hidden', '');
    fallbackImage.style.display = 'none';
  }

  var form = calculator.querySelector('.seneca-energy-form');
  var modeSelect = calculator.querySelector('.seneca-energy-mode');
  var neuronInputs = Array.prototype.slice.call(calculator.querySelectorAll('.seneca-energy-neurons'));
  var densityInputs = Array.prototype.slice.call(calculator.querySelectorAll('.seneca-energy-density'));
  var densityOutputs = Array.prototype.slice.call(calculator.querySelectorAll('.seneca-energy-density-value'));
  var totalOutput = calculator.querySelector('.seneca-energy-total');
  var powerOutput = calculator.querySelector('[data-seneca-power]');
  var comparisonOutput = calculator.querySelector('[data-seneca-comparison]');
  var synapticCostOutput = calculator.querySelector('[data-seneca-cost="synaptic"]');
  var track = calculator.querySelector('[data-seneca-track]');
  var segments = {
    handling: calculator.querySelector('[data-seneca-segment="handling"]'),
    synaptic: calculator.querySelector('[data-seneca-segment="synaptic"]'),
    floor: calculator.querySelector('[data-seneca-segment="floor"]'),
    spike: calculator.querySelector('[data-seneca-segment="spike"]'),
    static: calculator.querySelector('[data-seneca-segment="static"]')
  };
  var breakdownValues = {
    handling: calculator.querySelector('[data-seneca-value="handling"]'),
    synaptic: calculator.querySelector('[data-seneca-value="synaptic"]'),
    floor: calculator.querySelector('[data-seneca-value="floor"]'),
    spike: calculator.querySelector('[data-seneca-value="spike"]'),
    static: calculator.querySelector('[data-seneca-value="static"]')
  };

  function readNeuronCounts() {
    var valid = true;
    var counts = neuronInputs.map(function (input) {
      var value = Number(input.value);
      var isValid = input.value.trim() !== '' && Number.isFinite(value) &&
        Number.isSafeInteger(value) && value >= 1 && value <= MAX_NEURONS;
      input.setAttribute('aria-invalid', isValid ? 'false' : 'true');
      if (!isValid) valid = false;
      return value;
    });
    return valid ? counts : null;
  }

  function showInvalidState() {
    totalOutput.textContent = 'Enter valid neuron counts';
    powerOutput.textContent = '—';
    comparisonOutput.textContent = 'Use whole numbers from 1 to ' + formatCount(MAX_NEURONS) + '.';
    track.removeAttribute('aria-label');
  }

  function update() {
    var neurons = readNeuronCounts();
    if (!neurons) {
      showInvalidState();
      return;
    }

    var synapticMode = SYNAPTIC_MODES.find(function (mode) {
      return mode.id === modeSelect.value;
    }) || SYNAPTIC_MODES[0];
    var synapticPicojoules = synapticMode.picojoules;

    var density = densityInputs.map(function (input, index) {
      var value = Math.min(100, Math.max(0, Number(input.value)));
      densityOutputs[index].textContent = formatSignificant(value, 4) + '%';
      input.setAttribute('aria-valuetext', formatSignificant(value, 4) + ' percent firing');
      return value;
    });
    var activity = density.map(function (value) {
      return Math.min(1, Math.max(0, value / 100));
    });
    var activeNeurons = neurons.map(function (count, index) {
      return count * activity[index];
    });

    var synapticOperations = [0, 1, 2].map(function (index) {
      return activeNeurons[index] * neurons[index + 1];
    });
    var synapticEnergy = synapticOperations.reduce(function (sum, count) {
      return sum + count * synapticPicojoules;
    }, 0);
    var handledInputEvents = activeNeurons[0] + activeNeurons[1] + activeNeurons[2];
    var inputEventHandlingEnergy = handledInputEvents * INPUT_EVENT_HANDLING_PJ;
    var neuronUpdates = neurons.reduce(function (sum, count) { return sum + count; }, 0);
    var floorEnergy = neuronUpdates * NEURON_TIMESTEP_PJ;
    var outputEvents = activeNeurons.reduce(function (sum, count) { return sum + count; }, 0);
    var outputEventEnergy = outputEvents * OUTPUT_EVENT_PJ;
    var dynamicEnergy = inputEventHandlingEnergy + synapticEnergy + floorEnergy + outputEventEnergy;
    var totalEnergy = dynamicEnergy + STATIC_ENERGY_PJ;

    var denseSynapticOperations = neurons[0] * neurons[1] +
      neurons[1] * neurons[2] + neurons[2] * neurons[3];
    var denseHandledInputEvents = neurons[0] + neurons[1] + neurons[2];
    var denseInputEventHandlingEnergy = denseHandledInputEvents * INPUT_EVENT_HANDLING_PJ;
    var denseDynamicEnergy = denseSynapticOperations * synapticPicojoules +
      denseInputEventHandlingEnergy + floorEnergy + neuronUpdates * OUTPUT_EVENT_PJ;
    var denseEnergy = denseDynamicEnergy + STATIC_ENERGY_PJ;
    var currentPercent = denseEnergy > 0 ? totalEnergy / denseEnergy * 100 : 0;
    var savingPercent = Math.max(0, 100 - currentPercent);
    var scale = totalEnergy > 0 ? totalEnergy : 1;

    totalOutput.textContent = formatEnergy(totalEnergy);
    powerOutput.textContent = formatPower(totalEnergy);
    comparisonOutput.textContent = formatSignificant(savingPercent, 3) + '% below the zero-sparsity case';
    synapticCostOutput.textContent = '(' + formatSignificant(synapticPicojoules, 4) + ' pJ)';

    segments.handling.style.width = (inputEventHandlingEnergy / scale * 100) + '%';
    segments.synaptic.style.width = (synapticEnergy / scale * 100) + '%';
    segments.floor.style.width = (floorEnergy / scale * 100) + '%';
    segments.spike.style.width = (outputEventEnergy / scale * 100) + '%';
    segments.static.style.width = (STATIC_ENERGY_PJ / scale * 100) + '%';
    breakdownValues.handling.textContent = formatEnergy(inputEventHandlingEnergy);
    breakdownValues.synaptic.textContent = formatEnergy(synapticEnergy);
    breakdownValues.floor.textContent = formatEnergy(floorEnergy);
    breakdownValues.spike.textContent = formatEnergy(outputEventEnergy);
    breakdownValues.static.textContent = formatEnergy(STATIC_ENERGY_PJ);

    track.setAttribute('aria-label', 'Estimated total energy is ' + formatEnergy(totalEnergy) +
      ' per 10 millisecond time step, corresponding to ' + formatPower(totalEnergy) +
      ' average total power, which is ' + formatSignificant(savingPercent, 3) +
      '% below the zero-sparsity case of ' + formatEnergy(denseEnergy) +
      '. Input-event handling uses ' + formatEnergy(inputEventHandlingEnergy) +
      ', the selected ' + synapticMode.label + ' mode makes synaptic integration use ' + formatEnergy(synapticEnergy) +
      ', activation and leak updates use ' + formatEnergy(floorEnergy) +
      ', output event generation uses ' + formatEnergy(outputEventEnergy) +
      ', and the fixed single-core static term uses ' + formatEnergy(STATIC_ENERGY_PJ) + '.');
  }

  form.addEventListener('submit', function (event) { event.preventDefault(); });
  form.addEventListener('input', update);
  modeSelect.addEventListener('change', update);
  neuronInputs.forEach(function (input, index) {
    input.addEventListener('change', function () {
      var value = Number(input.value);
      if (!Number.isFinite(value)) value = DEFAULT_NEURONS[index];
      value = Math.min(MAX_NEURONS, Math.max(1, Math.round(value)));
      input.value = String(value);
      update();
    });
  });

  update();
  figure.classList.add('hw-energy-calculator-enhanced');

  function revealCalculator() {
    calculator.hidden = false;
  }

  revealCalculator();
}

function initializeFigures() {
  document.querySelectorAll(
    'figure.hw-energy-calculator-interactive, figure#fig-hw-energy-calculator'
  ).forEach(enhanceFigure);
}

var STYLE_ID = 'hw-energy-calculator-styles';
var CSS = "/* Interactive companion to fig:hw-energy-calculator. The SVG remains the\n   no-JavaScript and print/PDF worked example. */\n\nfigure.hw-energy-calculator-interactive {\n  margin-left: auto;\n  margin-right: auto;\n  max-width: 980px;\n  width: 80%;\n}\n\n.seneca-energy-calculator {\n  --seneca-text: #243449;\n  --seneca-muted: #5c697a;\n  --seneca-surface: #f6f8fa;\n  --seneca-layer-surface: #eef5fc;\n  --seneca-border: #b6c0cc;\n  --seneca-input: #ffffff;\n  --seneca-handling: #a43d59;\n  --seneca-synaptic: #3977b9;\n  --seneca-floor: #d7671f;\n  --seneca-spike: #2e8259;\n  --seneca-static: #7359a5;\n  --seneca-saved: #e2e7ed;\n  color-scheme: light dark;\n  --seneca-text: light-dark(#243449, #edf2f7);\n  --seneca-muted: light-dark(#5c697a, #c3ccd8);\n  --seneca-surface: light-dark(#f6f8fa, #17202b);\n  --seneca-layer-surface: light-dark(#eef5fc, #14283c);\n  --seneca-border: light-dark(#b6c0cc, #586779);\n  --seneca-input: light-dark(#ffffff, #101821);\n  --seneca-handling: light-dark(#a43d59, #e07c96);\n  --seneca-synaptic: light-dark(#3977b9, #70a9e3);\n  --seneca-floor: light-dark(#d7671f, #f19a5f);\n  --seneca-spike: light-dark(#2e8259, #66c291);\n  --seneca-static: light-dark(#7359a5, #b59ae6);\n  --seneca-saved: light-dark(#e2e7ed, #344252);\n\n  box-sizing: border-box;\n  color: var(--seneca-text);\n  font-family: 'DejaVu Sans', Verdana, Geneva, Tahoma, sans-serif;\n  margin: 0.4rem auto 0.8rem;\n  max-width: 980px;\n  text-align: left;\n  width: 100%;\n}\n\n.seneca-energy-calculator *,\n.seneca-energy-calculator *::before,\n.seneca-energy-calculator *::after {\n  box-sizing: border-box;\n}\n\n.seneca-energy-mode-row {\n  margin-bottom: 0.8rem;\n  max-width: 32rem;\n}\n\n.seneca-energy-mode-field {\n  display: grid;\n  gap: 0.28rem;\n  min-width: 0;\n}\n\n.seneca-energy-mode-field label {\n  color: var(--seneca-text);\n  font-size: 0.82rem;\n  font-weight: 600;\n}\n\n.seneca-energy-mode {\n  background: var(--seneca-input);\n  border: 1px solid var(--seneca-border);\n  border-radius: 0.3rem;\n  color: var(--seneca-text);\n  font: inherit;\n  font-size: 0.88rem;\n  min-height: 2.2rem;\n  min-width: 0;\n  padding: 0.35rem 2rem 0.35rem 0.45rem;\n  width: 100%;\n}\n\n.seneca-energy-layer legend {\n  color: var(--seneca-text);\n  font-size: 0.95rem;\n  font-weight: 600;\n  padding: 0 0.25rem;\n}\n\n.seneca-energy-layer legend::before {\n  align-items: center;\n  background: var(--seneca-synaptic);\n  border-radius: 50%;\n  color: #ffffff;\n  content: counter(seneca-layer);\n  display: inline-flex;\n  font-size: 0.78rem;\n  height: 1.35rem;\n  justify-content: center;\n  margin-right: 0.35rem;\n  width: 1.35rem;\n}\n\n.seneca-energy-layers {\n  border: 0;\n  counter-reset: seneca-layer;\n  display: grid;\n  gap: 0.75rem;\n  grid-template-columns: repeat(4, minmax(0, 1fr));\n  margin: 0 0 1.1rem;\n  padding: 0;\n}\n\n.seneca-energy-layer {\n  background: var(--seneca-layer-surface);\n  border: 1px solid var(--seneca-border);\n  border: 1px solid color-mix(in srgb, var(--seneca-synaptic) 68%, var(--seneca-border));\n  border-radius: 0.55rem;\n  counter-increment: seneca-layer;\n  min-width: 0;\n  overflow: hidden;\n  padding: 0.7rem 0.75rem 0.75rem;\n}\n\n.seneca-energy-layer-index {\n  display: none;\n}\n\n.seneca-energy-field {\n  display: grid;\n  gap: 0.28rem;\n  margin-top: 0.45rem;\n  min-width: 0;\n}\n\n.seneca-energy-field label {\n  color: var(--seneca-text);\n  font-size: 0.82rem;\n  font-weight: 600;\n}\n\n.seneca-energy-neurons {\n  background: var(--seneca-input);\n  border: 1px solid var(--seneca-border);\n  border-radius: 0.3rem;\n  color: var(--seneca-text);\n  font: inherit;\n  font-size: 0.92rem;\n  min-height: 2.2rem;\n  min-width: 0;\n  padding: 0.35rem 0.45rem;\n  width: 100%;\n}\n\n.seneca-energy-neurons:focus-visible,\n.seneca-energy-density:focus-visible,\n.seneca-energy-mode:focus-visible {\n  outline: 2px solid color-mix(in srgb, var(--seneca-synaptic) 72%, transparent);\n  outline-offset: 2px;\n}\n\n.seneca-energy-neurons[aria-invalid=\"true\"] {\n  border-color: #b42318;\n}\n\n.seneca-energy-density-heading {\n  color: var(--seneca-text);\n  display: block;\n  font-size: 0.72rem;\n  font-weight: 600;\n  white-space: nowrap;\n}\n\n.seneca-energy-density-controls {\n  align-items: center;\n  display: grid;\n  gap: 0.4rem;\n  grid-template-columns: minmax(0, 1fr) 2.6rem;\n  min-width: 0;\n  width: 100%;\n}\n\n.seneca-energy-density-value {\n  color: var(--seneca-text);\n  font-size: 0.72rem;\n  font-variant-numeric: tabular-nums;\n  font-weight: 600;\n  line-height: 1;\n  margin: 0;\n  text-align: right;\n  white-space: nowrap;\n}\n\n.seneca-energy-density {\n  -webkit-appearance: none;\n  appearance: none;\n  accent-color: var(--seneca-synaptic);\n  background: transparent;\n  cursor: pointer;\n  display: block;\n  height: 1.4rem;\n  margin: 0;\n  max-width: 100%;\n  min-width: 0;\n  width: 100%;\n}\n\n.seneca-energy-density::-webkit-slider-runnable-track {\n  background: color-mix(in srgb, var(--seneca-border) 70%, transparent);\n  border-radius: 999px;\n  height: 0.35rem;\n}\n\n.seneca-energy-density::-moz-range-track {\n  background: color-mix(in srgb, var(--seneca-border) 70%, transparent);\n  border-radius: 999px;\n  height: 0.35rem;\n}\n\n.seneca-energy-density::-webkit-slider-thumb {\n  -webkit-appearance: none;\n  appearance: none;\n  background: var(--seneca-synaptic);\n  border: 0;\n  border-radius: 50%;\n  height: 0.9rem;\n  margin-top: -0.28rem;\n  width: 0.9rem;\n}\n\n.seneca-energy-density::-moz-range-thumb {\n  background: var(--seneca-synaptic);\n  border: 0;\n  border-radius: 50%;\n  height: 0.9rem;\n  width: 0.9rem;\n}\n\n.seneca-energy-results {\n  align-items: stretch;\n  background: var(--seneca-surface);\n  border: 1px solid var(--seneca-border);\n  border-radius: 0.65rem;\n  display: grid;\n  gap: 1rem;\n  grid-template-columns: minmax(12rem, 0.72fr) minmax(0, 1.5fr);\n  padding: 1rem;\n}\n\n.seneca-energy-primary {\n  border-right: 1px solid var(--seneca-border);\n  display: flex;\n  flex-direction: column;\n  justify-content: center;\n  min-width: 0;\n  padding-right: 1rem;\n}\n\n.seneca-energy-result-label {\n  color: var(--seneca-text);\n  font-size: 0.88rem;\n  font-weight: 600;\n}\n\n.seneca-energy-total {\n  color: var(--seneca-text);\n  font-size: clamp(1.65rem, 4.5vw, 2.35rem);\n  font-variant-numeric: tabular-nums;\n  font-weight: 600;\n  line-height: 1.15;\n  margin-top: 0.22rem;\n  overflow-wrap: anywhere;\n}\n\n.seneca-energy-per-step,\n.seneca-energy-comparison {\n  color: var(--seneca-muted);\n  font-size: 0.82rem;\n}\n\n.seneca-energy-comparison {\n  margin-top: 0.55rem;\n}\n\n.seneca-energy-power-label {\n  color: var(--seneca-muted);\n  font-size: 0.78rem;\n  font-weight: 600;\n  margin-top: 0.65rem;\n}\n\n.seneca-energy-power {\n  color: var(--seneca-text);\n  font-size: 1.15rem;\n  font-variant-numeric: tabular-nums;\n  font-weight: 600;\n  margin-top: 0.08rem;\n}\n\n.seneca-energy-chart {\n  align-self: center;\n  min-width: 0;\n}\n\n.seneca-energy-chart-heading {\n  align-items: baseline;\n  display: flex;\n  flex-wrap: wrap;\n  gap: 0.3rem 0.7rem;\n  justify-content: space-between;\n  margin-bottom: 0.4rem;\n}\n\n.seneca-energy-chart-title {\n  color: var(--seneca-text);\n  font-size: 0.85rem;\n  font-weight: 600;\n}\n\n.seneca-energy-dense-value {\n  color: var(--seneca-muted);\n  font-size: 0.78rem;\n  font-variant-numeric: tabular-nums;\n}\n\n.seneca-energy-track {\n  background: color-mix(in srgb, var(--seneca-border) 35%, transparent);\n  border-radius: 0.36rem;\n  display: flex;\n  height: 1.75rem;\n  overflow: hidden;\n  position: relative;\n  width: 100%;\n}\n\n.seneca-energy-segment {\n  display: block;\n  flex: 0 0 auto;\n  height: 100%;\n  min-width: 0;\n  transition: width 160ms ease;\n}\n\n.seneca-energy-segment-synaptic {\n  background: var(--seneca-synaptic);\n}\n\n.seneca-energy-segment-handling {\n  background: var(--seneca-handling);\n}\n\n.seneca-energy-segment-floor {\n  background: var(--seneca-floor);\n}\n\n.seneca-energy-segment-spike {\n  background: var(--seneca-spike);\n}\n\n.seneca-energy-segment-static {\n  background: var(--seneca-static);\n}\n\n.seneca-energy-breakdown {\n  display: grid;\n  gap: 0.55rem 0.75rem;\n  grid-template-columns: repeat(3, minmax(0, 1fr));\n  margin-top: 0.65rem;\n}\n\n.seneca-energy-breakdown-item {\n  min-width: 0;\n}\n\n.seneca-energy-breakdown-label {\n  align-items: flex-start;\n  color: var(--seneca-muted);\n  display: flex;\n  font-size: 0.72rem;\n  gap: 0.35rem;\n  line-height: 1.3;\n  min-height: 2.1rem;\n}\n\n.seneca-energy-breakdown-label > span:last-child {\n  min-width: 0;\n}\n\n.seneca-energy-swatch {\n  border-radius: 50%;\n  display: inline-block;\n  flex: 0 0 auto;\n  height: 0.62rem;\n  width: 0.62rem;\n}\n\n.seneca-energy-swatch-synaptic {\n  background: var(--seneca-synaptic);\n}\n\n.seneca-energy-swatch-handling {\n  background: var(--seneca-handling);\n}\n\n.seneca-energy-swatch-floor {\n  background: var(--seneca-floor);\n}\n\n.seneca-energy-swatch-spike {\n  background: var(--seneca-spike);\n}\n\n.seneca-energy-swatch-static {\n  background: var(--seneca-static);\n}\n\n.seneca-energy-breakdown-value {\n  color: var(--seneca-text);\n  display: block;\n  font-size: 0.9rem;\n  font-variant-numeric: tabular-nums;\n  font-weight: 600;\n  margin-top: 0.18rem;\n  overflow-wrap: anywhere;\n}\n\nfigure.hw-energy-calculator-enhanced .seneca-energy-static-fallback {\n  display: none !important;\n}\n\n@media (max-width: 760px) {\n  .seneca-energy-layers {\n    grid-template-columns: repeat(2, minmax(0, 1fr));\n  }\n\n  .seneca-energy-results {\n    grid-template-columns: minmax(0, 1fr);\n  }\n\n  .seneca-energy-primary {\n    border-bottom: 1px solid var(--seneca-border);\n    border-right: 0;\n    padding: 0 0 0.85rem;\n  }\n\n  .seneca-energy-breakdown {\n    grid-template-columns: repeat(2, minmax(0, 1fr));\n  }\n}\n\n@media (max-width: 480px) {\n  .seneca-energy-layers,\n  .seneca-energy-breakdown {\n    grid-template-columns: minmax(0, 1fr);\n  }\n}\n\n@media (prefers-reduced-motion: reduce) {\n  .seneca-energy-segment {\n    transition: none;\n  }\n}\n\n@media print {\n  figure.hw-energy-calculator-interactive .seneca-energy-calculator {\n    display: none !important;\n  }\n\n  figure.hw-energy-calculator-interactive .seneca-energy-static-fallback {\n    display: block !important;\n  }\n}\n";
var booted = false;

function boot() {
  if (!document.getElementById(STYLE_ID)) {
    var style = document.createElement('style');
    style.id = STYLE_ID;
    style.textContent = CSS;
    document.head.appendChild(style);
  }
  initializeFigures();
  if (booted) return;
  booted = true;
  // The theme re-renders the article on client-side navigation; re-scan so a
  // freshly rendered figure is enhanced again (enhanceFigure skips done ones).
  new MutationObserver(initializeFigures)
    .observe(document.documentElement, { childList: true, subtree: true });
}

// Loaded by the {anywidget} block placed before the figure. The widget's own
// element stays empty: on the web it enhances the neighbouring MyST figure in
// place, so caption, label and numbering are untouched; the PDF export drops
// the {anywidget} block and keeps the static SVG figure.
export default {
  render: function () { boot(); }
};
