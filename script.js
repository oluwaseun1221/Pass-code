(function(){
  const SETS = {
    upper: "ABCDEFGHIJKLMNOPQRSTUVWXYZ",
    lower: "abcdefghijklmnopqrstuvwxyz",
    digits: "0123456789",
    symbols: "!@#$%^&*()-_=+[]{};:,.<>?/"
  };
  const AMBIGUOUS = /[il1Lo0O]/;

  const state = {
    length: 16,
    upper: true,
    lower: true,
    digits: true,
    symbols: true,
    excludeAmbiguous: false
  };

  const pwText = document.getElementById('pwText');
  const lengthSlider = document.getElementById('lengthSlider');
  const lenValue = document.getElementById('lenValue');
  const copyBtn = document.getElementById('copyBtn');
  const generateBtn = document.getElementById('generateBtn');
  const meterSegs = document.querySelectorAll('.meter-seg');
  const meterText = document.getElementById('meterText');
  const statusDot = document.getElementById('statusDot');
  const ambRow = document.getElementById('t-ambiguous');

  const toggleEls = {
    upper: document.getElementById('t-upper'),
    lower: document.getElementById('t-lower'),
    digits: document.getElementById('t-digits'),
    symbols: document.getElementById('t-symbols')
  };

  function secureRandomInt(max){
    const arr = new Uint32Array(1);
    const limit = Math.floor(0xFFFFFFFF / max) * max;
    let val;
    do { crypto.getRandomValues(arr); val = arr[0]; } while (val >= limit);
    return val % max;
  }

  function buildPool(){
    let pool = "";
    if(state.upper) pool += SETS.upper;
    if(state.lower) pool += SETS.lower;
    if(state.digits) pool += SETS.digits;
    if(state.symbols) pool += SETS.symbols;
    if(state.excludeAmbiguous) pool = pool.split('').filter(c => !AMBIGUOUS.test(c)).join('');
    return pool;
  }

  function generate(){
    const pool = buildPool();
    if(!pool){
      pwText.textContent = "Select at least one character set";
      pwText.style.color = "var(--danger)";
      updateMeter(0);
      return;
    }
    pwText.style.color = "";

    // Guarantee at least one char from each active set for reliability
    const activeSets = [];
    if(state.upper) activeSets.push(state.excludeAmbiguous ? SETS.upper.replace(AMBIGUOUS,'') : SETS.upper);
    if(state.lower) activeSets.push(state.excludeAmbiguous ? SETS.lower.replace(AMBIGUOUS,'') : SETS.lower);
    if(state.digits) activeSets.push(state.excludeAmbiguous ? SETS.digits.replace(AMBIGUOUS,'') : SETS.digits);
    if(state.symbols) activeSets.push(SETS.symbols);

    let chars = [];
    const len = state.length;

    activeSets.forEach(set => {
      if(set.length) chars.push(set[secureRandomInt(set.length)]);
    });
    while(chars.length < len){
      chars.push(pool[secureRandomInt(pool.length)]);
    }
    // Fisher-Yates shuffle using secure random
    for(let i = chars.length - 1; i > 0; i--){
      const j = secureRandomInt(i + 1);
      [chars[i], chars[j]] = [chars[j], chars[i]];
    }
    chars = chars.slice(0, len);

    renderPassword(chars);
    updateMeter(entropyBits(pool.length, len));
  }

  function renderPassword(chars){
    pwText.innerHTML = chars.map(c => {
      if(/[0-9]/.test(c)) return `<span class="num">${c}</span>`;
      if(SETS.symbols.includes(c)) return `<span class="sym">${escapeHtml(c)}</span>`;
      return escapeHtml(c);
    }).join('');
    pwText.dataset.raw = chars.join('');
  }

  function escapeHtml(c){
    return c.replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;');
  }

  function entropyBits(poolSize, length){
    if(poolSize <= 1) return 0;
    return Math.round(length * Math.log2(poolSize));
  }

  function updateMeter(bits){
    let level = 0;
    let label = "WEAK";
    let color = "var(--danger)";
    if(bits >= 100){ level = 4; label = "VERY STRONG"; color = "var(--accent)"; }
    else if(bits >= 70){ level = 3; label = "STRONG"; color = "var(--accent)"; }
    else if(bits >= 45){ level = 2; label = "FAIR"; color = "var(--warn)"; }
    else if(bits > 0){ level = 1; label = "WEAK"; color = "var(--danger)"; }

    meterSegs.forEach((seg, i) => {
      seg.style.background = i < level ? color : "var(--line)";
    });
    meterText.innerHTML = `${label} · <b>${bits}</b> bits`;
    statusDot.textContent = bits >= 70 ? "SECURE" : bits > 0 ? "LOW" : "IDLE";
    statusDot.style.color = bits >= 70 ? "var(--accent)" : bits > 0 ? "var(--warn)" : "var(--muted)";
  }

  function countActiveSets(){
    return [state.upper, state.lower, state.digits, state.symbols].filter(Boolean).length;
  }

  function wireToggle(el, key){
    el.addEventListener('click', () => {
      // prevent disabling the last remaining set
      if(state[key] && countActiveSets() === 1) return;
      state[key] = !state[key];
      el.classList.toggle('on', state[key]);
      generate();
    });
  }
  Object.entries(toggleEls).forEach(([key, el]) => wireToggle(el, key));

  ambRow.addEventListener('click', () => {
    state.excludeAmbiguous = !state.excludeAmbiguous;
    ambRow.classList.toggle('on', state.excludeAmbiguous);
    generate();
  });

  lengthSlider.addEventListener('input', () => {
    state.length = parseInt(lengthSlider.value, 10);
    lenValue.textContent = state.length;
    generate();
  });

  generateBtn.addEventListener('click', generate);

  copyBtn.addEventListener('click', async () => {
    const raw = pwText.dataset.raw;
    if(!raw) return;
    try{
      await navigator.clipboard.writeText(raw);
      copyBtn.classList.add('copied');
      setTimeout(() => copyBtn.classList.remove('copied'), 1200);
    }catch(e){
      const ta = document.createElement('textarea');
      ta.value = raw;
      document.body.appendChild(ta);
      ta.select();
      document.execCommand('copy');
      document.body.removeChild(ta);
      copyBtn.classList.add('copied');
      setTimeout(() => copyBtn.classList.remove('copied'), 1200);
    }
  });

  generate();
})();
