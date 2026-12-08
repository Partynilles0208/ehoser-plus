(function () {
  'use strict';

  const THEME_KEY = 'ehoser_theme';
  const THEMES = [
    { id: 'golden', name: 'ehoser+ Golden', sub: '24K Standard', a: '#fff4c2', b: '#f5b82e', c: '#b8730b', rgb: '245,184,46', bg1: '#2e1d06', bg2: '#0e0903', card1: 'rgba(28,22,12,0.92)', card2: 'rgba(13,10,5,0.95)', btnText: '#1f1100' },
    { id: 'kindly', name: 'Kindly Himmelblau', sub: 'Kinder & Jugendfreundlich', a: '#fef08a', b: '#0ea5e9', c: '#10b981', rgb: '14,165,233', bg1: '#e0f2fe', bg2: '#ecfdf5', card1: '#ffffff', card2: '#f0f9ff', btnText: '#ffffff', kindly: true },
    { id: 'kindly-candy', name: 'Kindly Zuckerwatte', sub: 'Pastell Pink & Lavendel', a: '#fbcfe8', b: '#ec4899', c: '#a855f7', rgb: '236,72,153', bg1: '#fce7f3', bg2: '#f3e8ff', card1: '#ffffff', card2: '#fdf2f8', btnText: '#ffffff', kindly: true },
    { id: 'kindly-jungle', name: 'Kindly Dschungel', sub: 'Kiwi & Abenteuer-Grün', a: '#bef264', b: '#16a34a', c: '#10b981', rgb: '22,163,74', bg1: '#dcfce7', bg2: '#f0fdf4', card1: '#ffffff', card2: '#f0fdf4', btnText: '#ffffff', kindly: true },
    { id: 'kindly-sunny', name: 'Kindly Sonnenschein', sub: 'Honiggelb & Pfirsich', a: '#fde047', b: '#f59e0b', c: '#fb7185', rgb: '245,158,11', bg1: '#fef3c7', bg2: '#fff1f2', card1: '#ffffff', card2: '#fffbeb', btnText: '#ffffff', kindly: true },
    { id: 'kindly-ocean', name: 'Kindly Korallenriff', sub: 'Aqua & Türkis', a: '#99f6e4', b: '#06b6d4', c: '#0d9488', rgb: '6,182,212', bg1: '#cffafe', bg2: '#f0fdfa', card1: '#ffffff', card2: '#ecfeff', btnText: '#ffffff', kindly: true },
    { id: 'kindly-space', name: 'Kindly Sternenreise', sub: 'Pastell Galaxie', a: '#ddd6fe', b: '#6366f1', c: '#38bdf8', rgb: '99,102,241', bg1: '#e0e7ff', bg2: '#e0f2fe', card1: '#ffffff', card2: '#eef2ff', btnText: '#ffffff', kindly: true },
    { id: 'lgbtqia', name: 'LGBTQIA+', sub: 'Pride Edition', a: '#E40303', b: '#FFED00', c: '#732982', rgb: '255,140,0', bg1: '#2a0f33', bg2: '#0d0612', card1: 'rgba(28,16,34,0.92)', card2: 'rgba(12,9,18,0.95)', btnText: '#ffffff', pride: true },
    { id: 'obsidian', name: 'Midnight Obsidian', sub: 'Platin & Silber', a: '#ffffff', b: '#cbd5e1', c: '#64748b', rgb: '226,232,240', bg1: '#1e293b', bg2: '#090c12', card1: 'rgba(20,24,33,0.92)', card2: 'rgba(10,12,18,0.95)', btnText: '#090b10' },
    { id: 'emerald', name: 'Royal Emerald', sub: 'Smaragd & Mint', a: '#d1fae5', b: '#34d399', c: '#059669', rgb: '52,211,153', bg1: '#063222', bg2: '#04120c', card1: 'rgba(8,28,19,0.92)', card2: 'rgba(4,14,10,0.95)', btnText: '#02140c' },
    { id: 'hacker', name: 'Hacker Terminal', sub: 'Phosphor 0x01', a: '#b9ffcb', b: '#00ff41', c: '#008f11', rgb: '0,255,65', bg1: '#04290c', bg2: '#020b04', card1: 'rgba(4,20,8,0.94)', card2: 'rgba(2,10,4,0.96)', btnText: '#021404' },
    { id: 'matrix', name: 'Matrix Rain', sub: 'Digital Code', a: '#a7ffeb', b: '#00e676', c: '#00695c', rgb: '0,230,118', bg1: '#032b1c', bg2: '#020d08', card1: 'rgba(5,24,16,0.94)', card2: 'rgba(2,11,7,0.96)', btnText: '#021a10' },
    { id: 'vice-city', name: 'Vice City 1986', sub: 'Miami Neon', a: '#00f0ff', b: '#ff2a85', c: '#9d4edd', rgb: '255,42,133', bg1: '#2b0926', bg2: '#090614', card1: 'rgba(30,10,32,0.92)', card2: 'rgba(11,7,20,0.95)', btnText: '#ffffff' },
    { id: 'love', name: 'Pure Love', sub: 'Romantik & Rose', a: '#ffd6e7', b: '#ff4d8d', c: '#be123c', rgb: '255,77,141', bg1: '#360a1d', bg2: '#12050b', card1: 'rgba(34,10,22,0.92)', card2: 'rgba(15,5,10,0.95)', btnText: '#ffffff' },
    { id: 'cyberpunk', name: 'Cyberpunk 2099', sub: 'Night City', a: '#fcee0a', b: '#00f0ff', c: '#ff003c', rgb: '252,238,10', bg1: '#292204', bg2: '#070912', card1: 'rgba(22,20,8,0.93)', card2: 'rgba(8,10,18,0.95)', btnText: '#090a0f' },
    { id: 'vaporwave', name: 'Vaporwave Dream', sub: 'Retro Pastel', a: '#ff71ce', b: '#01cdfe', c: '#b967ff', rgb: '255,113,206', bg1: '#281038', bg2: '#0b0817', card1: 'rgba(28,14,40,0.92)', card2: 'rgba(12,8,22,0.95)', btnText: '#0b0614' },
    { id: 'synthwave', name: 'Synthwave 84', sub: 'Outrun Sunset', a: '#ff007f', b: '#ff8c00', c: '#7928ca', rgb: '255,0,127', bg1: '#2e0927', bg2: '#0e0516', card1: 'rgba(32,10,28,0.92)', card2: 'rgba(12,5,18,0.95)', btnText: '#ffffff' },
    { id: 'blood-moon', name: 'Blood Moon', sub: 'Dark Crimson', a: '#fecaca', b: '#ef4444', c: '#7f1d1d', rgb: '239,68,68', bg1: '#300909', bg2: '#0e0303', card1: 'rgba(30,8,8,0.93)', card2: 'rgba(14,4,4,0.96)', btnText: '#ffffff' },
    { id: 'aurora', name: 'Aurora Borealis', sub: 'Polarlichter', a: '#5eead4', b: '#2dd4bf', c: '#a855f7', rgb: '45,212,191', bg1: '#072a2e', bg2: '#060814', card1: 'rgba(8,26,30,0.92)', card2: 'rgba(6,10,18,0.95)', btnText: '#031718' },
    { id: 'galaxy', name: 'Deep Galaxy', sub: 'Cosmic Nebula', a: '#e9d5ff', b: '#a855f7', c: '#3b82f6', rgb: '168,85,247', bg1: '#200b38', bg2: '#070514', card1: 'rgba(22,10,38,0.92)', card2: 'rgba(8,6,20,0.95)', btnText: '#ffffff' },
    { id: 'tokyo-drift', name: 'Tokyo Midnight', sub: 'Neon Drift', a: '#ff1e56', b: '#00d2ff', c: '#ffac41', rgb: '255,30,86', bg1: '#290816', bg2: '#070912', card1: 'rgba(26,9,18,0.93)', card2: 'rgba(9,10,18,0.95)', btnText: '#ffffff' },
    { id: 'sakura', name: 'Sakura Blossom', sub: 'Kirschblüte', a: '#fce7f3', b: '#f472b6', c: '#db2777', rgb: '244,114,182', bg1: '#331024', bg2: '#12070e', card1: 'rgba(32,14,26,0.92)', card2: 'rgba(15,7,12,0.95)', btnText: '#240614' },
    { id: 'arctic', name: 'Arctic Ice', sub: 'Polar Frost', a: '#ecfeff', b: '#67e8f9', c: '#0284c7', rgb: '103,232,249', bg1: '#082c38', bg2: '#040d14', card1: 'rgba(8,26,36,0.92)', card2: 'rgba(4,12,18,0.95)', btnText: '#031820' },
    { id: 'lava', name: 'Volcanic Lava', sub: 'Magma Glut', a: '#fed7aa', b: '#ff5722', c: '#b91c1c', rgb: '255,87,34', bg1: '#331206', bg2: '#120503', card1: 'rgba(34,12,6,0.93)', card2: 'rgba(15,5,3,0.96)', btnText: '#ffffff' },
    { id: 'ocean', name: 'Deep Ocean', sub: 'Tiefsee Blau', a: '#bae6fd', b: '#38bdf8', c: '#0369a1', rgb: '56,189,248', bg1: '#07243b', bg2: '#030b14', card1: 'rgba(7,22,36,0.92)', card2: 'rgba(3,10,18,0.95)', btnText: '#031524' },
    { id: 'toxic', name: 'Toxic Biohazard', sub: 'Acid Lime', a: '#ecfccb', b: '#a3e635', c: '#4d7c0f', rgb: '163,230,53', bg1: '#1a2e05', bg2: '#070d02', card1: 'rgba(18,28,6,0.93)', card2: 'rgba(8,12,3,0.96)', btnText: '#111c02' },
    { id: 'royal-purple', name: 'Royal Amethyst', sub: 'Königspurpur', a: '#f3e8ff', b: '#c084fc', c: '#7e22ce', rgb: '192,132,252', bg1: '#270c40', bg2: '#0c0414', card1: 'rgba(26,10,40,0.92)', card2: 'rgba(11,5,18,0.95)', btnText: '#1a052b' },
    { id: 'rose-gold', name: 'Rose Gold', sub: 'Champagner Rosé', a: '#ffe4e6', b: '#fda4af', c: '#e11d48', rgb: '253,164,175', bg1: '#30141a', bg2: '#12080a', card1: 'rgba(32,15,20,0.92)', card2: 'rgba(14,7,9,0.95)', btnText: '#26080e' },
    { id: 'dracula', name: 'Dracula Pro', sub: 'Vampire Purple', a: '#f8f8f2', b: '#bd93f9', c: '#ff79c6', rgb: '189,147,249', bg1: '#231c36', bg2: '#0c0a14', card1: 'rgba(24,20,38,0.93)', card2: 'rgba(12,10,20,0.96)', btnText: '#130d24' },
    { id: 'tron', name: 'Tron Legacy', sub: 'Grid System', a: '#e0ffff', b: '#00f7ff', c: '#0066ff', rgb: '0,247,255', bg1: '#032933', bg2: '#02070d', card1: 'rgba(4,20,28,0.94)', card2: 'rgba(2,9,14,0.96)', btnText: '#011820' },
    { id: 'stealth', name: 'Stealth Carbon', sub: 'Tactical Matte', a: '#e5e7eb', b: '#9ca3af', c: '#4b5563', rgb: '156,163,175', bg1: '#18181b', bg2: '#09090b', card1: 'rgba(22,22,26,0.94)', card2: 'rgba(10,10,12,0.96)', btnText: '#09090b' },
    { id: 'diamond', name: 'Diamond Crystal', sub: 'Ice & Sky', a: '#ffffff', b: '#7dd3fc', c: '#38bdf8', rgb: '125,211,252', bg1: '#142638', bg2: '#070b12', card1: 'rgba(16,26,38,0.92)', card2: 'rgba(7,11,18,0.95)', btnText: '#071420' },
    { id: 'copper', name: 'Steampunk Copper', sub: 'Kupfer & Bronze', a: '#ffedd5', b: '#fb923c', c: '#9a3412', rgb: '251,146,60', bg1: '#301607', bg2: '#120803', card1: 'rgba(32,16,7,0.93)', card2: 'rgba(14,7,3,0.96)', btnText: '#210c02' },
    { id: 'midnight-blue', name: 'Midnight Sapphire', sub: 'Tiefes Saphir', a: '#dbeafe', b: '#60a5fa', c: '#1d4ed8', rgb: '96,165,250', bg1: '#091b3d', bg2: '#030814', card1: 'rgba(10,20,42,0.93)', card2: 'rgba(4,8,18,0.96)', btnText: '#041029' },
    { id: 'solar-flare', name: 'Solar Flare', sub: 'Sonnensturm', a: '#fef08a', b: '#fbbf24', c: '#ea580c', rgb: '251,191,36', bg1: '#331c05', bg2: '#120802', card1: 'rgba(34,18,5,0.93)', card2: 'rgba(14,8,2,0.96)', btnText: '#241002' },
    { id: 'forest', name: 'Mystic Forest', sub: 'Tiefer Wald', a: '#dcfce7', b: '#4ade80', c: '#15803d', rgb: '74,222,128', bg1: '#072b14', bg2: '#030f07', card1: 'rgba(8,28,15,0.93)', card2: 'rgba(3,12,6,0.96)', btnText: '#031c0a' },
    { id: 'neon-lime', name: 'Hyper Lime', sub: 'Electric Volt', a: '#f7fee7', b: '#84cc16', c: '#10b981', rgb: '132,204,22', bg1: '#162b06', bg2: '#060d02', card1: 'rgba(16,28,7,0.93)', card2: 'rgba(6,12,3,0.96)', btnText: '#0d1a02' },
    { id: 'sunset', name: 'Golden Sunset', sub: 'Abendrot', a: '#ffe4e6', b: '#fb7185', c: '#f59e0b', rgb: '251,113,133', bg1: '#33111c', bg2: '#12060a', card1: 'rgba(34,12,20,0.92)', card2: 'rgba(14,5,9,0.95)', btnText: '#260610' },
    { id: 'amethyst', name: 'Amethyst Glow', sub: 'Kristall Lila', a: '#fae8ff', b: '#e879f9', c: '#a21caf', rgb: '232,121,249', bg1: '#2e0b36', bg2: '#100414', card1: 'rgba(30,10,36,0.92)', card2: 'rgba(12,4,16,0.95)', btnText: '#240429' },
    { id: 'cherry', name: 'Cherry Bomb', sub: 'Kirschrot', a: '#ffe4e6', b: '#f43f5e', c: '#9f1239', rgb: '244,63,94', bg1: '#360916', bg2: '#120307', card1: 'rgba(34,9,16,0.93)', card2: 'rgba(14,4,7,0.96)', btnText: '#ffffff' },
    { id: 'mint', name: 'Fresh Mint', sub: 'Eisminze', a: '#ccfbf1', b: '#5eead4', c: '#0f766e', rgb: '94,234,212', bg1: '#072e2a', bg2: '#030f0e', card1: 'rgba(7,28,26,0.92)', card2: 'rgba(3,12,11,0.95)', btnText: '#031c19' },
    { id: 'cobalt', name: 'Cobalt Strike', sub: 'Kobaltblau', a: '#e0f2fe', b: '#38bdf8', c: '#2563eb', rgb: '37,99,235', bg1: '#081b3b', bg2: '#030814', card1: 'rgba(8,20,42,0.93)', card2: 'rgba(3,8,18,0.96)', btnText: '#ffffff' },
    { id: 'inferno', name: 'Hellfire Inferno', sub: 'Höllenfeuer', a: '#fff3cd', b: '#ff3d00', c: '#ffab00', rgb: '255,61,0', bg1: '#360b02', bg2: '#120301', card1: 'rgba(36,10,4,0.93)', card2: 'rgba(14,4,1,0.96)', btnText: '#ffffff' },
    { id: 'ultraviolet', name: 'Ultraviolet', sub: 'UV Spektrum', a: '#ede9fe', b: '#8b5cf6', c: '#4f46e5', rgb: '139,92,246', bg1: '#1d0d3d', bg2: '#070414', card1: 'rgba(20,10,42,0.93)', card2: 'rgba(8,4,18,0.96)', btnText: '#ffffff' },
    { id: 'pearl', name: 'White Pearl', sub: 'Perlmutt Weiß', a: '#ffffff', b: '#e2e8f0', c: '#fef3c7', rgb: '241,245,249', bg1: '#23262e', bg2: '#0c0d12', card1: 'rgba(26,28,34,0.92)', card2: 'rgba(12,13,16,0.95)', btnText: '#0c0d12' },
    { id: 'thunder', name: 'Thunder Storm', sub: 'Blitz & Sturm', a: '#fef08a', b: '#60a5fa', c: '#1e3a8a', rgb: '96,165,250', bg1: '#0d1b36', bg2: '#040812', card1: 'rgba(12,20,38,0.93)', card2: 'rgba(5,8,16,0.96)', btnText: '#040b1c' },
    { id: 'venom', name: 'Venom Symbiote', sub: 'Dark Acid', a: '#d8b4fe', b: '#a855f7', c: '#22c55e', rgb: '168,85,247', bg1: '#1a092b', bg2: '#06030a', card1: 'rgba(20,8,30,0.94)', card2: 'rgba(7,3,11,0.96)', btnText: '#ffffff' },
    { id: 'sahara', name: 'Sahara Dune', sub: 'Wüstengold', a: '#fef3c7', b: '#fcd34d', c: '#d97706', rgb: '252,211,77', bg1: '#302008', bg2: '#120b03', card1: 'rgba(32,22,8,0.92)', card2: 'rgba(14,9,3,0.95)', btnText: '#211302' },
    { id: 'nebula', name: 'Cosmic Nebula', sub: 'Pink & Cyan', a: '#fbcfe8', b: '#f472b6', c: '#22d3ee', rgb: '34,211,238', bg1: '#280f2e', bg2: '#090612', card1: 'rgba(26,12,34,0.92)', card2: 'rgba(9,6,16,0.95)', btnText: '#0a0714' },
    { id: 'retro-arcade', name: 'Retro Arcade 80s', sub: 'Pixel Neon', a: '#fde047', b: '#ef4444', c: '#3b82f6', rgb: '239,68,68', bg1: '#260b24', bg2: '#080614', card1: 'rgba(26,10,28,0.93)', card2: 'rgba(9,6,18,0.96)', btnText: '#ffffff' },
    { id: 'samurai', name: 'Ronin Samurai', sub: 'Crimson Steel', a: '#f1f5f9', b: '#dc2626', c: '#475569', rgb: '220,38,38', bg1: '#2b090c', bg2: '#0b0608', card1: 'rgba(28,10,12,0.93)', card2: 'rgba(12,6,8,0.96)', btnText: '#ffffff' },
    { id: 'candy', name: 'Cotton Candy', sub: 'Zuckerwatte', a: '#f9a8d4', b: '#7dd3fc', c: '#c084fc', rgb: '249,168,212', bg1: '#2b132b', bg2: '#0b0a17', card1: 'rgba(30,14,32,0.92)', card2: 'rgba(11,9,20,0.95)', btnText: '#14081a' },
    { id: 'coffee', name: 'Espresso Velvet', sub: 'Mocha & Cream', a: '#f5ebe0', b: '#d6b88d', c: '#7f5539', rgb: '214,184,141', bg1: '#291b12', bg2: '#100a06', card1: 'rgba(28,19,13,0.93)', card2: 'rgba(12,8,5,0.96)', btnText: '#1a0f08' },
    { id: 'jade', name: 'Imperial Jade', sub: 'Jade & Teal', a: '#d1fae5', b: '#34d399', c: '#0d9488', rgb: '13,148,136', bg1: '#062b26', bg2: '#020f0d', card1: 'rgba(6,28,24,0.92)', card2: 'rgba(3,12,10,0.95)', btnText: '#021714' },
    { id: 'crimson-gold', name: 'Crimson & Gold', sub: 'Kaiserlich', a: '#fde68a', b: '#e11d48', c: '#f59e0b', rgb: '225,29,72', bg1: '#330a16', bg2: '#120408', card1: 'rgba(34,9,16,0.93)', card2: 'rgba(14,4,8,0.96)', btnText: '#ffffff' },
    { id: 'ghost', name: 'Phantom Ghost', sub: 'Spectral Glow', a: '#f8fafc', b: '#94a3b8', c: '#22d3ee', rgb: '148,163,184', bg1: '#141e26', bg2: '#06090d', card1: 'rgba(16,22,28,0.93)', card2: 'rgba(7,10,14,0.96)', btnText: '#06090d' },
    { id: 'peach', name: 'Velvet Peach', sub: 'Coral & Peach', a: '#ffedd5', b: '#fdba74', c: '#fb7185', rgb: '253,186,116', bg1: '#33170d', bg2: '#120704', card1: 'rgba(34,16,10,0.92)', card2: 'rgba(14,7,4,0.95)', btnText: '#240b03' },
    { id: 'starlight', name: 'Starlight Silver', sub: 'Sternenlicht', a: '#eef2ff', b: '#c4b5fd', c: '#818cf8', rgb: '196,181,253', bg1: '#191736', bg2: '#070614', card1: 'rgba(18,16,38,0.92)', card2: 'rgba(8,7,18,0.95)', btnText: '#0d0b24' }
  ];

  function getThemeMeta(id) {
    return THEMES.find((t) => t.id === id) || THEMES[0];
  }

  function calculateAgeClient(birthdayStr) {
    if (!/^\d{4}-\d{2}-\d{2}$/.test(String(birthdayStr || ''))) return null;
    const [y, m, d] = birthdayStr.split('-').map(Number);
    const dob = new Date(Date.UTC(y, m - 1, d));
    if (Number.isNaN(dob.getTime())) return null;
    const now = new Date();
    let age = now.getFullYear() - y;
    const cm = now.getMonth() + 1;
    const cd = now.getDate();
    if (cm < m || (cm === m && cd < d)) age--;
    return age;
  }

  function checkUnderageLock() {
    try {
      const raw = localStorage.getItem('ehoser_underage_lock');
      if (!raw) return null;
      const parsed = JSON.parse(raw);
      const age = calculateAgeClient(parsed.birthday);
      if (age !== null && age >= 13) {
        localStorage.removeItem('ehoser_underage_lock');
        return null;
      }
      return { locked: true, birthday: parsed.birthday, age };
    } catch {
      return null;
    }
  }

  function applyTheme(theme) {
    const meta = getThemeMeta(theme);
    const valid = meta.id;
    const isKindly = Boolean(meta.kindly);
    const root = document.documentElement;
    root.setAttribute('data-ehoser-theme', valid);
    root.setAttribute('data-ehoser-kindly', isKindly ? 'true' : 'false');
    root.style.setProperty('--t-a', meta.a);
    root.style.setProperty('--t-b', meta.b);
    root.style.setProperty('--t-c', meta.c);
    root.style.setProperty('--t-rgb', meta.rgb);
    root.style.setProperty('--t-bg1', meta.bg1);
    root.style.setProperty('--t-bg2', meta.bg2);
    root.style.setProperty('--t-card1', meta.card1);
    root.style.setProperty('--t-card2', meta.card2);
    root.style.setProperty('--t-btn-text', meta.btnText);
    try { localStorage.setItem(THEME_KEY, valid); } catch {}
    const isPride = valid === 'lgbtqia';
    const headerBrand = document.getElementById('ehHeaderBrandWord');
    const headerSub = document.getElementById('ehHeaderBrandSub');
    if (headerBrand) headerBrand.textContent = isPride ? 'LGBTQIA' : (isKindly ? 'ehoser Kindly' : 'ehoser');
    if (headerSub) headerSub.textContent = isPride ? 'Pride Edition' : (isKindly ? meta.name.replace('Kindly ', 'Kindly · ') : meta.name.replace('ehoser+ ', ''));
    const heroLogo = document.querySelector('.hero-logo-3d');
    if (heroLogo && (heroLogo.textContent.includes('ehoser+@') || heroLogo.textContent.includes('LGBTQIA+@') || heroLogo.textContent.includes('Kindly'))) {
      heroLogo.textContent = isPride ? 'LGBTQIA+@' : (isKindly ? 'ehoser Kindly' : 'ehoser+@');
    }
    if (document.title.includes('ehoser+') || document.title.includes('LGBTQIA+')) {
      document.title = isPride
        ? document.title.replace(/ehoser\+/g, 'LGBTQIA+')
        : document.title.replace(/LGBTQIA\+/g, 'ehoser+');
    }
    return valid;
  }
  try {
    applyTheme(localStorage.getItem(THEME_KEY) || 'golden');
  } catch {}

  window.tailwind = window.tailwind || {};
  tailwind.config = {
    darkMode: 'class',
    theme: {
      extend: {
        colors: {
          'outline-variant': '#534434',
          'on-tertiary-fixed-variant': '#5c4300',
          'tertiary-fixed': '#ffdf9f',
          'tertiary': '#ffc32d',
          'tertiary-container': '#e0a800',
          'surface-dim': '#17130a',
          'surface-container-high': '#2e291f',
          'surface-container-highest': '#393429',
          'on-tertiary-fixed': '#261a00',
          'surface-variant': '#393429',
          'on-secondary-fixed-variant': '#544600',
          'on-background': '#ebe1d1',
          'surface-tint': '#ffb95f',
          'primary': '#ffc174',
          'primary-fixed-dim': '#ffb95f',
          'inverse-on-surface': '#353025',
          'secondary-fixed-dim': '#e9c400',
          'on-primary-fixed': '#2a1700',
          'background': '#17130a',
          'on-secondary-fixed': '#221b00',
          'surface-bright': '#3e392e',
          'on-tertiary': '#402d00',
          'primary-fixed': '#ffddb8',
          'on-primary': '#472a00',
          'tertiary-fixed-dim': '#f9bd22',
          'error-container': '#93000a',
          'on-secondary': '#3a3000',
          'primary-container': '#f59e0b',
          'surface-container': '#231f15',
          'outline': '#a08e7a',
          'surface-container-lowest': '#110e06',
          'surface-container-low': '#1f1b12',
          'secondary-fixed': '#ffe16d',
          'on-secondary-container': '#725f00',
          'on-surface': '#ebe1d1',
          'inverse-primary': '#855300',
          'inverse-surface': '#ebe1d1',
          'on-primary-container': '#613b00',
          'on-primary-fixed-variant': '#653e00',
          'on-tertiary-container': '#584000',
          'surface': '#17130a',
          'secondary-container': '#ffdb3c',
          'on-surface-variant': '#d8c3ad',
          'error': '#ffb4ab',
          'on-error': '#690005',
          'on-error-container': '#ffdad6',
          'secondary': '#fff9ef'
        },
        borderRadius: { DEFAULT: '0.25rem', lg: '0.5rem', xl: '0.75rem', full: '9999px' },
        spacing: {
          'space-lg': '1.5rem',
          'space-xs': '0.25rem',
          'margin': '2.5rem',
          'margin-mobile': '1rem',
          'space-xl': '2.5rem',
          'gutter': '1.5rem',
          'gutter-mobile': '1rem',
          'space-sm': '0.5rem',
          'space-md': '1rem'
        },
        fontFamily: {
          'body-lg': ['Outfit', 'sans-serif'],
          'body-md': ['Outfit', 'sans-serif'],
          'body-sm': ['Outfit', 'sans-serif'],
          'headline-xl': ['Syne', 'sans-serif'],
          'headline-lg': ['Syne', 'sans-serif'],
          'headline-md': ['Syne', 'sans-serif'],
          'headline-sm': ['Syne', 'sans-serif'],
          'label-xs': ['JetBrains Mono', 'monospace'],
          'label-sm': ['JetBrains Mono', 'monospace'],
          'label-md': ['JetBrains Mono', 'monospace']
        }
      }
    }
  };

  const NAV_ITEMS = [
    { key: 'home', label: 'Start', href: '/', icon: 'home' },
    { key: 'chat', label: 'Chat', href: '/chat/', icon: 'forum' },
    { key: 'secrets', label: 'Secrets', href: '/secrets/', icon: 'shield_lock' },
    { key: 'control-center', label: 'Apps', href: '/control-center/', icon: 'apps' },
    { key: 'labs', label: 'ehoser bot', href: '/labs/', icon: 'smart_toy' }
  ];

  function isAppMode() {
    try {
      const qs = new URLSearchParams(window.location.search);
      if (qs.get('app') === '0') {
        localStorage.removeItem('ehoser_plus_app');
        delete document.documentElement.dataset.ehoserApp;
        return false;
      }
      if (qs.get('app') === '1' || navigator.userAgent.includes('EhoserPlusApp')) {
        localStorage.setItem('ehoser_plus_app', '1');
        document.documentElement.dataset.ehoserApp = '1';
        return true;
      }
      const active = localStorage.getItem('ehoser_plus_app') === '1';
      if (active) document.documentElement.dataset.ehoserApp = '1';
      return active;
    } catch {
      return false;
    }
  }
  isAppMode();

  const LANGUAGES = [
    { code: 'DE', name: 'Deutsch', sub: 'Deutschland / AT / CH', flag: '🇩🇪' },
    { code: 'EN', name: 'English', sub: 'International', flag: '🇬🇧' },
    { code: 'TR', name: 'Türkçe', sub: 'Türkiye', flag: '🇹🇷' },
    { code: 'AR', name: 'العربية', sub: 'سوريا / الشرق الأوسط', flag: '🇸🇾', rtl: true },
    { code: 'KU', name: 'Kurdî', sub: 'Kurdistan', flag: '☀️' },
    { code: 'FA', name: 'فارسی', sub: 'ایران / افغانستان', flag: '🇮🇷', rtl: true },
    { code: 'RU', name: 'Русский', sub: 'Россия', flag: '🇷🇺' },
    { code: 'UK', name: 'Українська', sub: 'Україна', flag: '🇺🇦' },
    { code: 'PL', name: 'Polski', sub: 'Polska', flag: '🇵🇱' },
    { code: 'RO', name: 'Română', sub: 'România', flag: '🇷🇴' },
    { code: 'BG', name: 'Български', sub: 'България', flag: '🇧🇬' },
    { code: 'HR', name: 'Hrvatski', sub: 'Hrvatska', flag: '🇭🇷' },
    { code: 'SR', name: 'Српски', sub: 'Србија', flag: '🇷🇸' },
    { code: 'EL', name: 'Ελληνικά', sub: 'Ελλάδα', flag: '🇬🇷' },
    { code: 'IT', name: 'Italiano', sub: 'Italia', flag: '🇮🇹' },
    { code: 'FR', name: 'Français', sub: 'France', flag: '🇫🇷' },
    { code: 'ES', name: 'Español', sub: 'España / LATAM', flag: '🇪🇸' },
    { code: 'PT', name: 'Português', sub: 'Portugal / Brasil', flag: '🇵🇹' },
    { code: 'NL', name: 'Nederlands', sub: 'Nederland', flag: '🇳🇱' },
    { code: 'ZH', name: '中文', sub: '中国 / 简体', flag: '🇨🇳' },
    { code: 'JA', name: '日本語', sub: '日本', flag: '🇯🇵' },
    { code: 'KO', name: '한국어', sub: '대한민국', flag: '🇰🇷' },
    { code: 'HI', name: 'हिन्दी', sub: 'भारत', flag: '🇮🇳' },
    { code: 'VI', name: 'Tiếng Việt', sub: 'Việt Nam', flag: '🇻🇳' }
  ];

  const I18N_MAP = {
    EN: {
      'Home': 'Home', 'Chat': 'Chat', 'Anrufe': 'Calls', 'Video': 'Video', 'API': 'API', 'Developer': 'Developer',
      'Control Center': 'Control Center', 'Admin': 'Admin', 'Suche': 'Search',
      'MEHR ALS EINE PLATTFORM': 'MORE THAN A PLATFORM',
      'Aureus Messenger & Mitglieder': 'Aureus Messenger & Members',
      'Voice-HQ & Audio-Calls': 'Voice-HQ & Audio Calls',
      'Video-Calls & Screen-Share': 'Video Calls & Screen Share',
      'Aureate Docs, Keys & Sandbox': 'Aureate Docs, Keys & Sandbox',
      'Projekte, Webhooks & Events': 'Projects, Webhooks & Events',
      'ehoser AI, Weltkarte, Spiele & mehr': 'ehoser AI, World Map, Games & more',
      'Einstellungen': 'Settings', 'Konto & Profil': 'Account & Profile', 'Sicherheit & Anmeldung': 'Security & Login',
      'Datenschutz & Schutz': 'Privacy & Safety', 'Sprache & Darstellung': 'Language & Appearance',
      'System & Rechtliches': 'System & Legal', 'Alle anzeigen': 'Show all', 'Plattform-Sprache': 'Platform Language',
      'Konto wechseln': 'Switch account', 'Abmelden': 'Sign out', 'Anmelden': 'Sign in',
      'Profildaten speichern': 'Save profile', 'Passwort ändern': 'Change password', 'Zwei-Faktor-Schutz (2FA)': 'Two-Factor Auth (2FA)',
      'Aktive Sitzungen & Geräte': 'Active Sessions & Devices', 'Rechtliches': 'Legal', 'Datenschutz': 'Privacy Policy',
      'Nutzungsbedingungen': 'Terms of Service', 'Impressum': 'Imprint', 'Verwalten': 'Manage', 'Nutzer': 'Users',
      'Chat-Moderation': 'Chat Moderation', 'E-Mail & Broadcast': 'Email & Broadcast', 'System & Logs': 'System & Logs',
      'Automatisch (IP)': 'Auto (IP)', 'Wähle eine Kategorie oder durchsuche alle Einstellungen direkt.': 'Choose a category or search all settings directly.'
    },
    TR: {
      'Home': 'Ana Sayfa', 'Chat': 'Sohbet', 'Anrufe': 'Aramalar', 'Video': 'Video', 'API': 'API', 'Developer': 'Geliştirici',
      'Control Center': 'Kontrol Merkezi', 'Admin': 'Yönetici', 'Suche': 'Ara',
      'MEHR ALS EINE PLATTFORM': 'BİR PLATFORMDAN DAHA FAZLASI',
      'Aureus Messenger & Mitglieder': 'Aureus Mesajlaşma ve Üyeler',
      'Voice-HQ & Audio-Calls': 'Voice-HQ ve Sesli Aramalar',
      'Video-Calls & Screen-Share': 'Görüntülü Görüşme ve Ekran',
      'Aureate Docs, Keys & Sandbox': 'API Belgeleri, Anahtarlar ve Sandbox',
      'Projekte, Webhooks & Events': 'Projeler, Webhooklar ve Olaylar',
      'ehoser AI, Weltkarte, Spiele & mehr': 'ehoser AI, Dünya Haritası ve Oyunlar',
      'Einstellungen': 'Ayarlar', 'Konto & Profil': 'Hesap ve Profil', 'Sicherheit & Anmeldung': 'Güvenlik ve Giriş',
      'Datenschutz & Schutz': 'Gizlilik ve Koruma', 'Sprache & Darstellung': 'Dil ve Görünüm',
      'System & Rechtliches': 'Sistem ve Yasal', 'Alle anzeigen': 'Tümünü Göster', 'Plattform-Sprache': 'Platform Dili',
      'Konto wechseln': 'Hesap Değiştir', 'Abmelden': 'Çıkış Yap', 'Anmelden': 'Giriş Yap',
      'Profildaten speichern': 'Profili Kaydet', 'Passwort ändern': 'Şifreyi Değiştir', 'Zwei-Faktor-Schutz (2FA)': 'İki Faktörlü Koruma (2FA)',
      'Aktive Sitzungen & Geräte': 'Aktif Oturumlar ve Cihazlar', 'Rechtliches': 'Yasal Bilgiler', 'Datenschutz': 'Gizlilik',
      'Nutzungsbedingungen': 'Kullanım Koşulları', 'Impressum': 'Künye', 'Verwalten': 'Yönet', 'Nutzer': 'Kullanıcılar',
      'Chat-Moderation': 'Sohbet Moderasyonu', 'E-Mail & Broadcast': 'E-posta ve Duyuru', 'System & Logs': 'Sistem ve Kayıtlar',
      'Automatisch (IP)': 'Otomatik (IP)', 'Wähle eine Kategorie oder durchsuche alle Einstellungen direkt.': 'Bir kategori seçin veya tüm ayarlarda arama yapın.'
    },
    AR: {
      'Home': 'الرئيسية', 'Chat': 'الدردشة', 'Anrufe': 'المكالمات', 'Video': 'فيديو', 'API': 'API', 'Developer': 'المطور',
      'Control Center': 'مركز التحكم', 'Admin': 'المشرف', 'Suche': 'بحث',
      'MEHR ALS EINE PLATTFORM': 'أكثر من مجرد منصة',
      'Aureus Messenger & Mitglieder': 'الرسائل والأعضاء',
      'Voice-HQ & Audio-Calls': 'مكالمات صوتية عالية الجودة',
      'Video-Calls & Screen-Share': 'مكالمات فيديو ومشاركة الشاشة',
      'Aureate Docs, Keys & Sandbox': 'الوثائق والمفاتيح والاختبار',
      'Projekte, Webhooks & Events': 'المشاريع والأحداث المباشرة',
      'ehoser AI, Weltkarte, Spiele & mehr': 'الذكاء الاصطناعي والخريطة والألعاب',
      'Einstellungen': 'الإعدادات', 'Konto & Profil': 'الحساب والملف الشخصي', 'Sicherheit & Anmeldung': 'الأمان وتسجيل الدخول',
      'Datenschutz & Schutz': 'الخصوصية والحماية', 'Sprache & Darstellung': 'اللغة والمظهر',
      'System & Rechtliches': 'النظام والقانونية', 'Alle anzeigen': 'عرض الكل', 'Plattform-Sprache': 'لغة المنصة',
      'Konto wechseln': 'تبديل الحساب', 'Abmelden': 'تسجيل الخروج', 'Anmelden': 'تسجيل الدخول',
      'Profildaten speichern': 'حفظ الملف الشخصي', 'Passwort ändern': 'تغيير كلمة المرور', 'Zwei-Faktor-Schutz (2FA)': 'التحقق بخطوتين (2FA)',
      'Aktive Sitzungen & Geräte': 'الجلسات والأجهزة النشطة', 'Rechtliches': 'معلومات قانونية', 'Datenschutz': 'الخصوصية',
      'Nutzungsbedingungen': 'شروط الاستخدام', 'Impressum': 'بيانات النشر', 'Verwalten': 'إدارة', 'Nutzer': 'المستخدمون',
      'Chat-Moderation': 'إشراف الدردشة', 'E-Mail & Broadcast': 'البريد والبث', 'System & Logs': 'النظام والسجلات',
      'Automatisch (IP)': 'تلقائي (IP)', 'Wähle eine Kategorie oder durchsuche alle Einstellungen direkt.': 'اختر فئة أو ابحث في جميع الإعدادات مباشرة.'
    },
    KU: {
      'Home': 'Sereke', 'Chat': 'Sohbet', 'Anrufe': 'Lêdan', 'Video': 'Vîdyo', 'Control Center': 'Navenda Kontrolê', 'Admin': 'Rêvebir',
      'Suche': 'Lêgerîn', 'MEHR ALS EINE PLATTFORM': 'JI PLATFORMEKÊ ZÊDETIR',
      'Einstellungen': 'Sazkarî', 'Konto & Profil': 'Hesab & Profîl', 'Sicherheit & Anmeldung': 'Ewlehî & Têketin',
      'Datenschutz & Schutz': 'Nepenî & Parastin', 'Sprache & Darstellung': 'Ziman & Xuyang',
      'System & Rechtliches': 'Pergal & Yasayî', 'Alle anzeigen': 'Hemûyan nîşan bide', 'Plattform-Sprache': 'Zimanê Platformê',
      'Konto wechseln': 'Hesab biguhere', 'Abmelden': 'Derkeve', 'Anmelden': 'Têkeve',
      'Profildaten speichern': 'Profîlê tomar bike', 'Passwort ändern': 'Şîfreyê biguhere', 'Datenschutz': 'Nepenî', 'Verwalten': 'Rêvebirin', 'Nutzer': 'Bikarhêner'
    },
    FA: {
      'Home': 'خانه', 'Chat': 'گفتگو', 'Anrufe': 'تماس‌ها', 'Video': 'ویدئو', 'Control Center': 'مرکز کنترل', 'Admin': 'مدیر',
      'Suche': 'جستجو', 'MEHR ALS EINE PLATTFORM': 'فراتر از یک پلتفرم',
      'Einstellungen': 'تنظیمات', 'Konto & Profil': 'حساب و پروفایل', 'Sicherheit & Anmeldung': 'امنیت و ورود',
      'Datenschutz & Schutz': 'حریم خصوصی', 'Sprache & Darstellung': 'زبان و ظاهر', 'System & Rechtliches': 'سیستم و حقوقی',
      'Alle anzeigen': 'نمایش همه', 'Plattform-Sprache': 'زبان سیستم', 'Konto wechseln': 'تغییر حساب', 'Abmelden': 'خروج',
      'Anmelden': 'ورود', 'Profildaten speichern': 'ذخیره پروفایل', 'Passwort ändern': 'تغییر رمز عبور', 'Datenschutz': 'حریم خصوصی', 'Verwalten': 'مدیریت', 'Nutzer': 'کاربران'
    },
    RU: {
      'Home': 'Главная', 'Chat': 'Чат', 'Anrufe': 'Звонки', 'Video': 'Видео', 'API': 'API', 'Developer': 'Разработка',
      'Control Center': 'Центр управления', 'Admin': 'Админ', 'Suche': 'Поиск',
      'MEHR ALS EINE PLATTFORM': 'БОЛЬШЕ ЧЕМ ПЛАТФОРМА',
      'Aureus Messenger & Mitglieder': 'Мессенджер и участники', 'Voice-HQ & Audio-Calls': 'Голосовые HD-звонки',
      'Video-Calls & Screen-Share': 'Видеозвонки и показ экрана', 'Aureate Docs, Keys & Sandbox': 'Документация API и песочница',
      'Projekte, Webhooks & Events': 'Проекты, вебхуки и события', 'ehoser AI, Weltkarte, Spiele & mehr': 'ehoser AI, карта мира и игры',
      'Einstellungen': 'Настройки', 'Konto & Profil': 'Аккаунт и профиль', 'Sicherheit & Anmeldung': 'Безопасность и вход',
      'Datenschutz & Schutz': 'Конфиденциальность', 'Sprache & Darstellung': 'Язык и оформление', 'System & Rechtliches': 'Система и право',
      'Alle anzeigen': 'Показать все', 'Plattform-Sprache': 'Язык платформы', 'Konto wechseln': 'Сменить аккаунт',
      'Abmelden': 'Выйти', 'Anmelden': 'Войти', 'Profildaten speichern': 'Сохранить профиль', 'Passwort ändern': 'Сменить пароль',
      'Zwei-Faktor-Schutz (2FA)': 'Двухфакторная защита (2FA)', 'Aktive Sitzungen & Geräte': 'Активные сеансы', 'Rechtliches': 'Правовая информация',
      'Datenschutz': 'Конфиденциальность', 'Nutzungsbedingungen': 'Условия использования', 'Impressum': 'Выходные данные', 'Verwalten': 'Управление', 'Nutzer': 'Пользователи',
      'Chat-Moderation': 'Модерация чата', 'E-Mail & Broadcast': 'Почта и рассылка', 'System & Logs': 'Система и логи', 'Automatisch (IP)': 'Авто (IP)'
    },
    UK: {
      'Home': 'Головна', 'Chat': 'Чат', 'Anrufe': 'Дзвінки', 'Video': 'Відео', 'API': 'API', 'Developer': 'Розробка',
      'Control Center': 'Центр керування', 'Admin': 'Адмін', 'Suche': 'Пошук',
      'MEHR ALS EINE PLATTFORM': 'БІЛЬШЕ НІЖ ПЛАТФОРМА',
      'Aureus Messenger & Mitglieder': 'Месенджер та учасники', 'Voice-HQ & Audio-Calls': 'Голосові HD-дзвінки',
      'Video-Calls & Screen-Share': 'Відеодзвінки та екран', 'ehoser AI, Weltkarte, Spiele & mehr': 'ehoser AI, карта світу та ігри',
      'Einstellungen': 'Налаштування', 'Konto & Profil': 'Акаунт і профіль', 'Sicherheit & Anmeldung': 'Безпека та вхід',
      'Datenschutz & Schutz': 'Конфіденційність', 'Sprache & Darstellung': 'Мова та вигляд', 'System & Rechtliches': 'Система та право',
      'Alle anzeigen': 'Показати все', 'Plattform-Sprache': 'Мова платформи', 'Konto wechseln': 'Змінити акаунт',
      'Abmelden': 'Вийти', 'Anmelden': 'Увійти', 'Profildaten speichern': 'Зберегти профіль', 'Passwort ändern': 'Змінити пароль',
      'Zwei-Faktor-Schutz (2FA)': 'Двофакторний захист (2FA)', 'Aktive Sitzungen & Geräte': 'Активні сеанси', 'Datenschutz': 'Конфіденційність',
      'Verwalten': 'Керувати', 'Nutzer': 'Користувачі', 'Automatisch (IP)': 'Авто (IP)'
    },
    PL: {
      'Home': 'Start', 'Chat': 'Czat', 'Anrufe': 'Połączenia', 'Video': 'Wideo', 'Control Center': 'Centrum kontroli', 'Admin': 'Admin',
      'Suche': 'Szukaj', 'MEHR ALS EINE PLATTFORM': 'WIĘCEJ NIŻ PLATFORMA',
      'Einstellungen': 'Ustawienia', 'Konto & Profil': 'Konto i profil', 'Sicherheit & Anmeldung': 'Bezpieczeństwo i logowanie',
      'Datenschutz & Schutz': 'Prywatność i ochrona', 'Sprache & Darstellung': 'Język i wygląd', 'System & Rechtliches': 'System i prawo',
      'Alle anzeigen': 'Pokaż wszystko', 'Plattform-Sprache': 'Język platformy', 'Konto wechseln': 'Zmień konto', 'Abmelden': 'Wyloguj',
      'Anmelden': 'Zaloguj', 'Profildaten speichern': 'Zapisz profil', 'Passwort ändern': 'Zmień hasło', 'Datenschutz': 'Prywatność', 'Verwalten': 'Zarządzaj', 'Nutzer': 'Użytkownicy'
    },
    RO: {
      'Home': 'Acasă', 'Chat': 'Chat', 'Anrufe': 'Apeluri', 'Video': 'Video', 'Control Center': 'Centru Control', 'Admin': 'Admin',
      'Suche': 'Căutare', 'MEHR ALS EINE PLATTFORM': 'MAI MULT DECÂT O PLATFORMĂ',
      'Einstellungen': 'Setări', 'Konto & Profil': 'Cont și Profil', 'Sicherheit & Anmeldung': 'Securitate și Autentificare',
      'Datenschutz & Schutz': 'Confidențialitate', 'Sprache & Darstellung': 'Limbă și Aspect', 'System & Rechtliches': 'Sistem și Legal',
      'Alle anzeigen': 'Arată tot', 'Plattform-Sprache': 'Limba platformei', 'Konto wechseln': 'Schimbă contul', 'Abmelden': 'Deconectare',
      'Anmelden': 'Autentificare', 'Profildaten speichern': 'Salvează profilul', 'Passwort ändern': 'Schimbă parola', 'Datenschutz': 'Confidențialitate', 'Verwalten': 'Administrează', 'Nutzer': 'Utilizatori'
    },
    BG: {
      'Home': 'Начало', 'Chat': 'Чат', 'Anrufe': 'Обаждания', 'Video': 'Видео', 'Control Center': 'Контролен център', 'Admin': 'Админ',
      'Suche': 'Търсене', 'MEHR ALS EINE PLATTFORM': 'ПОВЕЧЕ ОТ ПЛАТФОРМА',
      'Einstellungen': 'Настройки', 'Konto & Profil': 'Акаунт и профил', 'Sicherheit & Anmeldung': 'Сигурност и вход',
      'Datenschutz & Schutz': 'Поверителност', 'Sprache & Darstellung': 'Език и облик', 'System & Rechtliches': 'Система и правни',
      'Alle anzeigen': 'Покажи всички', 'Plattform-Sprache': 'Език на платформата', 'Abmelden': 'Изход', 'Anmelden': 'Вход', 'Verwalten': 'Управление', 'Nutzer': 'Потребители'
    },
    HR: {
      'Home': 'Početna', 'Chat': 'Chat', 'Anrufe': 'Pozivi', 'Video': 'Video', 'Control Center': 'Kontrolni centar', 'Admin': 'Admin',
      'Suche': 'Pretraga', 'Einstellungen': 'Postavke', 'Konto & Profil': 'Račun i profil', 'Sicherheit & Anmeldung': 'Sigurnost i prijava',
      'Datenschutz & Schutz': 'Privatnost', 'Sprache & Darstellung': 'Jezik i izgled', 'System & Rechtliches': 'Sustav i pravno', 'Abmelden': 'Odjava', 'Anmelden': 'Prijava', 'Verwalten': 'Uredi', 'Nutzer': 'Korisnici'
    },
    SR: {
      'Home': 'Почетна', 'Chat': 'Ћаскање', 'Anrufe': 'Позиви', 'Video': 'Видео', 'Control Center': 'Контролни центар', 'Admin': 'Админ',
      'Suche': 'Претрага', 'Einstellungen': 'Подешавања', 'Konto & Profil': 'Налог и профил', 'Sicherheit & Anmeldung': 'Безбедност и пријава',
      'Datenschutz & Schutz': 'Приватност', 'Sprache & Darstellung': 'Језик и изглед', 'System & Rechtliches': 'Систем и правно', 'Abmelden': 'Одјава', 'Anmelden': 'Пријава', 'Verwalten': 'Управљај', 'Nutzer': 'Корисници'
    },
    EL: {
      'Home': 'Αρχική', 'Chat': 'Συνομιλία', 'Anrufe': 'Κλήσεις', 'Video': 'Βίντεο', 'Control Center': 'Κέντρο Ελέγχου', 'Admin': 'Διαχειριστής',
      'Suche': 'Αναζήτηση', 'Einstellungen': 'Ρυθμίσεις', 'Konto & Profil': 'Λογαριασμός & Προφίλ', 'Sicherheit & Anmeldung': 'Ασφάλεια & Είσοδος',
      'Datenschutz & Schutz': 'Απόρρητο', 'Sprache & Darstellung': 'Γλώσσα & Εμφάνιση', 'System & Rechtliches': 'Σύστημα & Νομικά', 'Abmelden': 'Αποσύνδεση', 'Anmelden': 'Σύνδεση', 'Verwalten': 'Διαχείριση', 'Nutzer': 'Χρήστες'
    },
    IT: {
      'Home': 'Home', 'Chat': 'Chat', 'Anrufe': 'Chiamate', 'Video': 'Video', 'Control Center': 'Centro di controllo', 'Admin': 'Admin',
      'Suche': 'Cerca', 'MEHR ALS EINE PLATTFORM': 'PIÙ DI UNA PIATTAFORMA',
      'Einstellungen': 'Impostazioni', 'Konto & Profil': 'Account e Profilo', 'Sicherheit & Anmeldung': 'Sicurezza e Accesso',
      'Datenschutz & Schutz': 'Privacy e Protezione', 'Sprache & Darstellung': 'Lingua e Aspetto', 'System & Rechtliches': 'Sistema e Note Legali',
      'Alle anzeigen': 'Mostra tutto', 'Plattform-Sprache': 'Lingua della piattaforma', 'Konto wechseln': 'Cambia account', 'Abmelden': 'Esci',
      'Anmelden': 'Accedi', 'Profildaten speichern': 'Salva profilo', 'Passwort ändern': 'Cambia password', 'Datenschutz': 'Privacy', 'Verwalten': 'Gestisci', 'Nutzer': 'Utenti'
    },
    FR: {
      'Home': 'Accueil', 'Chat': 'Discussion', 'Anrufe': 'Appels', 'Video': 'Vidéo', 'API': 'API', 'Developer': 'Développeur',
      'Control Center': 'Centre de contrôle', 'Admin': 'Admin', 'Suche': 'Rechercher',
      'MEHR ALS EINE PLATTFORM': 'BIEN PLUS QU’UNE PLATEFORME',
      'Aureus Messenger & Mitglieder': 'Messagerie Aureus & Membres', 'Voice-HQ & Audio-Calls': 'Appels audio HD Voice-HQ',
      'Video-Calls & Screen-Share': 'Appels vidéo & partage d’écran', 'ehoser AI, Weltkarte, Spiele & mehr': 'ehoser AI, Carte du monde & Jeux',
      'Einstellungen': 'Paramètres', 'Konto & Profil': 'Compte & Profil', 'Sicherheit & Anmeldung': 'Sécurité & Connexion',
      'Datenschutz & Schutz': 'Confidentialité & Protection', 'Sprache & Darstellung': 'Langue & Apparence',
      'System & Rechtliches': 'Système & Mentions légales', 'Alle anzeigen': 'Tout afficher', 'Plattform-Sprache': 'Langue de la plateforme',
      'Konto wechseln': 'Changer de compte', 'Abmelden': 'Se déconnecter', 'Anmelden': 'Se connecter',
      'Profildaten speichern': 'Enregistrer le profil', 'Passwort ändern': 'Changer le mot de passe', 'Datenschutz': 'Confidentialité',
      'Nutzungsbedingungen': 'Conditions d’utilisation', 'Impressum': 'Mentions légales', 'Verwalten': 'Gérer', 'Nutzer': 'Utilisateurs', 'Automatisch (IP)': 'Auto (IP)'
    },
    ES: {
      'Home': 'Inicio', 'Chat': 'Chat', 'Anrufe': 'Llamadas', 'Video': 'Vídeo', 'Control Center': 'Centro de Control', 'Admin': 'Admin',
      'Suche': 'Buscar', 'MEHR ALS EINE PLATTFORM': 'MÁS QUE UNA PLATAFORMA',
      'Einstellungen': 'Configuración', 'Konto & Profil': 'Cuenta y Perfil', 'Sicherheit & Anmeldung': 'Seguridad e Inicio',
      'Datenschutz & Schutz': 'Privacidad y Seguridad', 'Sprache & Darstellung': 'Idioma y Apariencia', 'System & Rechtliches': 'Sistema y Legal',
      'Alle anzeigen': 'Mostrar todo', 'Plattform-Sprache': 'Idioma de la plataforma', 'Konto wechseln': 'Cambiar cuenta', 'Abmelden': 'Cerrar sesión',
      'Anmelden': 'Iniciar sesión', 'Profildaten speichern': 'Guardar perfil', 'Passwort ändern': 'Cambiar contraseña', 'Datenschutz': 'Privacidad', 'Verwalten': 'Gestionar', 'Nutzer': 'Usuarios'
    },
    PT: {
      'Home': 'Início', 'Chat': 'Chat', 'Anrufe': 'Chamadas', 'Video': 'Vídeo', 'Control Center': 'Central de Controle', 'Admin': 'Admin',
      'Suche': 'Pesquisar', 'MEHR ALS EINE PLATTFORM': 'MAIS DO QUE UMA PLATAFORMA',
      'Einstellungen': 'Configurações', 'Konto & Profil': 'Conta e Perfil', 'Sicherheit & Anmeldung': 'Segurança e Login',
      'Datenschutz & Schutz': 'Privacidade e Proteção', 'Sprache & Darstellung': 'Idioma e Aparência', 'System & Rechtliches': 'Sistema e Legal',
      'Alle anzeigen': 'Mostrar tudo', 'Abmelden': 'Sair', 'Anmelden': 'Entrar', 'Profildaten speichern': 'Salvar perfil', 'Datenschutz': 'Privacidade', 'Verwalten': 'Gerenciar', 'Nutzer': 'Usuários'
    },
    NL: {
      'Home': 'Home', 'Chat': 'Chat', 'Anrufe': 'Bellen', 'Video': 'Video', 'Control Center': 'Control Center', 'Admin': 'Beheer',
      'Suche': 'Zoeken', 'Einstellungen': 'Instellingen', 'Konto & Profil': 'Account & Profiel', 'Sicherheit & Anmeldung': 'Beveiliging & Login',
      'Datenschutz & Schutz': 'Privacy & Veiligheid', 'Sprache & Darstellung': 'Taal & Weergave', 'System & Rechtliches': 'Systeem & Juridisch',
      'Alle anzeigen': 'Alles tonen', 'Abmelden': 'Uitloggen', 'Anmelden': 'Inloggen', 'Profildaten speichern': 'Profiel opslaan', 'Datenschutz': 'Privacy', 'Verwalten': 'Beheren', 'Nutzer': 'Gebruikers'
    },
    ZH: {
      'Home': '首页', 'Chat': '聊天', 'Anrufe': '通话', 'Video': '视频', 'API': 'API', 'Developer': '开发者',
      'Control Center': '控制中心', 'Admin': '管理后台', 'Suche': '搜索',
      'MEHR ALS EINE PLATTFORM': '不止是一个平台',
      'Aureus Messenger & Mitglieder': 'Aureus 即时通讯与成员', 'Voice-HQ & Audio-Calls': '高清语音通话',
      'Video-Calls & Screen-Share': '视频通话与屏幕共享', 'Aureate Docs, Keys & Sandbox': 'API 文档、密钥与沙盒',
      'Projekte, Webhooks & Events': '项目、Webhook 与事件流', 'ehoser AI, Weltkarte, Spiele & mehr': 'ehoser AI、世界地图与游戏',
      'Einstellungen': '设置', 'Konto & Profil': '账号与个人资料', 'Sicherheit & Anmeldung': '安全与登录',
      'Datenschutz & Schutz': '隐私与保护', 'Sprache & Darstellung': '语言与外观', 'System & Rechtliches': '系统与法律',
      'Alle anzeigen': '显示全部', 'Plattform-Sprache': '平台语言', 'Konto wechseln': '切换账号', 'Abmelden': '退出登录',
      'Anmelden': '登录', 'Profildaten speichern': '保存资料', 'Passwort ändern': '修改密码', 'Zwei-Faktor-Schutz (2FA)': '双重验证 (2FA)',
      'Aktive Sitzungen & Geräte': '活跃会话与设备', 'Datenschutz': '隐私政策', 'Nutzungsbedingungen': '使用条款', 'Impressum': '版权信息',
      'Verwalten': '管理', 'Nutzer': '用户', 'Chat-Moderation': '聊天审核', 'E-Mail & Broadcast': '邮件与群发', 'System & Logs': '系统与日志', 'Automatisch (IP)': '自动 (IP)'
    },
    JA: {
      'Home': 'ホーム', 'Chat': 'チャット', 'Anrufe': '通話', 'Video': 'ビデオ', 'API': 'API', 'Developer': '開発者',
      'Control Center': 'コントロールセンター', 'Admin': '管理者', 'Suche': '検索',
      'MEHR ALS EINE PLATTFORM': 'プラットフォームを超えた体験',
      'Aureus Messenger & Mitglieder': 'Aureus メッセンジャー・メンバー', 'Voice-HQ & Audio-Calls': '高音質音声通話',
      'Video-Calls & Screen-Share': 'ビデオ通話・画面共有', 'Aureate Docs, Keys & Sandbox': 'API ドキュメント・キー・サンドボックス',
      'Projekte, Webhooks & Events': 'プロジェクト・Webhook・イベント', 'ehoser AI, Weltkarte, Spiele & mehr': 'ehoser AI・世界地図・ゲーム',
      'Einstellungen': '設定', 'Konto & Profil': 'アカウント・プロフィール', 'Sicherheit & Anmeldung': 'セキュリティとログイン',
      'Datenschutz & Schutz': 'プライバシーと保護', 'Sprache & Darstellung': '言語と外観', 'System & Rechtliches': 'システムと法的情報',
      'Alle anzeigen': 'すべて表示', 'Plattform-Sprache': 'プラットフォーム言語', 'Konto wechseln': 'アカウント切替', 'Abmelden': 'ログアウト',
      'Anmelden': 'ログイン', 'Profildaten speichern': 'プロフィール保存', 'Passwort ändern': 'パスワード変更', 'Zwei-Faktor-Schutz (2FA)': '二段階認証 (2FA)',
      'Aktive Sitzungen & Geräte': '有効なセッションと端末', 'Datenschutz': 'プライバシー', 'Nutzungsbedingungen': '利用規約', 'Impressum': '運営情報',
      'Verwalten': '管理', 'Nutzer': 'ユーザー', 'Automatisch (IP)': '自動 (IP)'
    },
    KO: {
      'Home': '홈', 'Chat': '채팅', 'Anrufe': '통화', 'Video': '비디오', 'Control Center': '제어 센터', 'Admin': '관리자',
      'Suche': '검색', 'MEHR ALS EINE PLATTFORM': '플랫폼 그 이상',
      'Einstellungen': '설정', 'Konto & Profil': '계정 및 프로필', 'Sicherheit & Anmeldung': '보안 및 로그인',
      'Datenschutz & Schutz': '개인정보 및 보호', 'Sprache & Darstellung': '언어 및 테마', 'System & Rechtliches': '시스템 및 법적 정보',
      'Alle anzeigen': '모두 보기', 'Plattform-Sprache': '플랫폼 언어', 'Abmelden': '로그아웃', 'Anmelden': '로그인', 'Verwalten': '관리', 'Nutzer': '사용자'
    },
    HI: {
      'Home': 'होम', 'Chat': 'चैट', 'Anrufe': 'कॉल', 'Video': 'वीडियो', 'Control Center': 'कंट्रोल सेंटर', 'Admin': 'एडमिन',
      'Suche': 'खोजें', 'Einstellungen': 'सेटिंग्स', 'Konto & Profil': 'खाता और प्रोफ़ाइल', 'Sicherheit & Anmeldung': 'सुरक्षा और लॉगिन',
      'Datenschutz & Schutz': 'गोपनीयता', 'Sprache & Darstellung': 'भाषा और रूप', 'System & Rechtliches': 'सिस्टम और कानूनी',
      'Abmelden': 'लॉग आउट', 'Anmelden': 'लॉग इन', 'Verwalten': 'प्रबंधित करें', 'Nutzer': 'उपयोगकर्ता'
    },
    VI: {
      'Home': 'Trang chủ', 'Chat': 'Trò chuyện', 'Anrufe': 'Cuộc gọi', 'Video': 'Video', 'Control Center': 'Trung tâm điều khiển', 'Admin': 'Quản trị',
      'Suche': 'Tìm kiếm', 'Einstellungen': 'Cài đặt', 'Konto & Profil': 'Tài khoản & Hồ sơ', 'Sicherheit & Anmeldung': 'Bảo mật & Đăng nhập',
      'Datenschutz & Schutz': 'Quyền riêng tư', 'Sprache & Darstellung': 'Ngôn ngữ & Giao diện', 'System & Rechtliches': 'Hệ thống & Pháp lý',
      'Abmelden': 'Đăng xuất', 'Anmelden': 'Đăng nhập', 'Verwalten': 'Quản lý', 'Nutzer': 'Người dùng'
    }
  };

  const _origTextNodes = new WeakMap();

  function getLang() {
    return localStorage.getItem('ehoser_lang') || 'DE';
  }

  function translatePageDom(code) {
    const langCode = String(code || 'DE').toUpperCase();
    const meta = LANGUAGES.find((l) => l.code === langCode) || LANGUAGES[0];
    document.documentElement.lang = langCode.toLowerCase();
    document.documentElement.dir = meta.rtl ? 'rtl' : 'ltr';

    if (!document.body) return;
    const dict = I18N_MAP[langCode] || {};
    const walker = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT, null);
    let node;
    while ((node = walker.nextNode())) {
      const parent = node.parentElement;
      if (!parent) continue;
      if (parent.closest('script, style, code, pre, textarea, .material-symbols-outlined')) continue;
      let orig = _origTextNodes.get(node);
      if (orig === undefined) {
        orig = node.nodeValue;
        _origTextNodes.set(node, orig);
      }
      if (!orig || !orig.trim()) continue;
      if (langCode === 'DE') {
        if (node.nodeValue !== orig) node.nodeValue = orig;
        continue;
      }
      const trimmed = orig.trim();
      const translated = dict[trimmed];
      if (translated) {
        const leading = orig.match(/^\s*/)?.[0] || '';
        const trailing = orig.match(/\s*$/)?.[0] || '';
        const nextVal = leading + translated + trailing;
        if (node.nodeValue !== nextVal) node.nodeValue = nextVal;
      }
    }
  }

  function setLang(code, isManual = true) {
    const norm = String(code || 'DE').toUpperCase();
    localStorage.setItem('ehoser_lang', norm);
    if (isManual) localStorage.setItem('ehoser_lang_manual', '1');
    translatePageDom(norm);
    document.dispatchEvent(new CustomEvent('ehoser:lang-changed', { detail: { lang: norm } }));
  }

  async function detectIpLanguage() {
    localStorage.removeItem('ehoser_lang_manual');
    const geo = await apiFetch('/api/geo/language');
    const lang = (geo && geo.language) ? geo.language : 'DE';
    setLang(lang, false);
    return geo;
  }

  function getToken() {
    return localStorage.getItem('ehoser_plus_token') || '';
  }

  function setToken(t) {
    if (t) localStorage.setItem('ehoser_plus_token', t);
    else localStorage.removeItem('ehoser_plus_token');
  }

  function navigateTo(url) {
    if (!url) return;
    try {
      const targetUrl = new URL(url, window.location.href);
      if (targetUrl.origin === window.location.origin && targetUrl.pathname === window.location.pathname && targetUrl.search === window.location.search && !targetUrl.hash) {
        window.scrollTo({ top: 0, behavior: 'smooth' });
        return;
      }
    } catch {}
    if (document.body) {
      document.body.classList.add('ehoser-leaving');
      setTimeout(() => {
        window.location.href = url;
      }, 90);
      setTimeout(() => {
        if (document.body) document.body.classList.remove('ehoser-leaving');
      }, 1200);
    } else {
      window.location.href = url;
    }
  }

  // Global Specular Spotlight on all .gold-glass-card & .legend-card surfaces
  document.addEventListener('pointermove', (e) => {
    const card = e.target && e.target.closest ? e.target.closest('.gold-glass-card, .legend-card') : null;
    if (!card) return;
    const rect = card.getBoundingClientRect();
    card.style.setProperty('--mx', `${Math.round(e.clientX - rect.left)}px`);
    card.style.setProperty('--my', `${Math.round(e.clientY - rect.top)}px`);
  }, { passive: true });

  // Ambient dust disabled across subpages for calm architectural clarity
  function mountAmbientGoldDust() {
    return;
  }

  function openCommandPalette() {
    const old = document.getElementById('ehoser-cmd-palette');
    if (old) { old.remove(); return; }
    const curUser = window.__EHOSER_USER__;
    const isKindly = Boolean(curUser && (curUser.isKindly || curUser.account_type === 'kindly'));
    const isAdmin = Boolean(curUser && (curUser.isAdmin !== undefined ? curUser.isAdmin : (curUser.role === 'Admin' || curUser.role === 'Gründer' || String(curUser.username || '').toLowerCase() === 'nils')));
    const COMMANDS = [
      { title: 'Startseite', sub: 'Übersicht & Schnellstart', href: '/', icon: 'home', tag: 'Seite' },
      { title: 'Chat & Anrufe', sub: 'Nachrichten, Sprach- & Videoanrufe sowie Gruppen', href: '/chat/', icon: 'forum', tag: 'Seite' },
      { title: 'ehoser Secrets', sub: 'Passcode-Tresor & vertraute Nutzer', href: '/secrets/', icon: 'shield_lock', tag: 'Tresor' },
      { title: 'Control Center', sub: 'Alle Apps auf einen Blick', href: '/control-center/', icon: 'apps', tag: 'Apps' },
      ...(isKindly ? [] : [{ title: 'ehoser bot', sub: 'KI-Studio mit EB1–EB7', href: '/labs/', icon: 'smart_toy', tag: 'KI' }]),
      { title: 'Mein Konto', sub: 'Profil, Design, Sicherheit & Einstellungen', href: '/account/', icon: 'manage_accounts', tag: 'Konto' },
      { title: 'KI-Assistent', sub: 'Fragen stellen, Texte schreiben & Ideen sammeln', href: '/control-center/?app=ki', icon: 'auto_awesome', tag: 'KI' },
      { title: 'Weltkarte', sub: 'Interaktive Weltkarte entdecken', href: '/control-center/?app=world', icon: 'public', tag: 'App' },
      { title: 'Wetter', sub: 'Aktuelle Vorhersage weltweit', href: '/control-center/?app=weather', icon: 'partly_cloudy_day', tag: 'App' },
      { title: 'Notizen', sub: 'Persönliche Notizen speichern', href: '/control-center/?app=notes', icon: 'edit_note', tag: 'App' },
      { title: 'Aufgaben', sub: 'To-Dos & Checklisten verwalten', href: '/control-center/?app=todos', icon: 'check_circle', tag: 'App' },
      { title: 'Spiele', sub: 'Spielen & Coins sammeln', href: '/control-center/?app=games', icon: 'sports_esports', tag: 'Spiel' },
      ...(isKindly ? [] : [
        { title: 'API-Portal', sub: 'Schlüssel & Dokumentation', href: '/api-portal/', icon: 'api', tag: 'Entwickler' },
        { title: 'Developer', sub: 'Projekte & Webhooks', href: '/developer/', icon: 'terminal', tag: 'Entwickler' }
      ]),
      ...(isAdmin ? [{ title: 'Admin-Bereich', sub: 'Nutzer, KI-Anweisungen & Schutzliste', href: '/admin/', icon: 'admin_panel_settings', tag: 'Admin' }] : [])
    ];

    const modal = document.createElement('div');
    modal.id = 'ehoser-cmd-palette';
    modal.className = 'fixed inset-0 z-[9998] flex items-start justify-center pt-[12vh] p-4 bg-black/65 backdrop-blur-md animate-fade-in';
    modal.innerHTML = `
      <div class="w-full max-w-xl rounded-3xl bg-[#100c07]/95 backdrop-blur-2xl border border-amber-300/25 shadow-[0_30px_90px_rgba(0,0,0,0.85)] overflow-hidden">
        <div class="flex items-center gap-3 px-5 py-4 border-b border-white/10">
          <span aria-hidden="true" class="material-symbols-outlined text-primary text-[22px]">search</span>
          <input id="ehCmdInput" type="text" placeholder="Wohin möchtest du? (z.B. Chat, Apps, Konto, Wetter...)" class="flex-1 bg-transparent text-on-surface placeholder:text-outline text-sm focus:outline-none" autofocus />
          <kbd class="px-2 py-0.5 rounded bg-white/[0.06] text-[10px] font-mono text-outline border border-white/10">ESC</kbd>
        </div>
        <div id="ehCmdList" class="max-h-[380px] overflow-y-auto p-2.5 flex flex-col gap-1"></div>
        <div class="px-5 py-2.5 border-t border-white/10 flex items-center justify-between text-[11px] text-on-surface-variant">
          <span>↑↓ Auswählen · Enter Öffnen</span>
          <span>Strg + K</span>
        </div>
      </div>
    `;
    document.body.appendChild(modal);
    const inp = modal.querySelector('#ehCmdInput');
    const list = modal.querySelector('#ehCmdList');
    let selectedIdx = 0;

    const highlightSelected = () => {
      const items = Array.from(list.querySelectorAll('.eh-cmd-item'));
      if (!items.length) return;
      selectedIdx = Math.max(0, Math.min(selectedIdx, items.length - 1));
      items.forEach((el, idx) => {
        const active = idx === selectedIdx;
        el.classList.toggle('bg-primary/15', active);
        el.classList.toggle('border-primary/35', active);
        el.classList.toggle('border-transparent', !active);
        if (active) el.scrollIntoView({ block: 'nearest' });
      });
    };

    const render = (q = '') => {
      const term = q.trim().toLowerCase();
      const hits = COMMANDS.filter((c) => !term || c.title.toLowerCase().includes(term) || c.sub.toLowerCase().includes(term) || c.tag.toLowerCase().includes(term));
      selectedIdx = 0;
      list.innerHTML = hits.map((c) => `
        <button type="button" data-href="${c.href}" class="eh-cmd-item w-full flex items-center justify-between gap-3 px-3.5 py-2.5 rounded-xl hover:bg-primary/15 border border-transparent hover:border-primary/35 text-left transition">
          <div class="flex items-center gap-3 min-w-0">
            <div class="w-9 h-9 rounded-xl bg-white/[0.04] border border-primary/25 flex items-center justify-center text-primary shrink-0">
              <span aria-hidden="true" class="material-symbols-outlined text-[19px]">${c.icon}</span>
            </div>
            <div class="min-w-0">
              <div class="text-sm font-semibold text-on-surface truncate">${escHtml(c.title)}</div>
              <div class="text-[11px] text-on-surface-variant truncate">${escHtml(c.sub)}</div>
            </div>
          </div>
          <span class="px-2.5 py-0.5 rounded-full bg-white/[0.05] border border-white/10 text-primary text-[10px] font-medium shrink-0">${escHtml(c.tag)}</span>
        </button>
      `).join('') || '<div class="p-6 text-center text-xs text-outline">Kein passendes Ziel gefunden.</div>';
      list.querySelectorAll('.eh-cmd-item').forEach((b, idx) => {
        b.onmouseenter = () => { selectedIdx = idx; highlightSelected(); };
        b.onclick = () => { modal.remove(); navigateTo(b.dataset.href); };
      });
      highlightSelected();
    };
    inp.oninput = () => render(inp.value);
    inp.onkeydown = (e) => {
      if (e.key === 'Escape') { modal.remove(); return; }
      const items = list.querySelectorAll('.eh-cmd-item');
      if (e.key === 'ArrowDown' && items.length) {
        e.preventDefault();
        selectedIdx = (selectedIdx + 1) % items.length;
        highlightSelected();
      } else if (e.key === 'ArrowUp' && items.length) {
        e.preventDefault();
        selectedIdx = (selectedIdx - 1 + items.length) % items.length;
        highlightSelected();
      } else if (e.key === 'Enter' && items.length) {
        e.preventDefault();
        (items[selectedIdx] || items[0]).click();
      }
    };
    modal.onclick = (e) => { if (e.target === modal) modal.remove(); };
    render();
    setTimeout(() => inp.focus(), 20);
  }

  document.addEventListener('keydown', (e) => {
    if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'k') {
      e.preventDefault();
      openCommandPalette();
    }
  });

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', mountAmbientGoldDust);
  } else {
    mountAmbientGoldDust();
  }

  window.addEventListener('pageshow', () => {
    if (document.body) document.body.classList.remove('ehoser-leaving');
  });

  document.addEventListener('click', (e) => {
    const link = e.target.closest('a[href]');
    if (!link) return;
    const href = link.getAttribute('href');
    if (!href || href.startsWith('#') || href.startsWith('mailto:') || href.startsWith('tel:')) return;
    if (link.target === '_blank' || link.hasAttribute('download')) return;
    if (e.metaKey || e.ctrlKey || e.shiftKey || e.altKey || e.button !== 0) return;
    try {
      const targetUrl = new URL(href, window.location.href);
      if (targetUrl.origin !== window.location.origin) return;
      if (targetUrl.pathname === window.location.pathname && targetUrl.hash) return;
      e.preventDefault();
      navigateTo(targetUrl.href);
    } catch {}
  });

  async function apiFetch(url, options = {}) {
    const headers = Object.assign({ 'Content-Type': 'application/json' }, options.headers || {});
    const token = getToken();
    if (token && !headers.Authorization) {
      headers.Authorization = 'Bearer ' + token;
    }
    const fetchOptions = Object.assign({}, options, { headers });
    if (
      fetchOptions.body !== undefined &&
      fetchOptions.body !== null &&
      typeof fetchOptions.body === 'object' &&
      !(typeof FormData !== 'undefined' && fetchOptions.body instanceof FormData) &&
      !(typeof Blob !== 'undefined' && fetchOptions.body instanceof Blob) &&
      !(typeof URLSearchParams !== 'undefined' && fetchOptions.body instanceof URLSearchParams) &&
      !(fetchOptions.body instanceof ArrayBuffer) &&
      !ArrayBuffer.isView(fetchOptions.body) &&
      !(typeof ReadableStream !== 'undefined' && fetchOptions.body instanceof ReadableStream)
    ) {
      fetchOptions.body = JSON.stringify(fetchOptions.body);
    }
    let res;
    try {
      res = await fetch(url, fetchOptions);
    } catch (netErr) {
      const err = new Error('Keine Internetverbindung.');
      err.offline = true;
      err.cause = netErr;
      throw err;
    }
    const data = await res.json().catch(() => ({}));
    if (res.status === 403 && data.code === 'ACCESS_GATE_REQUIRED') {
      window.location.href = '/gate/?next=' + encodeURIComponent(window.location.pathname + window.location.search);
      const err = new Error(data.error || 'Zugangscode erforderlich.');
      err.status = res.status;
      throw err;
    }
    if (!res.ok) {
      if (res.status === 403 && (data.selfBanned || data.ipBanned)) {
        setToken('');
        try { localStorage.removeItem('ehoser_cached_user'); } catch {}
        setTimeout(() => { window.location.href = data.redirect || '/login/'; }, 1200);
      }
      const err = new Error(data.error || `HTTP ${res.status}`);
      err.status = res.status;
      err.data = data;
      throw err;
    }
    return data;
  }

  function isOfflineError(err) {
    return Boolean(!navigator.onLine || (err && (err.offline || (!err.status && /network|fetch|offline|internet/i.test(err.message || '')))));
  }

  function isOffline() {
    return Boolean(window.__EHOSER_OFFLINE__ || !navigator.onLine);
  }

  try {
    if ('serviceWorker' in navigator) {
      navigator.serviceWorker.register('/sw.js', { scope: '/' }).catch(() => {});
    }
  } catch {}

  function showToast(message, type = 'gold') {
    let toast = document.getElementById('ehoser-global-toast');
    if (!toast) {
      toast = document.createElement('div');
      toast.id = 'ehoser-global-toast';
      toast.setAttribute('role', 'status');
      toast.setAttribute('aria-live', 'polite');
      document.body.appendChild(toast);
    }
    const isError = type === 'error';
    const icon = isError ? 'error' : (type === 'info' ? 'info' : (type === 'warning' ? 'warning' : 'check_circle'));
    const colorClass = isError
      ? 'text-error border-error/45 bg-[#1b0b0b]/95'
      : 'text-primary border-primary/35 bg-[#120e07]/95';
    toast.className = `fixed bottom-5 right-4 sm:right-6 z-[9999] max-w-[calc(100vw-2rem)] sm:max-w-sm transform transition-all duration-200 px-4 py-3 rounded-2xl backdrop-blur-xl border text-xs font-medium shadow-[0_14px_40px_rgba(0,0,0,0.8)] flex items-center gap-2.5 cursor-pointer ${colorClass}`;
    toast.innerHTML = `<span aria-hidden="true" class="material-symbols-outlined text-[18px] shrink-0">${icon}</span><span class="leading-snug"></span>`;
    toast.querySelector('span:last-child').textContent = String(message || '');
    toast.onclick = () => toast.classList.add('translate-y-4', 'opacity-0', 'pointer-events-none');
    clearTimeout(toast._timer);
    toast._timer = setTimeout(() => {
      toast.classList.add('translate-y-4', 'opacity-0', 'pointer-events-none');
    }, isError ? 3800 : 2600);
  }

  function escHtml(str) {
    const div = document.createElement('div');
    div.textContent = String(str ?? '');
    return div.innerHTML;
  }

  function formatBirthday(iso) {
    if (!iso || !/^\d{4}-\d{2}-\d{2}$/.test(iso)) return '';
    try {
      const [y, m, d] = iso.split('-').map(Number);
      const dt = new Date(y, m - 1, d);
      const formatted = dt.toLocaleDateString('de-DE', { day: '2-digit', month: 'long', year: 'numeric' });
      const now = new Date();
      let age = now.getFullYear() - y;
      if (now.getMonth() < m - 1 || (now.getMonth() === m - 1 && now.getDate() < d)) age--;
      return age >= 0 && age < 130 ? `${formatted} (${age} Jahre)` : formatted;
    } catch {
      return iso;
    }
  }

  function renderAvatarHtml(name, avatarUrl, sizeClass = 'w-10 h-10', extraClass = '') {
    const label = String(name || '?').trim();
    const initials = label.split(/\s+/).map((w) => w[0]).join('').slice(0, 2).toUpperCase() || '?';
    if (avatarUrl && (avatarUrl.startsWith('data:image/') || avatarUrl.startsWith('https://'))) {
      return `<img src="${escHtml(avatarUrl)}" alt="${escHtml(label)}" class="${sizeClass} rounded-full object-cover border border-primary/50 shadow-[0_0_16px_rgba(245,158,11,0.3)] ${extraClass}" />`;
    }
    return `<div class="${sizeClass} rounded-full bg-gradient-to-br from-amber-500/30 via-primary/20 to-surface-container-highest border border-primary/45 text-primary font-bold flex items-center justify-center shadow-[0_0_16px_rgba(245,158,11,0.22)] select-none ${extraClass}">${escHtml(initials)}</div>`;
  }

  function compressAvatarFile(file) {
    return new Promise((resolve, reject) => {
      if (!file || !file.type.startsWith('image/')) return reject(new Error('Bitte eine gültige Bilddatei wählen.'));
      const reader = new FileReader();
      reader.onerror = () => reject(new Error('Bild konnte nicht gelesen werden.'));
      reader.onload = () => {
        const img = new Image();
        img.onerror = () => reject(new Error('Bildformat nicht unterstützt.'));
        img.onload = () => {
          const size = 256;
          const canvas = document.createElement('canvas');
          canvas.width = size;
          canvas.height = size;
          const ctx = canvas.getContext('2d');
          const minSide = Math.min(img.width, img.height);
          const sx = (img.width - minSide) / 2;
          const sy = (img.height - minSide) / 2;
          ctx.drawImage(img, sx, sy, minSide, minSide, 0, 0, size, size);
          let dataUrl = canvas.toDataURL('image/webp', 0.82);
          if (!dataUrl.startsWith('data:image/webp') || dataUrl.length > 150000) {
            dataUrl = canvas.toDataURL('image/jpeg', 0.8);
          }
          resolve(dataUrl);
        };
        img.src = reader.result;
      };
      reader.readAsDataURL(file);
    });
  }

  async function startDirectRtcCall(targetUser, mode = 'audio') {
    const res = await apiFetch('/api/rtc/invite', {
      method: 'POST',
      body: JSON.stringify({ toUserId: targetUser.id, mode })
    });
    const detail = {
      callId: res.callId,
      roomId: res.roomId,
      mode: res.mode || mode,
      role: 'caller',
      peers: res.targets || [targetUser]
    };
    if (window.location.pathname.startsWith('/chat/')) {
      document.dispatchEvent(new CustomEvent('ehoser:start-call', { detail }));
      return res;
    }
    const appSuffix = isAppMode() ? '&app=1' : '';
    navigateTo(`/chat/?callId=${encodeURIComponent(res.callId)}&peer=${encodeURIComponent(targetUser.id)}&role=caller&mode=${encodeURIComponent(detail.mode)}&room=${encodeURIComponent(res.roomId)}${appSuffix}`);
    return res;
  }

  async function openUserProfile(userId, opts = {}) {
    if (!userId) return;
    let profile = opts.prefill || null;
    try {
      const data = await apiFetch(`/api/users/${encodeURIComponent(userId)}/profile`);
      if (data.profile) profile = data.profile;
    } catch (err) {
      if (!profile) {
        showToast(err.message || 'Profil nicht verfügbar', 'error');
        return;
      }
    }
    const old = document.getElementById('ehoser-public-profile-modal');
    if (old) old.remove();

    const isSelf = window.__EHOSER_USER__ && Number(window.__EHOSER_USER__.id) === Number(profile.id);
    const bdayLabel = formatBirthday(profile.birthday) || 'Nicht angegeben';
    const joinedLabel = profile.created_at ? String(profile.created_at).slice(0, 10) : '';

    const modal = document.createElement('div');
    modal.id = 'ehoser-public-profile-modal';
    modal.className = 'fixed inset-0 z-[9992] flex items-center justify-center p-4 bg-black/85 backdrop-blur-2xl';
    modal.innerHTML = `
      <div class="w-full max-w-md rounded-3xl bg-gradient-to-b from-[#261e10] via-[#161108] to-[#0e0b05] border border-primary/45 shadow-[0_0_80px_rgba(245,158,11,0.32)] overflow-hidden animate-fade-in">
        <div class="h-24 bg-gradient-to-r from-amber-600/35 via-yellow-500/25 to-amber-900/30 relative border-b border-primary/25">
          <button id="ehProfClose" class="absolute top-3 right-3 w-8 h-8 rounded-full bg-black/50 hover:bg-black/80 flex items-center justify-center text-on-surface border border-primary/30">
            <span class="material-symbols-outlined text-[18px]">close</span>
          </button>
        </div>
        <div class="px-6 pb-6 -mt-12 relative">
          <div class="flex items-end justify-between gap-3">
            <div class="p-1 rounded-full bg-gradient-to-tr from-amber-500 via-yellow-300 to-amber-600 shadow-[0_0_30px_rgba(245,158,11,0.45)]">
              ${renderAvatarHtml(profile.display_name, profile.avatar_url, 'w-20 h-20 text-2xl', 'border-2 border-[#161108]')}
            </div>
            <span class="px-3 py-1 rounded-full bg-primary/15 border border-primary/35 text-primary font-mono text-[10px] uppercase font-bold mb-1">${escHtml(profile.tier || 'ehoser+ Mitglied')}</span>
          </div>

          <div class="mt-3">
            <div class="flex items-center gap-2">
              <h3 class="font-headline-sm text-xl font-extrabold text-secondary truncate">${escHtml(profile.display_name)}</h3>
              <span class="w-2.5 h-2.5 rounded-full bg-emerald-400 shadow-[0_0_8px_#34d399]" title="${escHtml(profile.status_text || 'Online')}"></span>
            </div>
            <div class="text-xs font-mono text-primary/90">@${escHtml(profile.username)} • ${escHtml(profile.status_text || 'Online')}</div>
            ${profile.tagline ? `<p class="mt-2 text-xs italic text-amber-200/90">"${escHtml(profile.tagline)}"</p>` : ''}
          </div>

          <div class="mt-4 grid grid-cols-1 gap-2.5 bg-black/35 rounded-2xl p-4 border border-primary/20 text-xs">
            <div class="flex items-center justify-between gap-2">
              <span class="text-outline flex items-center gap-1.5"><span class="material-symbols-outlined text-primary text-[16px]">cake</span> Geburtstag</span>
              <span class="text-on-surface font-semibold text-right">${escHtml(bdayLabel)}</span>
            </div>
            ${profile.city ? `
            <div class="flex items-center justify-between gap-2">
              <span class="text-outline flex items-center gap-1.5"><span class="material-symbols-outlined text-primary text-[16px]">location_on</span> Standort</span>
              <span class="text-on-surface font-semibold">${escHtml(profile.city)}</span>
            </div>` : ''}
            ${joinedLabel ? `
            <div class="flex items-center justify-between gap-2">
              <span class="text-outline flex items-center gap-1.5"><span class="material-symbols-outlined text-primary text-[16px]">verified</span> Dabei seit</span>
              <span class="text-on-surface font-mono">${escHtml(joinedLabel)}</span>
            </div>` : ''}
            ${profile.bio ? `
            <div class="pt-2 border-t border-outline-variant/25">
              <span class="text-[10px] font-mono uppercase text-outline block mb-1">Über mich</span>
              <p class="text-on-surface-variant leading-relaxed whitespace-pre-wrap">${escHtml(profile.bio)}</p>
            </div>` : ''}
          </div>

          ${!isSelf ? `
          <div class="mt-4 grid grid-cols-3 gap-2">
            <button id="ehProfChatBtn" class="py-2.5 px-2 rounded-xl bg-gradient-to-r from-primary-container to-primary text-on-primary-container font-bold text-xs flex items-center justify-center gap-1.5 shadow-[0_0_20px_rgba(245,158,11,0.3)] hover:scale-[1.02] transition">
              <span class="material-symbols-outlined text-[16px]">forum</span> Chat
            </button>
            <button id="ehProfAudioBtn" class="py-2.5 px-2 rounded-xl bg-surface-container-high hover:bg-primary/20 border border-primary/30 text-primary font-semibold text-xs flex items-center justify-center gap-1.5 transition">
              <span class="material-symbols-outlined text-[16px]">call</span> Anruf
            </button>
            <button id="ehProfVideoBtn" class="py-2.5 px-2 rounded-xl bg-surface-container-high hover:bg-primary/20 border border-primary/30 text-primary font-semibold text-xs flex items-center justify-center gap-1.5 transition">
              <span class="material-symbols-outlined text-[16px]">videocam</span> Video
            </button>
          </div>` : `
          <div class="mt-4">
            <a href="/control-center/" class="w-full py-2.5 rounded-xl bg-primary/15 border border-primary/35 text-primary font-bold text-xs flex items-center justify-center gap-2 hover:bg-primary/25 transition">
              <span class="material-symbols-outlined text-[16px]">edit</span> Eigenes Profil &amp; Foto bearbeiten
            </a>
          </div>`}
        </div>
      </div>
    `;
    document.body.appendChild(modal);
    modal.querySelector('#ehProfClose').onclick = () => modal.remove();
    modal.onclick = (e) => { if (e.target === modal) modal.remove(); };

    const chatBtn = modal.querySelector('#ehProfChatBtn');
    if (chatBtn) {
      chatBtn.onclick = async () => {
        modal.remove();
        if (typeof opts.onStartChat === 'function') {
          opts.onStartChat(profile);
        } else {
          const res = await apiFetch('/api/chat/threads', {
            method: 'POST',
            body: JSON.stringify({ targetUserId: profile.id, category: 'direct', name: profile.display_name })
          });
          navigateTo(`/chat/?thread=${encodeURIComponent(res.thread.id)}`);
        }
      };
    }
    const audioBtn = modal.querySelector('#ehProfAudioBtn');
    if (audioBtn) audioBtn.onclick = () => { modal.remove(); startDirectRtcCall(profile, 'audio'); };
    const videoBtn = modal.querySelector('#ehProfVideoBtn');
    if (videoBtn) videoBtn.onclick = () => { modal.remove(); startDirectRtcCall(profile, 'video'); };
  }

  function openLegalModal(type = 'datenschutz') {
    const old = document.getElementById('ehoser-legal-modal');
    if (old) old.remove();
    const docs = {
      datenschutz: {
        title: 'Datenschutz (ehoser+ Golden Edition)',
        body: 'Deine Kontodaten, Chats, Notizen, Aufgaben und API-Schlüssel werden verschlüsselt und sicher gespeichert. Passwörter werden niemals im Klartext abgelegt (scrypt + Salt).'
      },
      nutzungsbedingungen: {
        title: 'Nutzungsbedingungen',
        body: 'ehoser+ ist dein zentraler Workspace für Kommunikation, KI-Assistenten, Produktivitäts-Tools und API-Entwicklung. API-Schlüssel dürfen niemals öffentlich in Client-Code geteilt werden.'
      },
      impressum: {
        title: 'Impressum & Plattform-Info',
        body: 'ehoser+ Golden Platform • Lokaler & Cloud-fähiger Workspace. Entwickelt auf Basis der Ehoser Control Center Architektur.'
      }
    };
    const d = docs[type] || docs.datenschutz;
    const modal = document.createElement('div');
    modal.id = 'ehoser-legal-modal';
    modal.className = 'fixed inset-0 z-[9995] flex items-center justify-center p-4 bg-black/80 backdrop-blur-xl';
    modal.innerHTML = `
      <div class="w-full max-w-md rounded-2xl bg-surface-container-low border border-primary/30 p-6 shadow-2xl flex flex-col gap-4 animate-fade-in">
        <div class="flex items-center justify-between">
          <h3 class="font-headline-sm text-lg font-bold text-primary">${escHtml(d.title)}</h3>
          <button id="legalCloseBtn" class="w-8 h-8 rounded-full bg-surface-container-high flex items-center justify-center text-outline hover:text-on-surface">
            <span class="material-symbols-outlined text-[18px]">close</span>
          </button>
        </div>
        <p class="text-sm text-on-surface-variant leading-relaxed">${escHtml(d.body)}</p>
        <button id="legalOkBtn" class="w-full py-2.5 rounded-xl bg-primary-container text-on-primary-container font-bold text-sm">Verstanden</button>
      </div>
    `;
    document.body.appendChild(modal);
    modal.querySelector('#legalCloseBtn').onclick = () => modal.remove();
    modal.querySelector('#legalOkBtn').onclick = () => modal.remove();
    modal.onclick = (e) => { if (e.target === modal) modal.remove(); };
  }

  function openAuthModal(user) {
    let modal = document.getElementById('ehoser-auth-modal');
    if (modal) modal.remove();
    modal = document.createElement('div');
    modal.id = 'ehoser-auth-modal';
    modal.className = 'fixed inset-0 z-[9990] flex items-center justify-center p-4 bg-black/80 backdrop-blur-xl';
    modal.innerHTML = `
      <div class="w-full max-w-md rounded-2xl bg-surface-container-low border border-primary/30 p-6 shadow-[0_0_50px_rgba(245,158,11,0.25)] flex flex-col gap-4 animate-fade-in">
        <div class="flex items-center justify-between">
          <div class="flex items-center gap-2.5">
            <div class="w-9 h-9 rounded-xl bg-surface-container-high flex items-center justify-center text-primary">
              <span class="material-symbols-outlined">crown</span>
            </div>
            <div>
              <h3 class="font-headline-sm text-lg font-bold text-on-surface">ehoser+ Account</h3>
              <p class="font-label-xs text-[11px] text-outline">${user ? `Angemeldet als: ${escHtml(user.display_name)}` : 'Nicht angemeldet (Gast)'}</p>
            </div>
          </div>
          <button id="ehAuthClose" class="w-8 h-8 rounded-full bg-surface-container-high hover:bg-surface-bright flex items-center justify-center text-outline hover:text-on-surface">
            <span class="material-symbols-outlined text-[18px]">close</span>
          </button>
        </div>

        <div class="grid grid-cols-3 gap-2">
          <a href="/login/" class="py-2 px-2 rounded-xl bg-surface-container-high hover:bg-primary/20 text-primary text-xs font-semibold text-center flex items-center justify-center gap-1 transition">
            <span class="material-symbols-outlined text-[15px]">login</span> Login
          </a>
          <a href="/register/" class="py-2 px-2 rounded-xl bg-surface-container-high hover:bg-primary/20 text-primary text-xs font-semibold text-center flex items-center justify-center gap-1 transition">
            <span class="material-symbols-outlined text-[15px]">person_add</span> Registrieren
          </a>
          <a href="/forgot-password/" class="py-2 px-2 rounded-xl bg-surface-container-high hover:bg-primary/20 text-primary text-xs font-semibold text-center flex items-center justify-center gap-1 transition">
            <span class="material-symbols-outlined text-[15px]">lock_reset</span> Reset
          </a>
        </div>

        <form id="ehAuthForm" class="flex flex-col gap-3 pt-1 border-t border-outline-variant/20">
          <div>
            <label class="font-label-xs text-[10px] uppercase text-outline block mb-1">Schnell-Anmeldung (Benutzername oder E-Mail)</label>
            <input id="ehAuthUser" type="text" required minlength="3" placeholder="Benutzername oder E-Mail" class="w-full px-3.5 py-2.5 rounded-xl bg-surface-container-lowest border border-outline-variant/40 text-on-surface text-sm focus:outline-none focus:border-primary" />
          </div>
          <div>
            <label class="font-label-xs text-[10px] uppercase text-outline block mb-1">Passwort</label>
            <input id="ehAuthPass" type="password" required minlength="6" placeholder="••••••" class="w-full px-3.5 py-2.5 rounded-xl bg-surface-container-lowest border border-outline-variant/40 text-on-surface text-sm focus:outline-none focus:border-primary" />
          </div>
          <p id="ehAuthErr" class="text-xs text-error hidden"></p>
          <button type="submit" class="w-full py-2.5 rounded-xl bg-gradient-to-r from-primary-container to-primary text-on-primary-container font-bold text-sm shadow-[0_0_20px_rgba(245,158,11,0.35)]">
            Sofort anmelden
          </button>
        </form>

        <div class="pt-2 border-t border-outline-variant/20 flex items-center justify-between text-xs text-outline">
          <span>Session im Browser gespeichert</span>
          ${user ? '<button id="ehLogoutBtn" class="text-error hover:underline font-semibold">Abmelden</button>' : '<a href="/register/" class="text-primary hover:underline font-semibold">Konto erstellen →</a>'}
        </div>
      </div>
    `;
    document.body.appendChild(modal);

    const errEl = modal.querySelector('#ehAuthErr');
    modal.querySelector('#ehAuthClose').onclick = () => modal.remove();
    modal.onclick = (e) => { if (e.target === modal) modal.remove(); };
    const logoutBtn = modal.querySelector('#ehLogoutBtn');
    if (logoutBtn) {
      logoutBtn.onclick = async () => {
        try { await apiFetch('/api/auth/logout', { method: 'POST' }); } catch {}
        setToken('');
        showToast('Erfolgreich abgemeldet');
        modal.remove();
        navigateTo('/login/');
      };
    }
    modal.querySelector('#ehAuthForm').onsubmit = async (e) => {
      e.preventDefault();
      errEl.classList.add('hidden');
      try {
        const data = await apiFetch('/api/auth/login', {
          method: 'POST',
          body: JSON.stringify({
            username: modal.querySelector('#ehAuthUser').value,
            password: modal.querySelector('#ehAuthPass').value
          })
        });
        setToken(data.token);
        showToast(`Angemeldet als ${data.user.display_name}`);
        modal.remove();
        window.location.reload();
      } catch (err) {
        errEl.textContent = err.message;
        errEl.classList.remove('hidden');
      }
    };
  }

  function renderAuthGate(targetEl, title = 'Anmeldung erforderlich', desc = 'Melde dich mit deinem ehoser+ Konto an oder erstelle kostenlos ein neues Konto, um diesen Bereich zu nutzen.') {
    if (!targetEl) return;
    targetEl.innerHTML = `
      <div class="w-full max-w-lg mx-auto my-8 p-6 sm:p-8 rounded-2xl bg-surface-container-low/95 border border-primary/30 shadow-[0_0_50px_rgba(245,158,11,0.18)] text-center flex flex-col items-center gap-4">
        <div class="w-14 h-14 rounded-2xl bg-primary/15 border border-primary/30 flex items-center justify-center text-primary">
          <span class="material-symbols-outlined text-[30px]">lock_person</span>
        </div>
        <div>
          <h2 class="font-headline-sm text-xl font-bold text-on-surface">${escHtml(title)}</h2>
          <p class="text-sm text-on-surface-variant mt-1.5 leading-relaxed">${escHtml(desc)}</p>
        </div>
        <div class="flex flex-wrap items-center justify-center gap-3 w-full pt-2">
          <a href="/login/" class="px-5 py-2.5 rounded-xl bg-gradient-to-r from-primary-container to-primary text-on-primary-container font-bold text-sm flex items-center gap-2 shadow-[0_0_20px_rgba(245,158,11,0.3)] hover:scale-[1.02] transition">
            <span class="material-symbols-outlined text-[18px]">login</span>
            <span>Jetzt anmelden</span>
          </a>
          <a href="/register/" class="px-5 py-2.5 rounded-xl bg-surface-container-high hover:bg-surface-bright border border-primary/25 text-primary font-semibold text-sm flex items-center gap-2 transition">
            <span class="material-symbols-outlined text-[18px]">person_add</span>
            <span>Konto erstellen</span>
          </a>
        </div>
      </div>
    `;
  }

  async function initShell(activeKey) {
    const headerTarget = document.getElementById('ehoser-header');
    const footerTarget = document.getElementById('ehoser-footer');

    const lock = checkUnderageLock();
    if (lock && lock.locked) {
      document.body.innerHTML = `
        <div class="min-h-screen flex items-center justify-center p-4 bg-background text-on-surface">
          <div class="w-full max-w-md rounded-3xl legend-halo-border legend-card p-8 text-center flex flex-col items-center gap-4 shadow-2xl">
            <div class="w-16 h-16 rounded-2xl bg-error-container/60 border border-error/40 flex items-center justify-center text-error">
              <span class="material-symbols-outlined text-[36px]">block</span>
            </div>
            <h1 class="font-headline-sm text-2xl font-extrabold text-error">Du bist noch zu jung</h1>
            <p class="text-sm text-on-surface-variant leading-relaxed">
              ehoser+ ist erst ab <strong>13 Jahren</strong> nutzbar. Dein gespeichertes Alter (${lock.age} Jahre) bleibt gesperrt und kann nicht korrigiert werden, bis du 13 Jahre alt bist.
            </p>
          </div>
        </div>
      `;
      return null;
    }

    let user = null;
    let meData = null;
    let detectedLang = null;
    let platformConfig = null;
    window.__EHOSER_OFFLINE__ = !navigator.onLine;
    try {
      const me = await apiFetch('/api/auth/me');
      meData = me;
      window.__EHOSER_ME__ = me;
      window.__EHOSER_OFFLINE__ = false;
      if (me && me.detectedLanguage) detectedLang = me.detectedLanguage;
      if (me && me.platformConfig) platformConfig = me.platformConfig;
      if (me && me.user) {
        user = me.user;
        try { localStorage.setItem('ehoser_cached_user', JSON.stringify(me.user)); } catch {}
      } else if (getToken()) {
        setToken('');
        try { localStorage.removeItem('ehoser_cached_user'); } catch {}
      }
    } catch (err) {
      if (isOfflineError(err)) {
        window.__EHOSER_OFFLINE__ = true;
        try {
          const cached = localStorage.getItem('ehoser_cached_user');
          if (cached) user = JSON.parse(cached);
        } catch {}
      } else {
        user = null;
      }
    }
    if (!window.__EHOSER_OFFLINE__ && localStorage.getItem('ehoser_lang_manual') !== '1') {
      if (detectedLang) {
        localStorage.setItem('ehoser_lang', detectedLang);
      } else {
        try {
          const geo = await apiFetch('/api/geo/language');
          if (geo && geo.language) localStorage.setItem('ehoser_lang', geo.language);
        } catch {}
      }
    }
    const appMode = isAppMode();
    const publicPages = ['/gate/', '/login/', '/register/', '/forgot-password/'];
    if (!user && !publicPages.some((p) => window.location.pathname.startsWith(p))) {
      window.location.href = appMode ? '/login/?app=1' : '/login/';
      return null;
    }
    if (user && appMode && !window.location.pathname.startsWith('/chat/') && !publicPages.some((p) => window.location.pathname.startsWith(p))) {
      window.location.href = '/chat/?app=1';
      return null;
    }
    window.__EHOSER_USER__ = user;
    const isKindlyMode = Boolean(user && (user.isKindly || user.account_type === 'kindly'));
    const userThemeMeta = user && user.active_theme ? getThemeMeta(user.active_theme) : THEMES[0];
    if (isKindlyMode) {
      applyTheme(userThemeMeta.kindly ? userThemeMeta.id : 'kindly');
    } else if (user && user.active_theme) {
      applyTheme(user.active_theme);
    }

    if (headerTarget && !appMode) {
      const isAdmin = Boolean(user && (user.isAdmin !== undefined ? user.isAdmin : (user.role === 'Admin' || String(user.username || '').toLowerCase() === 'nils')));
      let visibleNav = isKindlyMode
        ? NAV_ITEMS.filter((it) => !['api', 'developer', 'labs'].includes(it.key))
        : [...NAV_ITEMS];
      if (isAdmin) {
        visibleNav.push({ key: 'admin', label: user?.isOwner ? 'Eigentümer & Admin' : 'Admin', href: '/admin/', icon: user?.isOwner ? 'crown' : 'admin_panel_settings' });
      }
      const navHtml = visibleNav.map((item, idx) => {
        const isActive = item.key === activeKey;
        const cls = isActive
          ? 'relative z-10 px-3.5 py-1.5 rounded-full font-label-md text-xs nav-active-pill transition-all duration-150 flex items-center gap-1.5'
          : 'relative z-10 px-3.5 py-1.5 rounded-full font-label-md text-xs text-on-surface-variant hover:text-primary hover:bg-primary/10 transition-all duration-150 flex items-center gap-1.5';
        return `<a href="${item.href}" data-nav-idx="${idx}" data-nav-key="${item.key}" class="${cls}" ${isActive ? 'aria-current="page"' : ''}><span class="material-symbols-outlined text-[15px]">${item.icon}</span><span>${item.label}</span></a>`;
      }).join('');

      const mobileNavHtml = visibleNav.map((item) => {
        const isActive = item.key === activeKey;
        const cls = isActive
          ? 'px-3 py-2 rounded-xl nav-active-pill text-sm flex items-center gap-2'
          : 'px-3 py-2 rounded-xl text-on-surface-variant hover:bg-primary/10 hover:text-primary text-sm flex items-center gap-2';
        return `<a href="${item.href}" class="${cls}"><span class="material-symbols-outlined text-[18px]">${item.icon}</span><span>${item.label}</span></a>`;
      }).join('');

      const displayName = user ? user.display_name : 'Anmelden';
      const statusText = user ? (user.status_text || 'Online') : 'Gast-Modus';
      const dotClass = user ? 'bg-emerald-400' : 'bg-amber-400/70';

      headerTarget.innerHTML = `
        <header id="ehPullHeader" class="fixed top-0 w-full z-50 bg-[#0c0905]/78 backdrop-blur-2xl border-b border-amber-300/12 shadow-[0_14px_45px_rgba(0,0,0,0.45)]">
          <div class="h-16 w-full max-w-[1440px] mx-auto px-4 sm:px-8 flex items-center justify-between gap-4">
            <a href="/" class="flex items-center gap-2.5 group shrink-0">
              <span class="w-8 h-8 rounded-xl bg-primary/15 border border-primary/35 flex items-center justify-center text-primary group-hover:bg-primary/25 transition">
                <span aria-hidden="true" class="material-symbols-outlined text-[18px]" style="font-variation-settings:'FILL' 1;">crown</span>
              </span>
              <div class="flex items-center gap-0.5">
                <span id="ehHeaderBrandWord" class="font-headline-md text-lg font-extrabold tracking-tight gold-text-gradient">ehoser</span>
                <span class="font-headline-md text-lg font-extrabold text-secondary">+</span>
              </div>
            </a>

            <nav id="ehNavBar" class="relative hidden md:flex items-center gap-1 px-1.5 py-1 rounded-full bg-white/[0.03] border border-white/[0.08]">
              <div id="ehNavSweepPill" class="pointer-events-none absolute top-1 bottom-1 left-0 rounded-full nav-active-pill opacity-0 transition-all duration-75 ease-out z-0"></div>
              ${navHtml}
            </nav>

            <div class="flex items-center gap-2">
              <button id="ehAppSwitcherBtn" type="button" title="App-Switcher öffnen (Tab)" class="hidden sm:flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-white/[0.03] hover:bg-primary/10 border border-white/[0.08] hover:border-primary/30 text-xs text-on-surface-variant hover:text-primary transition">
                <span aria-hidden="true" class="material-symbols-outlined text-[16px] text-primary">grid_view</span>
                <span class="font-medium">Alle Apps</span>
                <kbd class="text-[10px] font-mono px-1.5 py-0.5 rounded bg-white/[0.06] text-outline">Tab</kbd>
              </button>
              <button id="ehCmdBtn" type="button" title="Schnellsuche (Strg+K)" class="hidden lg:flex items-center gap-1.5 px-2.5 py-1.5 rounded-full bg-white/[0.03] hover:bg-primary/10 border border-white/[0.08] hover:border-primary/25 text-xs text-on-surface-variant hover:text-primary transition">
                <span aria-hidden="true" class="material-symbols-outlined text-[15px] text-primary">search</span>
                <kbd class="text-[10px] font-mono opacity-80">⌘K</kbd>
              </button>
              <button id="ehHeaderUserBtn" title="Konto &amp; Einstellungen öffnen" class="flex items-center gap-2.5 px-1.5 sm:pl-3.5 sm:pr-1.5 py-1 rounded-full bg-white/[0.03] hover:bg-primary/10 border border-amber-300/20 hover:border-primary/45 transition group">
                <div class="hidden sm:flex flex-col text-right">
                  <span class="font-label-md text-xs font-bold text-secondary group-hover:text-primary transition truncate max-w-[130px]">${escHtml(displayName)}</span>
                  <div class="flex items-center justify-end gap-1.5">
                    <span class="w-1.5 h-1.5 rounded-full ${dotClass}"></span>
                    <span class="font-label-xs text-[10px] text-outline">${escHtml(statusText)}</span>
                  </div>
                </div>
                ${user ? renderAvatarHtml(user.display_name, user.avatar_url, 'w-8 h-8 text-xs', 'border border-primary/40') : '<div class="w-8 h-8 rounded-full bg-[#151109] flex items-center justify-center text-primary"><span class="material-symbols-outlined text-[18px]">login</span></div>'}
              </button>
              <button id="ehMobileMenuBtn" aria-label="Navigation umschalten" class="md:hidden w-9 h-9 rounded-xl bg-white/[0.04] border border-primary/25 flex items-center justify-center text-primary">
                <span aria-hidden="true" class="material-symbols-outlined">menu</span>
              </button>
            </div>
          </div>
          <div id="ehMobileNav" class="hidden md:hidden px-4 pb-4 pt-2 bg-[#0b0804]/92 backdrop-blur-xl border-t border-white/10 grid grid-cols-2 sm:grid-cols-4 gap-2 shadow-2xl">
            ${mobileNavHtml}
            <button type="button" onclick="window.EhoserUI.toggleAppSwitcher(true)" class="px-3 py-2 rounded-xl text-primary hover:bg-primary/10 text-sm flex items-center gap-2"><span aria-hidden="true" class="material-symbols-outlined text-[18px]">grid_view</span><span>Alle Apps</span></button>
            <button type="button" onclick="window.EhoserUI.openCommandPalette()" class="px-3 py-2 rounded-xl text-primary hover:bg-primary/10 text-sm flex items-center gap-2"><span aria-hidden="true" class="material-symbols-outlined text-[18px]">search</span><span>Suche</span></button>
          </div>
        </header>
      `;

      (() => {

        // Sequential Left-to-Right / Right-to-Left Nav Tab Sweep Transition
        const navBar = document.getElementById('ehNavBar');
        const sweepPill = document.getElementById('ehNavSweepPill');
        if (navBar) {
          const navLinks = Array.from(navBar.querySelectorAll('a[data-nav-idx]'));
          let sweepTimer = null;
          let sweeping = false;

          const activateStep = (idx) => {
            navLinks.forEach((lnk, i) => {
              const on = i === idx;
              lnk.classList.toggle('nav-active-pill', on);
              lnk.classList.toggle('text-on-surface-variant', !on);
            });
            const el = navLinks[idx];
            if (sweepPill && el) {
              sweepPill.style.opacity = '0.95';
              sweepPill.style.width = `${el.offsetWidth}px`;
              sweepPill.style.transform = `translate3d(${el.offsetLeft}px, 0, 0)`;
            }
          };

          navLinks.forEach((link) => {
            link.addEventListener('click', (ev) => {
              if (ev.metaKey || ev.ctrlKey || ev.shiftKey || ev.altKey || ev.button !== 0) return;
              const toIdx = Number(link.dataset.navIdx);
              const href = link.getAttribute('href');
              let fromIdx = navLinks.findIndex((lnk) => lnk.classList.contains('nav-active-pill'));
              if (fromIdx < 0) fromIdx = 0;
              if (fromIdx === toIdx) return;

              ev.preventDefault();
              if (sweeping && sweepTimer) clearTimeout(sweepTimer);
              sweeping = true;

              const stepDir = toIdx > fromIdx ? 1 : -1;
              const steps = [];
              for (let i = fromIdx; i !== toIdx + stepDir; i += stepDir) {
                steps.push(i);
              }
              const hopMs = Math.max(55, Math.min(85, Math.round(420 / Math.max(1, steps.length - 1))));
              activateStep(steps[0]);
              let cursor = 1;

              const advance = () => {
                if (cursor < steps.length) {
                  activateStep(steps[cursor]);
                  cursor += 1;
                  sweepTimer = setTimeout(advance, hopMs);
                } else {
                  sweepTimer = setTimeout(() => {
                    sweeping = false;
                    navigateTo(href);
                  }, 90);
                }
              };
              sweepTimer = setTimeout(advance, 20);
            });
          });
        }
      })();

      document.getElementById('ehHeaderUserBtn').onclick = () => {
        if (user) navigateTo('/account/');
        else navigateTo('/login/');
      };
      const cmdBtn = document.getElementById('ehCmdBtn');
      if (cmdBtn) cmdBtn.onclick = openCommandPalette;
      const switcherBtn = document.getElementById('ehAppSwitcherBtn');
      if (switcherBtn) switcherBtn.onclick = () => toggleAppSwitcher();
      if (!window.__EHOSER_TAB_SWITCHER_BOUND) {
        window.__EHOSER_TAB_SWITCHER_BOUND = true;
        document.addEventListener('keydown', (e) => {
          if (e.key !== 'Tab' || e.shiftKey || e.ctrlKey || e.metaKey || e.altKey) return;
          const openPanel = document.getElementById('ehAppSwitcherPanel');
          if (openPanel) {
            e.preventDefault();
            toggleAppSwitcher(false);
            return;
          }
          const ae = document.activeElement;
          const tag = ae ? String(ae.tagName || '').toUpperCase() : '';
          const isTyping = tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT' || (ae && ae.isContentEditable);
          if (isTyping || document.getElementById('ehoser-cmd-palette')) return;
          e.preventDefault();
          toggleAppSwitcher(true);
        });
      }
      document.getElementById('ehMobileMenuBtn').onclick = () => {
        document.getElementById('ehMobileNav').classList.toggle('hidden');
      };
      applyTheme(isKindlyMode ? (userThemeMeta.kindly ? userThemeMeta.id : 'kindly') : ((user && user.active_theme) || localStorage.getItem(THEME_KEY) || 'golden'));

      const existingBanner = document.getElementById('ehOwnerGlobalBanner');
      if (existingBanner) existingBanner.remove();
      if (meData && ((meData.ownerBanner && meData.ownerBanner.text) || (meData.ownerLockdownActive && user && user.isOwner))) {
        const bannerEl = document.createElement('div');
        bannerEl.id = 'ehOwnerGlobalBanner';
        const st = meData.ownerBanner?.style || 'gold';
        const styleMap = {
          gold: 'bg-amber-500/20 border-amber-400/45 text-amber-200',
          info: 'bg-sky-500/20 border-sky-400/45 text-sky-200',
          warn: 'bg-orange-500/25 border-orange-400/50 text-orange-200',
          danger: 'bg-red-600/25 border-red-400/50 text-red-200'
        };
        const badgeCls = styleMap[st] || styleMap.gold;
        bannerEl.className = `fixed top-16 left-0 right-0 z-40 border-b backdrop-blur-md px-4 py-1.5 text-center text-xs font-semibold flex items-center justify-center gap-3 ${badgeCls}`;
        const lockBadge = (meData.ownerLockdownActive && user && user.isOwner)
          ? `<a href="/admin/#owner" class="px-2 py-0.5 rounded-full bg-red-500/30 border border-red-400/50 text-[10px] font-mono font-bold text-red-200 hover:brightness-110">🔒 LOCKDOWN AKTIV</a>`
          : '';
        const textPart = meData.ownerBanner?.text ? `<span>📢 ${escHtml(meData.ownerBanner.text)}</span>` : '';
        bannerEl.innerHTML = `${lockBadge}${textPart}`;
        document.body.appendChild(bannerEl);
      }

      if (isKindlyMode && ['api', 'developer', 'labs'].includes(activeKey)) {
        const mainEl = document.querySelector('main');
        if (mainEl) {
          mainEl.innerHTML = `
            <div class="w-full max-w-lg mx-auto my-12 p-8 rounded-3xl legend-halo-border legend-card text-center flex flex-col items-center gap-4">
              <div class="w-16 h-16 rounded-2xl bg-sky-400/20 border border-sky-300/40 flex items-center justify-center text-sky-300">
                <span class="material-symbols-outlined text-[36px]">child_care</span>
              </div>
              <h2 class="font-headline-sm text-2xl font-extrabold text-secondary">Geschützter Kinder- &amp; Jugendbereich</h2>
              <p class="text-sm text-on-surface-variant leading-relaxed">
                Dieser Bereich ist im <strong>Kinder- &amp; Jugendkonto</strong> geschützt gesperrt. Nutze gerne Chat, Anrufe, Video und die schlaue Lern-KI im Control Center!
              </p>
              <a href="/" class="px-6 py-2.5 rounded-xl btn-legend-gold text-sm font-bold">Zurück zur Startseite</a>
            </div>
          `;
        }
      }

      const verifyHidden = (() => { try { return sessionStorage.getItem('ehoser_hide_verify_banner') === '1'; } catch { return false; } })();
      if (user && user.email && user.email.includes('@') && !user.email_verified && !verifyHidden && activeKey !== 'account' && !document.getElementById('ehVerifyBanner')) {
        const banner = document.createElement('div');
        banner.id = 'ehVerifyBanner';
        banner.className = 'fixed bottom-4 left-4 right-4 sm:right-auto sm:left-5 sm:bottom-5 z-[110] sm:max-w-sm rounded-2xl bg-[#100c07]/95 backdrop-blur-xl border border-amber-300/30 p-3.5 shadow-[0_20px_50px_rgba(0,0,0,0.85)] flex items-center gap-3';
        banner.innerHTML = `
          <span aria-hidden="true" class="material-symbols-outlined text-amber-400 text-[22px] shrink-0">mark_email_unread</span>
          <div class="min-w-0 flex-1">
            <div class="text-xs font-bold text-amber-200">E-Mail noch nicht verifiziert</div>
            <div class="text-[11px] text-on-surface-variant truncate">${escHtml(user.email)}</div>
          </div>
          <button type="button" id="ehVerifyNowBtn" class="px-3 py-1.5 rounded-xl btn-legend-gold text-[11px] font-bold shrink-0">Bestätigen</button>
          <button type="button" id="ehVerifyCloseBtn" aria-label="Hinweis ausblenden" class="w-7 h-7 rounded-lg hover:bg-white/10 text-on-surface-variant hover:text-white flex items-center justify-center shrink-0 transition">
            <span aria-hidden="true" class="material-symbols-outlined text-[16px]">close</span>
          </button>
        `;
        document.body.appendChild(banner);
        document.getElementById('ehVerifyNowBtn').onclick = () => navigateTo('/account/');
        document.getElementById('ehVerifyCloseBtn').onclick = () => {
          try { sessionStorage.setItem('ehoser_hide_verify_banner', '1'); } catch {}
          banner.remove();
        };
      }
    }

    const isAdminUserClient = Boolean(user && (user.role === 'Admin' || String(user.username || '').toLowerCase() === 'nils'));
    if (platformConfig && platformConfig.maintenanceMode && !isAdminUserClient && !publicPages.some((p) => window.location.pathname.startsWith(p))) {
      document.body.innerHTML = `
        <div class="min-h-screen flex items-center justify-center p-4 bg-background text-on-surface">
          <div class="w-full max-w-md rounded-3xl legend-halo-border legend-card p-8 text-center flex flex-col items-center gap-4 shadow-2xl">
            <div class="w-16 h-16 rounded-2xl bg-primary/15 border border-primary/40 flex items-center justify-center text-primary">
              <span class="material-symbols-outlined text-[36px]">engineering</span>
            </div>
            <span class="px-3 py-0.5 rounded-full bg-primary/15 border border-primary/30 text-[10px] font-mono uppercase tracking-widest text-primary font-bold">Wartungsmodus</span>
            <h1 class="font-headline-sm text-2xl font-extrabold gold-text-gradient">ehoser+ kurze Pause</h1>
            <p class="text-sm text-on-surface-variant leading-relaxed">${escHtml(platformConfig.maintenanceMessage || 'ehoser+ wird gerade gewartet.')}</p>
            <button type="button" onclick="window.location.reload()" class="px-5 py-2.5 rounded-xl btn-legend-gold text-xs font-bold">Erneut prüfen</button>
          </div>
        </div>
      `;
      return null;
    }

    if (user && platformConfig && platformConfig.announcement && platformConfig.announcement.type !== 'off' && platformConfig.announcement.text && !document.getElementById('ehPlatformAnnouncement')) {
      const ann = platformConfig.announcement;
      const dismissKey = 'ehoser_ann_dismiss_' + ann.type + '_' + ann.text.slice(0, 40);
      if (sessionStorage.getItem(dismissKey) !== '1') {
        const styleMap = {
          info: 'border-sky-400/45 text-sky-200',
          warning: 'border-amber-400/55 text-amber-200',
          success: 'border-emerald-400/45 text-emerald-200',
          promo: 'border-primary/60 text-primary'
        };
        const iconMap = { info: 'campaign', warning: 'warning', success: 'verified', promo: 'auto_awesome' };
        const annBox = document.createElement('div');
        annBox.id = 'ehPlatformAnnouncement';
        annBox.className = `fixed top-5 right-5 z-[115] max-w-sm rounded-2xl bg-[#120e07]/95 backdrop-blur-xl border ${styleMap[ann.type] || styleMap.info} p-3.5 shadow-[0_18px_48px_rgba(0,0,0,0.85)] flex items-start gap-3`;
        const safeHref = ann.ctaHref && ann.ctaHref.startsWith('/') ? ann.ctaHref : '';
        annBox.innerHTML = `
          <span class="material-symbols-outlined text-[20px] shrink-0 mt-0.5">${iconMap[ann.type] || 'campaign'}</span>
          <div class="min-w-0 flex-1 text-xs leading-relaxed">
            <div class="font-semibold text-on-surface">${escHtml(ann.text)}</div>
            ${ann.ctaLabel && safeHref ? `<a href="${escHtml(safeHref)}" class="inline-block mt-1.5 text-[11px] font-bold text-primary hover:underline">${escHtml(ann.ctaLabel)} →</a>` : ''}
          </div>
          <button type="button" id="ehDismissAnnBtn" class="text-outline hover:text-on-surface shrink-0"><span class="material-symbols-outlined text-[17px]">close</span></button>
        `;
        document.body.appendChild(annBox);
        annBox.querySelector('#ehDismissAnnBtn').onclick = () => {
          try { sessionStorage.setItem(dismissKey, '1'); } catch {}
          annBox.remove();
        };
      }
    }

    if (footerTarget) {
      footerTarget.innerHTML = `
        <footer class="relative z-10 w-full border-t border-white/10 bg-[#090704]/60 backdrop-blur-md mt-8">
          <div class="w-full max-w-[1200px] mx-auto px-4 sm:px-6 py-4 flex flex-col sm:flex-row items-center justify-between gap-3 text-xs text-on-surface-variant">
            <div class="flex items-center gap-2">
              <span class="font-bold text-primary">ehoser+</span>
              <span class="text-white/25">·</span>
              <span>Mehr als eine Plattform</span>
            </div>
            <div class="flex flex-wrap items-center justify-center gap-4">
              <a href="/" class="hover:text-primary transition">Start</a>
              <a href="/chat/" class="hover:text-primary transition">Chat</a>
              <a href="/control-center/" class="hover:text-primary transition">Apps</a>
              ${isKindlyMode ? '' : '<a href="/labs/" class="hover:text-primary transition">ehoser bot</a>'}
              <a href="/account/" class="hover:text-primary transition">Mein Konto</a>
            </div>
          </div>
        </footer>
      `;
    }

    if (user && !window.__EHOSER_RTC_WATCHING) {
      window.__EHOSER_RTC_WATCHING = true;
      const seenInvites = new Set();
      const urlCallId = new URLSearchParams(window.location.search).get('callId');
      if (urlCallId) seenInvites.add(urlCallId);

      const pollInbox = async () => {
        if (document.visibilityState !== 'visible' || isOffline()) return;
        try {
          const data = await apiFetch('/api/rtc/inbox');
          const inv = (data.invites || [])[0];
          if (!inv || seenInvites.has(inv.call_id)) return;
          seenInvites.add(inv.call_id);
          showIncomingCallBanner(inv);
        } catch {}
      };
      setTimeout(pollInbox, 1200);
      setInterval(pollInbox, 4000);
    }

    translatePageDom(getLang());
    document.dispatchEvent(new CustomEvent('ehoser:ready', { detail: { user } }));
    return user;
  }

  function showIncomingCallBanner(inv) {
    const old = document.getElementById('ehoser-incoming-call');
    if (old) old.remove();
    const banner = document.createElement('div');
    banner.id = 'ehoser-incoming-call';
    banner.className = 'fixed top-24 right-4 sm:right-6 z-[9996] w-[calc(100vw-2rem)] max-w-sm rounded-2xl bg-gradient-to-br from-[#281e0c]/95 via-[#18130a]/95 to-[#0b0904]/95 backdrop-blur-2xl border-2 border-primary/70 p-4 shadow-[0_0_50px_rgba(245,158,11,0.5)] animate-fade-in';
    const isVideo = inv.mode === 'video';
    banner.innerHTML = `
      <div class="flex items-center gap-3.5">
        <div class="relative shrink-0">
          ${renderAvatarHtml(inv.from_display_name, inv.from_avatar_url, 'w-12 h-12 text-base')}
          <span class="absolute -bottom-1 -right-1 w-5 h-5 rounded-full bg-emerald-400 text-black flex items-center justify-center animate-bounce">
            <span class="material-symbols-outlined text-[13px]">${isVideo ? 'videocam' : 'call'}</span>
          </span>
        </div>
        <div class="min-w-0 flex-1">
          <div class="text-[10px] font-mono uppercase tracking-widest text-primary font-bold">Eingehender ${isVideo ? 'Video-Call' : 'Audio-Anruf'}</div>
          <div class="font-bold text-sm text-secondary truncate">${escHtml(inv.from_display_name)}</div>
          <div class="text-[11px] text-outline truncate">@${escHtml(inv.from_username)}</div>
        </div>
      </div>
      <div class="grid grid-cols-2 gap-2.5 mt-3.5">
        <button id="ehIncReject" class="py-2 rounded-xl bg-error/20 hover:bg-error/35 text-error border border-error/40 text-xs font-bold flex items-center justify-center gap-1.5 transition">
          <span class="material-symbols-outlined text-[16px]">call_end</span> Ablehnen
        </button>
        <button id="ehIncAccept" class="py-2 rounded-xl bg-gradient-to-r from-emerald-500 to-emerald-400 text-black text-xs font-extrabold flex items-center justify-center gap-1.5 shadow-[0_0_20px_rgba(52,211,153,0.45)] hover:brightness-110 transition">
          <span class="material-symbols-outlined text-[16px]">${isVideo ? 'videocam' : 'call'}</span> Annehmen
        </button>
      </div>
    `;
    document.body.appendChild(banner);
    banner.querySelector('#ehIncReject').onclick = async () => {
      banner.remove();
      try {
        await apiFetch('/api/rtc/signal', {
          method: 'POST',
          body: JSON.stringify({ callId: inv.call_id, toUserId: inv.from_user_id, mode: inv.mode, roomId: inv.room_id, type: 'reject' })
        });
      } catch {}
    };
    banner.querySelector('#ehIncAccept').onclick = () => {
      banner.remove();
      if (window.location.pathname.startsWith('/chat/')) {
        document.dispatchEvent(new CustomEvent('ehoser:accept-incoming-call', { detail: inv }));
        return;
      }
      const appSuffix = isAppMode() ? '&app=1' : '';
      navigateTo(`/chat/?callId=${encodeURIComponent(inv.call_id)}&peer=${encodeURIComponent(inv.from_user_id)}&role=callee&mode=${encodeURIComponent(inv.mode || 'audio')}&room=${encodeURIComponent(inv.room_id || inv.call_id)}${appSuffix}`);
    };
    setTimeout(() => { if (document.body.contains(banner)) banner.remove(); }, 55000);
  }

  function toggleAppSwitcher(forceState) {
    const existing = document.getElementById('ehAppSwitcherBackdrop');
    if (existing) {
      if (forceState === true) return;
      const panel = document.getElementById('ehAppSwitcherPanel');
      if (panel) {
        panel.style.opacity = '0';
        panel.style.transform = 'translateY(-10px) scale(0.98)';
      }
      existing.style.opacity = '0';
      setTimeout(() => existing.remove(), 180);
      return;
    }
    if (forceState === false) return;

    const u = window.__EHOSER_USER__;
    const kindly = Boolean(u && (u.isKindly || u.account_type === 'kindly'));
    const isAdmin = Boolean(u && (u.isAdmin !== undefined ? u.isAdmin : (u.role === 'Admin' || u.role === 'Gründer' || String(u.username || '').toLowerCase() === 'nils')));
    const apps = [
      { label: 'Startseite', desc: 'Übersicht & Schnellstart', icon: 'home', href: '/' },
      { label: 'Chat & Anrufe', desc: 'Nachrichten, Sprach- & Videoanrufe', icon: 'forum', href: '/chat/' },
      { label: 'Control Center', desc: 'Alle Apps auf einen Blick', icon: 'apps', href: '/control-center/' },
      ...(kindly ? [] : [{ label: 'ehoser bot', desc: 'KI-Studio mit EB1–EB7', icon: 'smart_toy', href: '/labs/' }]),
      { label: 'KI-Assistent', desc: 'Direkt Fragen stellen', icon: 'auto_awesome', href: '/control-center/?app=ki' },
      { label: 'Spiele', desc: 'Spielen & Coins sammeln', icon: 'sports_esports', href: '/control-center/?app=games' },
      { label: 'Weltkarte', desc: 'Interaktive Weltkarte', icon: 'public', href: '/control-center/?app=world' },
      { label: 'Notizen', desc: 'Schnelle Notizen speichern', icon: 'edit_note', href: '/control-center/?app=notes' },
      { label: 'Wetter', desc: 'Aktuelle Vorhersage', icon: 'partly_cloudy_day', href: '/control-center/?app=weather' },
      { label: 'Mein Konto', desc: 'Profil, Design & Sicherheit', icon: 'manage_accounts', href: '/account/' },
      ...(kindly ? [] : [
        { label: 'API-Portal', desc: 'Keys, Docs & Sandbox', icon: 'api', href: '/api-portal/' },
        { label: 'Developer', desc: 'Projekte & Webhooks', icon: 'terminal', href: '/developer/' }
      ]),
      ...(isAdmin ? [{ label: 'Admin', desc: 'Verwaltung & Schutzliste', icon: 'admin_panel_settings', href: '/admin/' }] : [])
    ];

    const backdrop = document.createElement('div');
    backdrop.id = 'ehAppSwitcherBackdrop';
    backdrop.className = 'fixed inset-0 z-[180] bg-black/55 backdrop-blur-md flex items-start justify-center pt-20 px-4 transition-opacity duration-200 opacity-0';
    backdrop.innerHTML = `
      <div id="ehAppSwitcherPanel" class="w-full max-w-3xl rounded-3xl bg-[#100c07]/95 backdrop-blur-2xl border border-amber-300/25 shadow-[0_28px_80px_rgba(0,0,0,0.8)] p-5 sm:p-6 transition-all duration-200 ease-out" style="opacity:0; transform: translateY(-10px) scale(0.98);">
        <div class="flex items-center justify-between gap-3 pb-3.5 mb-4 border-b border-white/10">
          <div class="flex items-center gap-2.5">
            <span class="w-8 h-8 rounded-xl bg-primary/15 border border-primary/35 flex items-center justify-center text-primary">
              <span aria-hidden="true" class="material-symbols-outlined text-[18px]">grid_view</span>
            </span>
            <div>
              <div class="text-sm font-extrabold text-white">Alle Apps</div>
              <div class="text-[11px] text-on-surface-variant">Drücke <kbd class="px-1.5 py-0.5 rounded bg-white/10 font-mono text-[10px]">Tab</kbd> oder <kbd class="px-1.5 py-0.5 rounded bg-white/10 font-mono text-[10px]">Esc</kbd> zum Schließen</div>
            </div>
          </div>
          <button id="ehAppSwitcherClose" type="button" aria-label="App-Switcher schließen" class="w-8 h-8 rounded-xl bg-white/[0.04] hover:bg-white/[0.1] border border-white/10 flex items-center justify-center text-on-surface-variant hover:text-white transition">
            <span aria-hidden="true" class="material-symbols-outlined text-[18px]">close</span>
          </button>
        </div>
        <div class="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 gap-2.5">
          ${apps.map((a) => `
            <a href="${a.href}" class="group rounded-2xl p-3.5 bg-white/[0.03] hover:bg-primary/12 border border-white/[0.08] hover:border-primary/40 flex flex-col gap-2 transition">
              <span class="w-9 h-9 rounded-xl bg-primary/12 border border-primary/25 flex items-center justify-center text-primary group-hover:bg-primary/20 transition">
                <span aria-hidden="true" class="material-symbols-outlined text-[20px]">${a.icon}</span>
              </span>
              <div class="min-w-0">
                <div class="text-xs font-bold text-white group-hover:text-primary transition truncate">${escHtml(a.label)}</div>
                <div class="text-[11px] text-on-surface-variant truncate mt-0.5">${escHtml(a.desc)}</div>
              </div>
            </a>
          `).join('')}
        </div>
      </div>
    `;
    document.body.appendChild(backdrop);

    requestAnimationFrame(() => {
      backdrop.style.opacity = '1';
      const panel = document.getElementById('ehAppSwitcherPanel');
      if (panel) {
        panel.style.opacity = '1';
        panel.style.transform = 'translateY(0) scale(1)';
      }
    });

    const onEsc = (e) => {
      if (e.key === 'Escape') {
        document.removeEventListener('keydown', onEsc);
        toggleAppSwitcher(false);
      }
    };
    document.addEventListener('keydown', onEsc);
    document.getElementById('ehAppSwitcherClose').onclick = () => {
      document.removeEventListener('keydown', onEsc);
      toggleAppSwitcher(false);
    };
    backdrop.addEventListener('click', (e) => {
      if (e.target === backdrop) {
        document.removeEventListener('keydown', onEsc);
        toggleAppSwitcher(false);
      }
    });
  }

  window.EhoserUI = {
    LANGUAGES,
    THEMES,
    isAppMode,
    isOffline,
    isOfflineError,
    getThemeMeta,
    calculateAgeClient,
    checkUnderageLock,
    getLang,
    setLang,
    detectIpLanguage,
    translatePageDom,
    applyTheme,
    getToken,
    setToken,
    navigateTo,
    apiFetch,
    showToast,
    escHtml,
    formatBirthday,
    renderAvatarHtml,
    compressAvatarFile,
    startDirectRtcCall,
    openUserProfile,
    openLegalModal,
    openAuthModal,
    openCommandPalette,
    toggleAppSwitcher,
    renderAuthGate,
    initShell
  };
})();
