let RA_TEACHERS = [];
let MTs_TEACHERS = [];
let PAUD_TEACHERS = [];
let TPQ_TEACHERS = [];
let NEWS_GALLERY_ITEMS = [];
let siteContent = null;
let virtualTourInitialized = false;
let activePage = 'beranda';

function escapeHtml(value) {
  return String(value ?? '').replace(/[&<>"']/g, character => ({
    '&': '&amp;',
    '<': '&lt;',
    '>': '&gt;',
    '"': '&quot;',
    "'": '&#39;'
  })[character]);
}

function wireInlineHandlers(root = document) {
  const attributeEvents = {
    'onclick': 'click',
    'onchange': 'change',
    'onsubmit': 'submit',
  };

  const elements = new Set();
  if (root.nodeType === Node.ELEMENT_NODE &&
    root.matches('[onclick],[onchange],[onsubmit]')) {
    elements.add(root);
  }
  root.querySelectorAll?.('[onclick],[onchange],[onsubmit]').forEach(element => {
    elements.add(element);
  });

  elements.forEach(element => {
    Object.entries(attributeEvents).forEach(([attribute, eventName]) => {
      const source = element.getAttribute(attribute);
      if (!source) return;
      element.removeAttribute(attribute);

      const match = source.match(/^([A-Za-z_$][\w$]*)\s*\((.*)\)$/);
      if (!match) return;
      const functionName = match[1];
      const argumentText = match[2].trim();

      element.addEventListener(eventName, event => {
        if (eventName === 'submit') event.preventDefault();
        const handler = typeof window[functionName] === 'function'
          ? window[functionName]
          : null;
        if (!handler) return;

        const argumentsList = [];
        let current = '';
        let quote = null;
        let depth = 0;
        for (let index = 0; index < argumentText.length; index += 1) {
          const character = argumentText[index];
          if (quote) {
            current += character;
            if (character === quote && argumentText[index - 1] !== '\\') quote = null;
            continue;
          }
          if (character === "'" || character === '"') {
            quote = character;
            current += character;
          } else if (character === '(' || character === '[' || character === '{') {
            depth += 1;
            current += character;
          } else if (character === ')' || character === ']' || character === '}') {
            depth -= 1;
            current += character;
          } else if (character === ',' && depth === 0) {
            argumentsList.push(current.trim());
            current = '';
          } else {
            current += character;
          }
        }
        if (argumentText) argumentsList.push(current.trim());

        const values = argumentsList.map(argument => {
          if (argument === 'event') return event;
          if (/^-?\d+(?:\.\d+)?$/.test(argument)) return Number(argument);
          if (argument === 'true') return true;
          if (argument === 'false') return false;
          if (/^['"].*['"]$/.test(argument)) {
            return argument.slice(1, -1).replace(/\\(['"\\])/g, '$1');
          }
          return argument;
        });
        handler(...values);
      });
    });
  });
}

function safeImageUrl(value) {
  const raw = String(value || '').trim();
  if (!raw) return '';
  if (/^(data|blob):/i.test(raw)) return raw;
  let path = raw;
  if (path.startsWith('/uploads/') || path.startsWith('/images/')) {
    path = './' + path.slice(1);
  }
  try {
    const base = new URL('.', location.href).href;
    const resolved = new URL(path, base);
    return resolved.protocol === 'https:' || resolved.protocol === 'http:' ? resolved.href : '';
  } catch {
    return '';
  }
}

function applySiteFields(fields) {
  if (typeof fields.browserTitle === 'string') document.title = fields.browserTitle;
  const descriptionMeta = document.querySelector('meta[name="description"]');
  if (descriptionMeta && typeof fields.siteDescription === 'string') {
    descriptionMeta.setAttribute('content', fields.siteDescription);
  }
  document.querySelectorAll('[data-site-field]').forEach(element => {
    const key = element.getAttribute('data-site-field');
    if (key && typeof fields[key] === 'string') {
      element.textContent = fields[key];
    }
  });
  document.querySelectorAll('[data-site-image]').forEach(element => {
    const key = element.getAttribute('data-site-image');
    const imageUrl = key ? safeImageUrl(fields[key]) : '';
    if (imageUrl) {
      element.setAttribute('src', imageUrl);
      element.classList.remove('hidden');
    } else {
      element.classList.add('hidden');
    }
  });

  const phone = String(fields.contactWhatsapp || '').replace(/\D/g, '');
  const internationalPhone = phone.startsWith('0') ? `62${phone.slice(1)}` : phone;
  document.querySelectorAll('[data-site-whatsapp]').forEach(link => {
    link.setAttribute('href', `https://wa.me/${internationalPhone}`);
  });
  document.querySelectorAll('[data-site-email]').forEach(link => {
    link.setAttribute('href', `mailto:${fields.contactEmail}`);
  });
  const mapQuery = encodeURIComponent(fields.contactAddress);
  document.querySelectorAll('[data-site-map-link]').forEach(link => {
    link.setAttribute('href', `https://maps.google.com/?q=${mapQuery}`);
  });
  document.querySelectorAll('[data-site-map]').forEach(map => {
    map.setAttribute('src', `https://maps.google.com/maps?q=${mapQuery}&t=&z=14&ie=UTF8&iwloc=&output=embed`);
  });

  const favicon = document.querySelector('link[rel="icon"]');
  const foundationLogo = safeImageUrl(fields.logoFoundation);
  if (favicon && foundationLogo) favicon.setAttribute('href', foundationLogo);
}

function getEditableStaticText() {
  const excludedSelectors = [
    '#page-admin',
    '[data-site-field]',
    '[id$="-grid"]',
    '[id$="-list"]',
    '#vtour-scene-title',
    '#vtour-scene-badge',
    '#vtour-info-title',
    '#vtour-info-desc',
  ].join(',');
  const pageLabels = {
    'page-beranda': 'Beranda',
    'page-profil': 'Profil Yayasan',
    'page-lembaga': 'Lembaga',
    'page-virtual': 'Virtual Tour',
    'page-berita': 'Berita & Galeri',
    'page-ppdb': 'PPDB',
    'page-kontak': 'Kontak',
    'site-header': 'Header',
    'site-footer': 'Footer',
  };
  const roots = [
    ...document.querySelectorAll('.page-view:not(#page-admin)'),
    document.querySelector('header'),
    document.querySelector('footer'),
  ].filter(Boolean);
  const records = [];

  roots.forEach(root => {
    const rootId = root.id || (root.tagName.toLowerCase() === 'header' ? 'site-header' : 'site-footer');
    const getElementKey = element => {
      const segments = [];
      let current = element;
      while (current && current !== root) {
        const siblings = Array.from(current.parentElement?.children || [])
          .filter(sibling => sibling.tagName === current.tagName);
        segments.unshift(`${current.tagName.toLowerCase()}-${siblings.indexOf(current)}`);
        current = current.parentElement;
      }
      return segments.join('/');
    };

    const walker = document.createTreeWalker(root, NodeFilter.SHOW_TEXT);
    let node;
    while ((node = walker.nextNode())) {
      const text = node.nodeValue || '';
      const parent = node.parentElement;
      if (!text.trim() || !parent || parent.closest(excludedSelectors) || parent.closest('script,style,svg')) continue;
      const textIndex = Array.from(parent.childNodes)
        .filter(child => child.nodeType === Node.TEXT_NODE)
        .indexOf(node);
      const key = `${rootId}/${getElementKey(parent)}/text-${textIndex}`;
      const normalizedText = text.trim().replace(/\s+/g, ' ');
      records.push({
        key,
        page: pageLabels[rootId] || pageLabels[root.closest('.page-view')?.id] || 'Website',
        label: `${parent.tagName.toLowerCase()} · ${normalizedText.slice(0, 100)}`,
        text,
        node,
      });
    }

    root.querySelectorAll('[aria-label],[title],[placeholder],[alt],[href]').forEach(element => {
      if (element.closest('#page-admin') || element.closest(excludedSelectors)) return;
      ['aria-label', 'title', 'placeholder', 'alt', 'href'].forEach(attribute => {
        const value = element.getAttribute(attribute);
        if (!value || (attribute === 'alt' && element.getAttribute('aria-hidden') === 'true')) return;
        if (attribute === 'href' && !/^https?:\/\/|^mailto:|^tel:|^\//.test(value)) return;
        const key = `attribute/${rootId}/${getElementKey(element)}/${attribute}`;
        records.push({
          key,
          page: pageLabels[rootId] || pageLabels[root.closest('.page-view')?.id] || 'Website',
          label: `${attribute} · ${element.tagName.toLowerCase()} · ${value.slice(0, 100)}`,
          text: value,
          element,
          attribute,
        });
      });
    });
  });

  return records;
}

window.yhmCollectEditableStaticText = getEditableStaticText;

function applyStaticText(content) {
  if (!Array.isArray(content)) return;
  const overrides = new Map(content.map(item => [item.key, item.text]));
  getEditableStaticText().forEach(record => {
    if (!overrides.has(record.key)) return;
    const value = overrides.get(record.key);
    if (record.node) {
      record.node.nodeValue = value;
    } else if (record.element && record.attribute) {
      record.element.setAttribute(record.attribute, value);
    }
  });
}

async function loadSiteContent() {
  const response = await fetch('./data/content.json', { cache: 'no-cache' });
  if (!response.ok) {
    throw new Error(`Server konten menjawab ${response.status}.`);
  }

  const content = await response.json();
  if (
    !content ||
    !content.teachers ||
    !Array.isArray(content.teachers.ra) ||
    !Array.isArray(content.teachers.mts) ||
    !Array.isArray(content.teachers.paud) ||
    !Array.isArray(content.teachers.tpq) ||
    !Array.isArray(content.news)
  ) {
    throw new Error('Data konten situs memiliki format yang tidak valid.');
  }

  siteContent = content;
  RA_TEACHERS = content.teachers.ra;
  MTs_TEACHERS = content.teachers.mts;
  PAUD_TEACHERS = content.teachers.paud;
  TPQ_TEACHERS = content.teachers.tpq;
  NEWS_GALLERY_ITEMS = content.news;
  if (content.virtualTour && Array.isArray(content.virtualTour.scenes)) {
    VTOUR_SCENES = content.virtualTour.scenes.map((scene, index) => {
      let hotspots = [];
      try {
        hotspots = scene.hotspots ? JSON.parse(scene.hotspots) : [];
      } catch {
        hotspots = [];
      }
      hotspots = hotspots.filter(hotspot => {
        if (!hotspot || typeof hotspot !== 'object' || !Number.isFinite(hotspot.yaw) ||
          !Number.isFinite(hotspot.pitch) || hotspot.yaw < -180 || hotspot.yaw > 180 ||
          hotspot.pitch < -35 || hotspot.pitch > 35) return false;
        if (hotspot.type === 'nav') {
          return Number.isInteger(hotspot.targetScene) &&
            hotspot.targetScene >= 0 && hotspot.targetScene < content.virtualTour.scenes.length &&
            typeof hotspot.label === 'string' && hotspot.label.length <= 200;
        }
        if (hotspot.type === 'info') {
          return typeof hotspot.title === 'string' && hotspot.title.length <= 200 &&
            typeof hotspot.desc === 'string' && hotspot.desc.length <= 1000;
        }
        return false;
      }).slice(0, 20);
      return {
        id: index,
        name: scene.name,
        category: scene.category,
        subtitle: scene.subtitle || '',
        skyTop: scene.skyTop || '#0284c7',
        skyBottom: scene.skyBottom || '#bae6fd',
        groundColor: scene.groundColor || '#334155',
        accentColor: scene.accentColor || '#065f46',
        wallColor: scene.wallColor || '#f8fafc',
        bannerText: scene.bannerText || scene.name,
        image: safeImageUrl(scene.image),
        video: String(scene.video || ''),
        hotspots,
      };
    });
  }
  applySiteFields(content.site);
  applyStaticText(content.pageText);
  renderTeachers();
  filterNewsGallery('semua');
  renderEditableSections(content);
  if (!virtualTourInitialized) {
    initVirtualTour();
    virtualTourInitialized = true;
  }
}

function showContentLoadError(error) {
  console.error('Gagal memuat konten situs:', error);
  [
    'ra-teachers-grid',
    'mts-teachers-grid',
    'paud-teachers-grid',
    'tpq-teachers-grid',
    'news-gallery-grid',
    'ra-programs-grid',
    'ra-activities-grid',
    'paud-programs-grid',
    'paud-activities-grid',
    'tpq-programs-grid',
    'tpq-activities-grid',
    'mts-curriculum-grid',
    'mts-subjects-list',
    'mts-extracurricular-grid',
    'mts-achievements-list',
    'ra-achievements-list',
    'paud-achievements-list',
    'tpq-achievements-list',
    'yayasan-objectives-list',
    'ra-objectives-list',
    'mts-objectives-list',
    'paud-objectives-list',
    'tpq-objectives-list',
    'foundation-structure-grid',
    'ra-structure-grid',
    'mts-structure-grid',
    'paud-structure-grid',
    'tpq-structure-grid',
  ].forEach(id => {
    const element = document.getElementById(id);
    if (element) {
      element.textContent = siteContent?.site?.contentLoadError || 'Konten belum dapat dimuat. Pastikan server Node.js berjalan.';
    }
  });
}

    // 4. NAVIGASI HALAMAN UTAMA
    function navigateTo(pageId) {
      const pages = ['beranda', 'profil', 'lembaga', 'virtual', 'berita', 'ppdb', 'kontak', 'admin'];
      if (!pages.includes(pageId)) pageId = 'beranda';
      activePage = pageId;

      document.querySelectorAll('.page-view').forEach(el => el.classList.add('hidden'));
      const activePageElement = document.getElementById('page-' + pageId);
      if (activePageElement) {
        activePageElement.classList.remove('hidden');
        activePageElement.classList.remove('page-animate');
        void activePageElement.offsetWidth;
        activePageElement.classList.add('page-animate');
      }

      if (pageId === 'virtual') {
        setTimeout(() => resizeVtourCanvas(), 50);
      }

      document.querySelectorAll('.nav-btn').forEach(btn => {
        const isMatch = btn.getAttribute('data-nav') === pageId;
        btn.className = isMatch
          ? 'nav-btn px-2.5 py-2 rounded-xl text-xs font-bold bg-emerald-50 text-emeraldDeep transition inline-flex items-center gap-1.5'
          : 'nav-btn px-2.5 py-2 rounded-xl text-xs font-semibold text-slate-700 hover:bg-emerald-50 hover:text-emeraldDeep transition inline-flex items-center gap-1.5';
        if (isMatch) {
          btn.setAttribute('aria-current', 'page');
        } else {
          btn.removeAttribute('aria-current');
        }
      });

      document.querySelectorAll('.mobile-nav-btn').forEach(btn => {
        const isMatch = btn.getAttribute('data-nav-mobile') === pageId;
        btn.className = isMatch
          ? 'mobile-nav-btn w-full text-left px-4 py-3 rounded-xl text-sm font-bold bg-emeraldDeep text-white flex items-center gap-3'
          : 'mobile-nav-btn w-full text-left px-4 py-3 rounded-xl text-sm font-semibold text-slate-700 hover:bg-slate-100 flex items-center gap-3';
      });

      const mobileMenu = document.getElementById('mobile-menu');
      if (mobileMenu && !mobileMenu.classList.contains('hidden')) {
        mobileMenu.classList.add('hidden');
        document.getElementById('mobile-menu-icon').className = 'fa-solid fa-bars text-xl';
        document.querySelector('[aria-controls="mobile-menu"]').setAttribute('aria-expanded', 'false');
      }

      try { history.replaceState(null, '', '#' + pageId); } catch (e) {}
      window.scrollTo({ top: 0, behavior: 'smooth' });
    }

    function toggleMobileMenu() {
      const menu = document.getElementById('mobile-menu');
      const icon = document.getElementById('mobile-menu-icon');
      const isHidden = menu.classList.contains('hidden');
      menu.classList.toggle('hidden', !isHidden);
      icon.className = isHidden ? 'fa-solid fa-xmark text-xl' : 'fa-solid fa-bars text-xl';
      document.querySelector('[aria-controls="mobile-menu"]').setAttribute('aria-expanded', String(isHidden));
    }

    // 5. LOGIKA LEMBAGA BESERTA SUB-TABNYA
    function openLembaga(inst, subTab) {
      navigateTo('lembaga');
      selectInstitution(inst);
      if (inst === 'ra') {
        switchRaSubTab(subTab || 'profil');
      } else if (inst === 'mts') {
        switchMtsSubTab(subTab || 'profil');
      } else if (inst === 'paud') {
        switchPaudSubTab(subTab || 'profil');
      } else {
        switchTpqSubTab(subTab || 'profil');
      }
    }

    function selectInstitution(inst) {
      const themes = {
        ra: 'border-purple-400 bg-purple-700',
        mts: 'border-emerald-400 bg-emeraldPrimary',
        paud: 'border-sky-400 bg-sky-700',
        tpq: 'border-lime-400 bg-lime-700',
      };
      const institutions = ['ra', 'mts', 'paud', 'tpq'];
      const selected = institutions.includes(inst) ? inst : 'ra';
      institutions.forEach(key => {
        const container = document.getElementById(`inst-container-${key}`);
        const button = document.getElementById(`btn-select-${key}`);
        if (container) container.classList.toggle('hidden', key !== selected);
        if (button) {
          button.className = key === selected
            ? `flex items-center gap-3.5 p-4 rounded-2xl border-2 ${themes[key]} text-white text-left shadow-lg transition`
            : 'flex items-center gap-3.5 p-4 rounded-2xl border-2 border-slate-700 bg-slate-800/80 text-slate-300 hover:bg-slate-800 text-left transition';
        }
      });
    }

    function switchRaSubTab(tabName) {
      document.querySelectorAll('.ra-panel').forEach(p => p.classList.add('hidden'));
      const target = document.getElementById('ra-panel-' + tabName);
      if (target) target.classList.remove('hidden');

      document.querySelectorAll('.ra-sub-btn').forEach(btn => {
        const active = btn.getAttribute('data-ra-tab') === tabName;
        btn.className = active
          ? 'ra-sub-btn px-4 py-2.5 rounded-xl text-xs sm:text-sm font-bold bg-purple-700 text-white shadow transition'
          : 'ra-sub-btn px-4 py-2.5 rounded-xl text-xs sm:text-sm font-semibold bg-white border border-purple-200 text-purple-900 hover:bg-purple-50 transition';
      });
    }

    function switchMtsSubTab(tabName) {
      document.querySelectorAll('.mts-panel').forEach(p => p.classList.add('hidden'));
      const target = document.getElementById('mts-panel-' + tabName);
      if (target) target.classList.remove('hidden');

      document.querySelectorAll('.mts-sub-btn').forEach(btn => {
        const active = btn.getAttribute('data-mts-tab') === tabName;
        btn.className = active
          ? 'mts-sub-btn px-4 py-2.5 rounded-xl text-xs sm:text-sm font-bold bg-emeraldDeep text-white shadow transition'
          : 'mts-sub-btn px-4 py-2.5 rounded-xl text-xs sm:text-sm font-semibold bg-white border border-emerald-200 text-emeraldDeep hover:bg-emerald-50 transition';
      });
    }

    function switchPaudSubTab(tabName) {
      document.querySelectorAll('.paud-panel').forEach(panel => panel.classList.add('hidden'));
      const target = document.getElementById('paud-panel-' + tabName);
      if (target) target.classList.remove('hidden');
      document.querySelectorAll('.paud-sub-btn').forEach(button => {
        const active = button.getAttribute('data-paud-tab') === tabName;
        button.className = active
          ? 'paud-sub-btn px-4 py-2.5 rounded-xl text-xs sm:text-sm font-bold bg-sky-700 text-white shadow transition'
          : 'paud-sub-btn px-4 py-2.5 rounded-xl text-xs sm:text-sm font-semibold bg-white border border-sky-200 text-sky-900 hover:bg-sky-50 transition';
      });
    }

    function switchTpqSubTab(tabName) {
      document.querySelectorAll('.tpq-panel').forEach(panel => panel.classList.add('hidden'));
      const target = document.getElementById('tpq-panel-' + tabName);
      if (target) target.classList.remove('hidden');
      document.querySelectorAll('.tpq-sub-btn').forEach(button => {
        const active = button.getAttribute('data-tpq-tab') === tabName;
        button.className = active
          ? 'tpq-sub-btn px-4 py-2.5 rounded-xl text-xs sm:text-sm font-bold bg-lime-700 text-white shadow transition'
          : 'tpq-sub-btn px-4 py-2.5 rounded-xl text-xs sm:text-sm font-semibold bg-white border border-lime-200 text-lime-900 hover:bg-lime-50 transition';
      });
    }

    // Render Kartu Guru (Foto Guru & Nama Guru)
    function renderTeachers() {
      const renderGrid = (containerId, teachers, accent) => {
        const grid = document.getElementById(containerId);
        if (!grid) return;
        const styles = {
          purple: ['border-purple-200', 'text-purple-700', '7e22ce'],
          emerald: ['border-emerald-200', 'text-emeraldPrimary', '064e3b'],
          sky: ['border-sky-200', 'text-sky-700', '0369a1'],
          lime: ['border-lime-200', 'text-lime-700', '4d7c0f'],
        }[accent];
        grid.innerHTML = teachers.map(teacher => `
          <div class="bg-cream rounded-2xl overflow-hidden border ${styles[0]} shadow-sm text-center">
            <img src="${escapeHtml(safeImageUrl(teacher.photo))}" loading="lazy" decoding="async" onerror="this.onerror=null;this.src='https://placehold.co/400x420/${styles[2]}/ffffff?text=Foto+Guru'" alt="${escapeHtml(teacher.name)}" class="w-full aspect-square object-cover">
            <div class="p-4">
              <h4 class="font-extrabold text-slate-900 text-sm sm:text-base">${escapeHtml(teacher.name)}</h4>
              <p class="text-xs font-semibold ${styles[1]} mt-1">${escapeHtml(teacher.role)}</p>
            </div>
          </div>
        `).join('');
      };

      renderGrid('ra-teachers-grid', RA_TEACHERS, 'purple');
      renderGrid('mts-teachers-grid', MTs_TEACHERS, 'emerald');
      renderGrid('paud-teachers-grid', PAUD_TEACHERS, 'sky');
      renderGrid('tpq-teachers-grid', TPQ_TEACHERS, 'lime');
    }

    function renderEditableSections(content) {
      const renderCards = (containerId, items, accentClass) => {
        const container = document.getElementById(containerId);
        if (!container) return;
        const cardClass = accentClass === 'purple'
          ? 'border-purple-200 bg-purple-50/60'
          : accentClass === 'sky'
            ? 'border-sky-200 bg-sky-50/60'
            : accentClass === 'lime'
              ? 'border-lime-200 bg-lime-50/60'
          : accentClass === 'amber'
            ? 'border-amber-200 bg-amber-50/60'
            : 'border-emerald-200 bg-emerald-50/60';
        container.innerHTML = items.map(item => {
          const image = safeImageUrl(item.image);
          return `
            <article class="rounded-2xl border ${cardClass} p-5 shadow-sm">
              ${image ? `<img src="${escapeHtml(image)}" loading="lazy" decoding="async" alt="Foto ${escapeHtml(item.title || 'prestasi')}" class="mb-4 aspect-video w-full rounded-xl object-cover">` : ''}
              ${item.level ? `<span class="text-xs font-bold text-emeraldDeep">${escapeHtml(item.level)}</span>` : ''}
              ${item.role ? `<span class="text-xs font-bold text-emeraldDeep">${escapeHtml(item.role)}</span>` : ''}
              <h3 class="mt-1 font-extrabold text-slate-900">${escapeHtml(item.title || item.name)}</h3>
              ${item.description ? `<p class="mt-2 text-sm text-slate-600">${escapeHtml(item.description)}</p>` : ''}
            </article>
          `;
        }).join('');
      };

      const renderOrganizationChart = (containerId, items, accent, learnerTitle, learnerName) => {
        const container = document.getElementById(containerId);
        if (!container) return;

        const primary = items.filter(item => /pembina|kepala/i.test(item.role));
        const chairpersons = items.filter(item =>
          /ketua/i.test(item.role) && !primary.includes(item)
        );
        const educators = items.filter(item => /wali|guru/i.test(item.role));
        const staff = items.filter(item =>
          !primary.includes(item) &&
          !chairpersons.includes(item) &&
          !educators.includes(item)
        ).sort((first, second) => {
          const rank = item => /sekretaris/i.test(item.role) ? 0 : /bendahara/i.test(item.role) ? 1 : 2;
          return rank(first) - rank(second);
        });
        const card = item => {
          const avatarColors = {
            purple: 'bg-purple-100 text-purple-800',
            sky: 'bg-sky-100 text-sky-800',
            lime: 'bg-lime-100 text-lime-800',
          }[accent] || 'bg-emerald-100 text-emerald-800';
          const photo = safeImageUrl(item.photo);
          const initials = String(item.name || '')
            .trim()
            .split(/\s+/)
            .slice(0, 2)
            .map(part => part.charAt(0))
            .join('')
            .toUpperCase();
          return `
            <article class="flex w-full items-stretch text-left">
              <div class="aspect-square h-16 w-16 flex-shrink-0 overflow-hidden border border-slate-900 bg-white">
                ${photo
                  ? `<img src="${escapeHtml(photo)}" alt="Foto ${escapeHtml(item.name)}" class="h-full w-full object-cover">`
                  : `<span aria-hidden="true" class="flex h-full w-full items-center justify-center ${avatarColors} text-sm font-extrabold">${escapeHtml(initials || '?')}</span>`
                }
              </div>
              <div class="flex min-w-0 flex-1 flex-col">
                <div class="flex min-h-8 flex-1 items-center justify-center border border-l-0 border-slate-900 bg-white px-2 py-1 text-center">
                  <span class="text-[10px] font-bold uppercase text-slate-800">${escapeHtml(item.role)}</span>
                </div>
                <div class="flex min-h-8 flex-1 flex-col items-center justify-center border border-l-0 border-t-0 border-slate-900 bg-white px-2 py-1 text-center">
                  <h3 class="break-words text-sm font-semibold leading-snug text-slate-900">${escapeHtml(item.name)}</h3>
                  ${item.description ? `<p class="mt-0.5 text-[10px] leading-tight text-slate-500">${escapeHtml(item.description)}</p>` : ''}
                </div>
              </div>
            </article>
          `;
        };
        const branch = (group, layout) => {
          if (!group.length) return '';
          const columns = layout === 'three'
            ? 'sm:grid-cols-2 lg:grid-cols-3'
            : layout === 'single'
              ? 'sm:grid-cols-1'
              : 'sm:grid-cols-2';
          const itemWidth = layout === 'single' ? 'mx-auto w-full max-w-sm' : '';
          const branchLine = group.length > 1
            ? 'sm:before:absolute sm:before:left-1/4 sm:before:right-1/4 sm:before:top-0 sm:before:block sm:before:h-px sm:before:bg-slate-300'
            : '';
          return `
          <div class="relative grid grid-cols-1 gap-3 before:hidden ${columns} sm:gap-5 ${branchLine}">
            ${group.map(item => `
              <div class="relative ${itemWidth} sm:pt-5 sm:before:absolute sm:before:left-1/2 sm:before:top-0 sm:before:h-5 sm:before:w-px sm:before:bg-slate-300">
                ${card(item)}
              </div>
            `).join('')}
          </div>
        `;
        };
        const connector = '<div class="mx-auto h-7 w-px bg-slate-300"></div>';
        const top = primary.length ? `
          <div class="mx-auto flex max-w-sm justify-center">${primary.map(card).join('')}</div>
        ` : '';

        container.innerHTML = `
          <div class="mx-auto max-w-5xl">
            ${top}
            ${chairpersons.length ? `${connector}${branch(chairpersons, 'single')}` : ''}
            ${staff.length ? `${connector}${branch(staff, 'two')}` : ''}
            ${educators.length ? `${connector}${branch(educators, educators.length > 2 ? 'three' : 'two')}` : ''}
            ${learnerTitle ? `
              ${connector}
              <article class="mx-auto max-w-xs rounded-2xl border-2 border-slate-300 bg-slate-50 px-5 py-4 text-center">
                <span class="text-xs font-bold text-slate-500">${escapeHtml(learnerTitle)}</span>
                <h3 class="mt-1 font-extrabold text-slate-900">${escapeHtml(learnerName)}</h3>
              </article>
            ` : ''}
          </div>
        `;
      };

      const renderMtsPengurus = (items) => {
        const container = document.getElementById('mts-structure-grid');
        if (!container) return;
        const chairman = items.filter(item => /ketua yayasan/i.test(item.role));
        const headmaster = items.filter(item => /kepala madrasah/i.test(item.role));
        const vicePrincipals = items.filter(item => /waka|wakil kepala/i.test(item.role));
        const homeroomTeachers = items.filter(item => /wali kelas/i.test(item.role));
        const assigned = [...chairman, ...headmaster, ...vicePrincipals, ...homeroomTeachers];
        const supportStaff = items.filter(item => !assigned.includes(item));
        const card = (item, tone = 'emerald') => {
          const photo = safeImageUrl(item.photo);
          const initials = String(item.name || '')
            .trim()
            .split(/\s+/)
            .slice(0, 2)
            .map(part => part.charAt(0))
            .join('')
            .toUpperCase();
          return `
            <article class="flex w-full items-stretch text-left">
              <div class="aspect-square h-20 w-20 flex-shrink-0 overflow-hidden border border-slate-900 bg-white">
                ${photo
                  ? `<img src="${escapeHtml(photo)}" alt="Foto ${escapeHtml(item.name)}" class="h-full w-full object-cover">`
                  : `<span aria-hidden="true" class="flex h-full w-full items-center justify-center bg-emerald-50 text-lg font-extrabold text-emerald-800">${escapeHtml(initials || '?')}</span>`
                }
              </div>
              <div class="flex min-w-0 flex-1 flex-col">
                <div class="flex min-h-10 flex-1 items-center justify-center border border-l-0 border-slate-900 bg-white px-2 py-2 text-center">
                  <span class="text-xs font-bold uppercase text-slate-800">${escapeHtml(item.role)}</span>
                </div>
                <div class="flex min-h-10 flex-1 items-center justify-center border border-l-0 border-t-0 border-slate-900 bg-white px-2 py-2 text-center">
                  <h3 class="break-words text-sm font-semibold leading-snug text-slate-900">${escapeHtml(item.name)}</h3>
                </div>
              </div>
            </article>
          `;
        };
        const branch = (group, columns, tone = 'emerald') => group.length ? `
          <div class="relative grid grid-cols-1 gap-3 ${columns} sm:gap-5">
            ${group.map(item => `
              <div class="relative sm:pt-5 sm:before:absolute sm:before:left-1/2 sm:before:top-0 sm:before:h-5 sm:before:w-px sm:before:bg-slate-300">
                ${card(item, tone)}
              </div>
            `).join('')}
          </div>
        ` : '';
        const connector = '<div class="mx-auto h-7 w-px bg-slate-300"></div>';
        const leadCards = group => group.length
          ? `<div class="mx-auto grid max-w-sm grid-cols-1 gap-3">${group.map(item => card(item)).join('')}</div>`
          : '';
        const wakas = vicePrincipals.length ? `
          ${connector}
          <div class="mx-auto mb-2 max-w-sm rounded-xl border border-amber-200 bg-amber-50 px-5 py-2.5 text-center text-sm font-extrabold text-amber-900">
            ${escapeHtml(content?.site?.wakaTitle || 'Wakil Kepala Urusan')}
          </div>
          ${branch(vicePrincipals, 'sm:grid-cols-2 lg:grid-cols-4')}
        ` : '';

        container.innerHTML = `
          <div class="mx-auto max-w-5xl">
            ${leadCards(chairman)}
            ${chairman.length && headmaster.length ? connector : ''}
            ${leadCards(headmaster)}
            ${supportStaff.length ? `${connector}${branch(supportStaff, 'sm:grid-cols-2')}` : ''}
            ${wakas}
            ${homeroomTeachers.length ? `${connector}${branch(homeroomTeachers, 'sm:grid-cols-2 lg:grid-cols-3', 'amber')}` : ''}
            ${connector}
            <article class="mx-auto max-w-xs rounded-2xl border-2 border-rose-200 bg-rose-50 px-5 py-4 text-center">
              <span class="text-xs font-bold text-rose-700">${escapeHtml(content?.site?.studentMtsLabel || 'Peserta Didik')}</span>
              <h3 class="mt-1 font-extrabold text-slate-900">${escapeHtml(content?.site?.studentMtsName || 'SISWA - SISWI')}</h3>
            </article>
          </div>
        `;
      };

      renderCards('ra-programs-grid', content.programs.ra, 'purple');
      renderCards('mts-curriculum-grid', content.programs.mts, 'emerald');
      renderCards('paud-programs-grid', content.programs.paud, 'sky');
      renderCards('tpq-programs-grid', content.programs.tpq, 'lime');
      renderCards('ra-activities-grid', content.activities.ra, 'purple');
      renderCards('mts-extracurricular-grid', content.activities.mts, 'emerald');
      renderCards('paud-activities-grid', content.activities.paud, 'sky');
      renderCards('tpq-activities-grid', content.activities.tpq, 'lime');
      renderCards('ra-achievements-list', content.achievements.filter(item => item.institution === 'ra'), 'purple');
      renderCards('mts-achievements-list', content.achievements.filter(item => item.institution === 'mts'), 'amber');
      renderCards('paud-achievements-list', content.achievements.filter(item => item.institution === 'paud'), 'sky');
      renderCards('tpq-achievements-list', content.achievements.filter(item => item.institution === 'tpq'), 'lime');
      renderOrganizationChart('foundation-structure-grid', content.organization.yayasan, 'emerald', content.site.studentFoundationLabel, content.site.studentFoundationName);
      renderOrganizationChart('ra-structure-grid', content.organization.ra, 'purple', content.site.studentRaLabel, content.site.studentRaName);
      renderOrganizationChart('paud-structure-grid', content.organization.paud, 'sky', content.site.studentPaudLabel, content.site.studentPaudName);
      renderOrganizationChart('tpq-structure-grid', content.organization.tpq, 'lime', content.site.studentTpqLabel, content.site.studentTpqName);
      renderMtsPengurus(content.organization.mts);

      const subjectsList = document.getElementById('mts-subjects-list');
      if (subjectsList) {
        subjectsList.innerHTML = content.subjects.map(subject => `
          <span class="rounded-full bg-emerald-100 px-3 py-1.5 text-xs font-bold text-emeraldDeep">${escapeHtml(subject.name)}</span>
        `).join('');
      }

      const renderObjectives = (containerId, items) => {
        const container = document.getElementById(containerId);
        if (!container) return;
        container.innerHTML = items.filter(item => item.type === 'Tujuan').map(item => `
          <article class="rounded-xl border border-slate-200 bg-white p-3">
            <span class="text-xs font-extrabold uppercase tracking-wide text-emerald-700">${escapeHtml(item.type)}</span>
            <p class="mt-1 text-sm leading-relaxed text-slate-700">${escapeHtml(item.text)}</p>
          </article>
        `).join('');
      };

      const renderObjectivePoints = (containerId, items, type, isMission, startIndex = 1) => {
        const container = document.getElementById(containerId);
        if (!container) return;
        container.innerHTML = items.filter(item => item.type === type).map((item, index) => {
          if (isMission) {
            return `
              <div class="flex items-start gap-3 rounded-xl bg-white p-3">
                <span class="flex h-7 w-7 flex-shrink-0 items-center justify-center rounded-full bg-emerald-100 text-xs font-extrabold text-emerald-700">${String(index + startIndex).padStart(2, '0')}</span>
                <p class="text-sm leading-relaxed text-slate-700">${escapeHtml(item.text)}</p>
              </div>
            `;
          }
          return `<p class="text-sm leading-relaxed text-slate-700">${escapeHtml(item.text)}</p>`;
        }).join('');
      };

      renderObjectives('yayasan-objectives-list', content.objectives.yayasan);
      renderObjectives('ra-objectives-list', content.objectives.ra);
      renderObjectives('mts-objectives-list', content.objectives.mts);
      renderObjectives('paud-objectives-list', content.objectives.paud);
      renderObjectives('tpq-objectives-list', content.objectives.tpq);

      [
        ['yayasan', 'yayasan-vision-objectives-list', 'yayasan-mission-objectives-list', 2],
        ['ra', 'ra-vision-objectives-list', 'ra-mission-objectives-list', 4],
        ['mts', 'mts-vision-objectives-list', 'mts-mission-objectives-list', 4],
        ['paud', 'paud-vision-objectives-list', 'paud-mission-objectives-list', 4],
        ['tpq', 'tpq-vision-objectives-list', 'tpq-mission-objectives-list', 4],
      ].forEach(([unit, visionContainerId, missionContainerId, startIndex]) => {
        renderObjectivePoints(visionContainerId, content.objectives[unit], 'Visi', false);
        renderObjectivePoints(missionContainerId, content.objectives[unit], 'Misi', true, startIndex);
      });

      [
        ['ra-vision', content.site.raVision],
        ['ra-mission-1', content.site.raMission1],
        ['ra-mission-2', content.site.raMission2],
        ['ra-mission-3', content.site.raMission3],
        ['mts-vision', content.site.mtsVision],
        ['mts-mission-1', content.site.mtsMission1],
        ['mts-mission-2', content.site.mtsMission2],
        ['mts-mission-3', content.site.mtsMission3],
        ['paud-vision', content.site.paudVision],
        ['paud-mission-1', content.site.paudMission1],
        ['paud-mission-2', content.site.paudMission2],
        ['paud-mission-3', content.site.paudMission3],
        ['tpq-vision', content.site.tpqVision],
        ['tpq-mission-1', content.site.tpqMission1],
        ['tpq-mission-2', content.site.tpqMission2],
        ['tpq-mission-3', content.site.tpqMission3],
      ].forEach(([id, value]) => {
        const element = document.getElementById(id);
        if (element) element.textContent = value;
      });
    }

    // 6. BERITA & GALERI DENGAN FILTER PER LEMBAGA
    function filterNewsGallery(category) {
      document.querySelectorAll('.filter-btn').forEach(btn => {
        const active = btn.getAttribute('data-filter') === category;
        btn.className = active
          ? 'filter-btn px-4 py-2.5 rounded-xl text-xs sm:text-sm font-bold bg-emeraldDeep text-white shadow transition'
          : 'filter-btn px-4 py-2.5 rounded-xl text-xs sm:text-sm font-semibold bg-white border border-slate-200 text-slate-700 hover:bg-slate-50 transition';
      });

      const filtered = category === 'semua'
        ? NEWS_GALLERY_ITEMS
        : NEWS_GALLERY_ITEMS.filter(item => item.category === category);

      const label = document.getElementById('filter-count-label');
      if (label) {
        label.textContent = category === 'semua'
          ? `${siteContent?.site?.newsFilterAll || 'Menampilkan semua'} (${filtered.length} item)`
          : `${siteContent?.site?.newsFilterCategory || 'Filter'}: ${category} (${filtered.length} item)`;
      }

      const grid = document.getElementById('news-gallery-grid');
      if (grid) {
        if (!grid.dataset.detailListenerAdded) {
          grid.addEventListener('click', event => {
            const target = event.target instanceof Element ? event.target : null;
            const button = target?.closest('[data-gallery-id]');
            if (button && grid.contains(button)) {
              openGalleryDetail(button.getAttribute('data-gallery-id'));
            }
          });
          grid.dataset.detailListenerAdded = 'true';
        }

        grid.innerHTML = filtered.length === 0
          ? `<p class="md:col-span-2 lg:col-span-3 rounded-2xl border border-slate-200 bg-white p-8 text-center text-sm text-slate-500">${escapeHtml(siteContent?.site?.newsEmptyPrefix || 'Belum ada berita atau galeri untuk kategori')} ${escapeHtml(category)}.</p>`
          : filtered.map(item => `
          <article class="bg-white rounded-3xl overflow-hidden border border-slate-200 shadow-sm hover:shadow-lg transition flex flex-col justify-between">
            <div>
              <img src="${escapeHtml(safeImageUrl(item.image))}" loading="lazy" decoding="async" onerror="this.onerror=null;this.src='https://placehold.co/600x360/064e3b/ffffff?text=Galeri+Sekolah'" alt="${escapeHtml(item.title)}" class="w-full aspect-video object-cover">
              <div class="p-5">
                <div class="flex items-center justify-between text-xs mb-2">
                  <span class="${item.category === 'RA' ? 'bg-purple-100 text-purple-800' : item.category === 'MTs' ? 'bg-emerald-100 text-emeraldDeep' : item.category === 'PAUD' ? 'bg-sky-100 text-sky-800' : item.category === 'TPQ' ? 'bg-lime-100 text-lime-800' : 'bg-amber-100 text-amber-800'} font-bold px-2.5 py-1 rounded-lg">${escapeHtml(item.category)} • ${escapeHtml(item.type)}</span>
                  <span class="text-slate-400">${escapeHtml(item.date)}</span>
                </div>
                <h3 class="font-extrabold text-slate-900 text-base leading-snug mb-2">${escapeHtml(item.title)}</h3>
                <p class="text-xs sm:text-sm text-slate-600 leading-relaxed">${escapeHtml(item.desc)}</p>
              </div>
            </div>
            <div class="px-5 pb-5">
              <button data-gallery-id="${escapeHtml(item.id)}" class="text-xs font-bold text-emeraldPrimary hover:text-emeraldDeep">
                ${escapeHtml(siteContent?.site?.newsDetailButton || 'Lihat Detail')} →
              </button>
            </div>
          </article>
        `).join('');
      }
    }

    function openGalleryDetail(id) {
      const item = NEWS_GALLERY_ITEMS.find(i => i.id === id);
      if (!item) return;
      document.getElementById('modal-body').innerHTML = `
        <span class="text-xs font-bold px-3 py-1 rounded-full">${escapeHtml(item.category)} • ${escapeHtml(item.date)}</span>
        <h3 class="text-xl font-extrabold text-slate-900 mt-3 mb-3">${escapeHtml(item.title)}</h3>
        <img src="${escapeHtml(safeImageUrl(item.image))}" loading="lazy" decoding="async" onerror="this.onerror=null;this.src='https://placehold.co/600x360/064e3b/ffffff?text=Galeri+Sekolah'" alt="${escapeHtml(item.title)}" class="w-full h-56 object-cover rounded-2xl mb-4">
        <p class="text-sm text-slate-700 leading-relaxed mb-5">${escapeHtml(item.desc)}</p>
        <button onclick="closeModal()" class="w-full bg-emeraldDeep text-white font-bold py-3 rounded-xl text-sm">${escapeHtml(siteContent?.site?.modalCloseButton || 'Tutup')}</button>
      `;
      openModal();
    }

    // 7. PPDB ONLINE -> LANGSUNG DIARAHKAN KE WHATSAPP 083112282090
    function openPpdb(unitName) {
      navigateTo('ppdb');
      const select = document.getElementById('ppdb-unit');
      if (select) {
        select.value = unitName;
        onPpdbUnitChange();
      }
    }

    function onPpdbUnitChange() {
      const unit = document.getElementById('ppdb-unit').value;
      const logoBox = document.getElementById('ppdb-logo-box');
      const heading = document.getElementById('ppdb-heading-unit');
      const institution = {
        'RA Al-Husainy Maryam': { name: 'RA Al-Husainy Maryam', logo: './images/logo-ra.png' },
        'MTs Al-Husainy Maryam': { name: 'MTs Al-Husainy Maryam', logo: './images/logo-mts.jpg' },
        'PAUD Ar-Rahman Melase': { name: 'PAUD Ar-Rahman Melase', logo: './images/logo-paud-ar-rahman.jpeg' },
        'TPQ Ar-Rahman Melase': { name: 'TPQ Ar-Rahman Melase', logo: './images/logo-tpq-ar-rahman.jpeg' },
      }[unit];
      if (!institution || !logoBox || !heading) return;
      const logo = document.createElement('img');
      logo.src = institution.logo;
      logo.alt = `Logo ${institution.name}`;
      logo.className = 'logo-mark w-full h-full object-contain';
      logoBox.replaceChildren(logo);
      heading.textContent = institution.name;
    }

    function submitPpdbToWhatsApp(event) {
      event.preventDefault();
      if (!siteContent) {
        console.error('Formulir PPDB tidak dapat dikirim karena konten situs belum dimuat.');
        return;
      }

      const unit = document.getElementById('ppdb-unit').value;
      const nama = document.getElementById('ppdb-nama').value.trim();
      const jk = document.getElementById('ppdb-jk').value;
      const ttl = document.getElementById('ppdb-ttl').value.trim();
      const asal = document.getElementById('ppdb-asal').value.trim() || '-';
      const ortu = document.getElementById('ppdb-ortu').value.trim();
      const hp = document.getElementById('ppdb-hp').value.trim();
      const alamat = document.getElementById('ppdb-alamat').value.trim();

      const waMessage = [
        siteContent.site.ppdbWhatsappGreeting,
        "",
        siteContent.site.ppdbWhatsappIntro,
        `• *Pilihan Lembaga:* ${unit}`,
        `• *Nama Calon Siswa:* ${nama}`,
        `• *Jenis Kelamin:* ${jk}`,
        `• *Tempat, Tgl Lahir:* ${ttl}`,
        `• *Asal Sekolah:* ${asal}`,
        `• *Nama Orang Tua/Wali:* ${ortu}`,
        `• *No. HP/WA Wali:* ${hp}`,
        `• *Alamat:* ${alamat}`,
        "",
        siteContent.site.ppdbWhatsappClosing,
      ].join("\n");
      const phone = String(siteContent.site.contactWhatsapp).replace(/\D/g, '');
      const internationalPhone = phone.startsWith('0') ? `62${phone.slice(1)}` : phone;
      const waUrl = new URL(`https://wa.me/${internationalPhone}`);
      waUrl.searchParams.set("text", waMessage);

      // Tampilkan modal konfirmasi sekaligus arahkan langsung ke WhatsApp
      const modalBody = document.getElementById('modal-body');
      modalBody.innerHTML = `
        <div class="text-center space-y-3">
          <div class="w-14 h-14 rounded-2xl bg-green-100 text-green-600 flex items-center justify-center mx-auto text-2xl">
            <i class="fa-brands fa-whatsapp"></i>
          </div>
          <h3 class="text-xl font-extrabold text-slate-900">${escapeHtml(siteContent.site.ppdbRedirectTitle)}</h3>
          <p class="text-xs sm:text-sm text-slate-600">
            ${escapeHtml(siteContent.site.ppdbRedirectDescription)} <strong id="ppdb-confirmation-name"></strong> untuk <strong id="ppdb-confirmation-unit"></strong> — WhatsApp <strong>${escapeHtml(siteContent.site.contactWhatsapp)}</strong>.
          </p>
          <a id="ppdb-whatsapp-link" href="#" target="_blank" rel="noopener"
             class="block w-full bg-green-600 hover:bg-green-700 text-white font-bold py-3.5 rounded-2xl text-sm shadow transition">
            <i class="fa-brands fa-whatsapp mr-1.5"></i> ${escapeHtml(siteContent.site.ppdbOpenWhatsapp)}
          </a>
          <button onclick="closeModal()" class="w-full bg-slate-100 hover:bg-slate-200 text-slate-700 font-semibold py-2.5 rounded-xl text-xs">
            ${escapeHtml(siteContent.site.ppdbClose)}
          </button>
        </div>
      `;
      document.getElementById('ppdb-confirmation-name').textContent = nama;
      document.getElementById('ppdb-confirmation-unit').textContent = unit;
      document.getElementById('ppdb-whatsapp-link').href = waUrl.toString();
      openModal();

      // Buka tab WhatsApp secara langsung
      window.open(waUrl.toString(), '_blank', 'noopener');
      event.target.reset();
      onPpdbUnitChange();
    }

    // 8. MODAL HELPER & INISIALISASI
    function openModal() {
      const m = document.getElementById('custom-modal');
      m.classList.remove('hidden');
      m.classList.add('flex');
    }

    function closeModal() {
      const m = document.getElementById('custom-modal');
      m.classList.add('hidden');
      m.classList.remove('flex');
    }

    // =========================================================================
    // 9. ENGINE HERO SLIDER OTOMATIS & MANUAL
    // =========================================================================
    let currentHeroSlide = 0;

    function showHeroSlide(index) {
      const totalHeroSlides = document.querySelectorAll('.hero-slide').length;
      if (!totalHeroSlides) return;
      currentHeroSlide = (index + totalHeroSlides) % totalHeroSlides;
      for (let i = 0; i < totalHeroSlides; i++) {
        const slide = document.getElementById('hero-slide-' + i);
        if (!slide) continue;
        if (i === currentHeroSlide) {
          slide.classList.remove('opacity-0', 'pointer-events-none');
          slide.classList.add('opacity-100');
        } else {
          slide.classList.add('opacity-0', 'pointer-events-none');
          slide.classList.remove('opacity-100');
        }
      }
    }

    function nextHeroSlide() { showHeroSlide(currentHeroSlide + 1); }
    function prevHeroSlide() { showHeroSlide(currentHeroSlide - 1); }

    if (!window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
      setInterval(() => {
        const beranda = document.getElementById('page-beranda');
        if (beranda && !beranda.classList.contains('hidden')) {
          nextHeroSlide();
        }
      }, 8000);
    }

    // =========================================================================
    // 10. ENGINE VIRTUAL TOUR YAYASAN HUSAINI MARYAM INTERAKTIF (6 SCENES + HOTSPOTS + COMPASS)
    // =========================================================================
    let VTOUR_SCENES = [
      {
        id: 0,
        name: '1. Gerbang Utama & Halaman Yayasan',
        category: 'Yayasan',
        skyTop: '#0284c7',
        skyBottom: '#bae6fd',
        groundColor: '#334155',
        accentColor: '#065f46',
        wallColor: '#f8fafc',
        bannerText: 'GERBANG UTAMA YAYASAN HUSAINY MARYAM',
        hotspots: [
          { yaw: 0, pitch: 4, type: 'info', title: 'Gerbang Utama Yayasan', desc: 'Akses menuju lingkungan pendidikan RA dan MTs Al-Husainy Maryam serta PAUD dan TPQ Ar-Rahman Melase di Batulayar, Lombok Barat.' },
          { yaw: 75, pitch: -2, type: 'nav', targetScene: 1, label: 'Menuju Masjid & Pusat Tahfidz →' },
          { yaw: -85, pitch: -2, type: 'nav', targetScene: 2, label: '← Menuju Gedung Kelas MTs' },
          { yaw: 165, pitch: 2, type: 'info', title: 'Pos Keamanan & Layanan Tamu', desc: 'Area penerimaan wali murid, tamu madrasah, dan sekretariat informasi PPDB.' }
        ]
      },
      {
        id: 1,
        name: '2. Masjid Jami\' & Pusat Tahfidz',
        category: 'Yayasan',
        skyTop: '#0369a1',
        skyBottom: '#e0f2fe',
        groundColor: '#064e3b',
        accentColor: '#047857',
        wallColor: '#fefce8',
        bannerText: 'MASJID & PUSAT TAHFIDZUL QUR\'AN',
        hotspots: [
          { yaw: 10, pitch: 6, type: 'info', title: 'Masjid Madrasah Al-Husainy Maryam', desc: 'Pusat pelaksanaan shalat dhuha dan dzuhur berjamaah, setoran tahfidz harian, serta kajian kitab kuning.' },
          { yaw: -75, pitch: -2, type: 'nav', targetScene: 0, label: '← Kembali ke Gerbang Utama' },
          { yaw: 95, pitch: -2, type: 'nav', targetScene: 4, label: 'Menuju Area RA Al-Husainy Maryam →' }
        ]
      },
      {
        id: 2,
        name: '3. Gedung & Ruang Kelas MTs',
        category: 'MTs',
        skyTop: '#0284c7',
        skyBottom: '#dbeafe',
        groundColor: '#1e293b',
        accentColor: '#15803d',
        wallColor: '#f0fdf4',
        bannerText: 'GEDUNG PEMBELAJARAN MTs AL-HUSAINY MARYAM',
        hotspots: [
          { yaw: -10, pitch: 5, type: 'info', title: 'Ruang Kelas MTs (Kelas VII - IX)', desc: 'Ruang belajar nyaman dengan sirkulasi udara sejuk, papan tulis interaktif, dan pojok literasi kelas.' },
          { yaw: 80, pitch: -2, type: 'nav', targetScene: 3, label: 'Masuk ke Lab Komputer & Perpustakaan →' },
          { yaw: -110, pitch: -2, type: 'nav', targetScene: 0, label: '← Ke Gerbang Utama' }
        ]
      },
      {
        id: 3,
        name: '4. Lab Komputer & Perpustakaan MTs',
        category: 'MTs',
        skyTop: '#1e293b',
        skyBottom: '#334155',
        groundColor: '#0f172a',
        accentColor: '#047857',
        wallColor: '#e2e8f0',
        bannerText: 'LABORATORIUM KOMPUTER & PERPUSTAKAAN',
        hotspots: [
          { yaw: 5, pitch: 4, type: 'info', title: 'Laboratorium TIK & ANBK', desc: 'Dilengkapi perangkat komputer terkoneksi internet untuk pembelajaran Informatika dan pelaksanaan Asesmen Madrasah.' },
          { yaw: 120, pitch: 3, type: 'info', title: 'Perpustakaan Digital & Kitab', desc: 'Koleksi buku pelajaran Kemenag, mushaf Al-Qur\'an, ensiklopedia Islam, dan buku bacaan siswa.' },
          { yaw: -85, pitch: -2, type: 'nav', targetScene: 2, label: '← Kembali ke Gedung Kelas MTs' }
        ]
      },
      {
        id: 4,
        name: '5. Area Bermain & Kelas RA',
        category: 'RA',
        skyTop: '#38bdf8',
        skyBottom: '#fef9c3',
        groundColor: '#166534',
        accentColor: '#7e22ce',
        wallColor: '#faf5ff',
        bannerText: 'RAUDHATUL ATHFAL (RA) AL-HUSAINY MARYAM',
        hotspots: [
          { yaw: 0, pitch: 3, type: 'info', title: 'Taman Bermain Edukatif & Ruang RA', desc: 'Area belajar ramah anak dengan permainan edukatif luar ruang, ruang kelas penuh warna, dan alat peraga Islami.' },
          { yaw: 85, pitch: -2, type: 'nav', targetScene: 5, label: 'Menuju Lapangan Olahraga →' },
          { yaw: -90, pitch: -2, type: 'nav', targetScene: 1, label: '← Ke Masjid & Pusat Tahfidz' }
        ]
      },
      {
        id: 5,
        name: '6. Lapangan Olahraga & Ekskul',
        category: 'Yayasan',
        skyTop: '#0ea5e9',
        skyBottom: '#bae6fd',
        groundColor: '#15803d',
        accentColor: '#065f46',
        wallColor: '#f8fafc',
        bannerText: 'LAPANGAN UPACARA, PRAMUKA & OLAHRAGA',
        hotspots: [
          { yaw: 15, pitch: 2, type: 'info', title: 'Lapangan Serbaguna Madrasah', desc: 'Digunakan untuk upacara bendera, latihan Pramuka, olahraga futsal, bola voli, serta kegiatan pentas seni santri.' },
          { yaw: -95, pitch: -2, type: 'nav', targetScene: 4, label: '← Kembali ke Area RA' },
          { yaw: 110, pitch: -2, type: 'nav', targetScene: 0, label: 'Ke Gerbang Utama →' }
        ]
      }
    ];

    let vtourSceneIdx = 0;
    let vtourYaw = 0;      // -180 to 180 degrees
    let vtourPitch = 0;    // -35 to 35 degrees
    let vtourZoom = 1.0;
    let vtourAutoRotate = true;
    let isDraggingVtour = false;
    let dragStartX = 0;
    let dragStartY = 0;

    function initVirtualTour() {
      const listEl = document.getElementById('vtour-scene-list');
      if (listEl) {
        listEl.replaceChildren();
        VTOUR_SCENES.forEach((scene, idx) => {
          const button = document.createElement('button');
          button.id = `vtour-thumb-${idx}`;
          button.className = 'flex items-center justify-between p-3.5 rounded-2xl border text-left transition';
          button.addEventListener('click', () => loadVtourScene(idx));

          const copy = document.createElement('div');
          const category = document.createElement('span');
          category.className = 'block text-[10px] font-extrabold uppercase tracking-wider opacity-75';
          category.textContent = scene.category;
          const name = document.createElement('span');
          name.className = 'block text-xs sm:text-sm font-extrabold mt-0.5';
          name.textContent = scene.name;
          copy.append(category, name);

          const icon = document.createElement('i');
          icon.className = 'fa-solid fa-vr-cardboard text-base opacity-80';
          button.append(copy, icon);
          listEl.append(button);
        });
      }

      const canvas = document.getElementById('vtour-canvas');
      if (!canvas) return;

      canvas.addEventListener('mousedown', (e) => {
        isDraggingVtour = true;
        dragStartX = e.clientX;
        dragStartY = e.clientY;
        pauseVtourForInteraction();
      });
      window.addEventListener('mousemove', (e) => {
        if (!isDraggingVtour) return;
        const dx = e.clientX - dragStartX;
        const dy = e.clientY - dragStartY;
        dragStartX = e.clientX;
        dragStartY = e.clientY;
        vtourYaw = normalizeAngle(vtourYaw - dx * 0.28);
        vtourPitch = Math.max(-35, Math.min(35, vtourPitch + dy * 0.2));
      });
      window.addEventListener('mouseup', () => { isDraggingVtour = false; });

      canvas.addEventListener('touchstart', (e) => {
        if (e.touches.length === 1) {
          isDraggingVtour = true;
          dragStartX = e.touches[0].clientX;
          dragStartY = e.touches[0].clientY;
          pauseVtourForInteraction();
        }
      }, { passive: true });
      canvas.addEventListener('touchmove', (e) => {
        if (!isDraggingVtour || e.touches.length !== 1) return;
        const dx = e.touches[0].clientX - dragStartX;
        const dy = e.touches[0].clientY - dragStartY;
        dragStartX = e.touches[0].clientX;
        dragStartY = e.touches[0].clientY;
        vtourYaw = normalizeAngle(vtourYaw - dx * 0.35);
        vtourPitch = Math.max(-35, Math.min(35, vtourPitch + dy * 0.25));
      }, { passive: false });
      canvas.addEventListener('touchend', () => { isDraggingVtour = false; });

      loadVtourScene(0);
      resizeVtourCanvas();
      window.addEventListener('resize', resizeVtourCanvas);
      requestAnimationFrame(renderVtourLoop);
    }

    function normalizeAngle(deg) {
      let a = ((deg + 180) % 360 + 360) % 360 - 180;
      return a;
    }

    function resizeVtourCanvas() {
      const canvas = document.getElementById('vtour-canvas');
      if (!canvas) return;
      const rect = canvas.getBoundingClientRect();
      if (rect.width > 0 && rect.height > 0) {
        canvas.width = rect.width;
        canvas.height = rect.height;
      }
    }

    function loadVtourScene(idx) {
      vtourSceneIdx = idx;
      const scene = VTOUR_SCENES[idx];
      vtourYaw = 0;
      vtourPitch = 0;
      closeVtourInfo();

      const badge = document.getElementById('vtour-scene-badge');
      const title = document.getElementById('vtour-scene-title');
      const prefix = siteContent?.site?.virtualLocationPrefix || 'Lokasi';
      const separator = siteContent?.site?.virtualLocationSeparator || '•';
      if (badge) badge.textContent = `${prefix} ${idx + 1} dari ${VTOUR_SCENES.length} ${separator} ${scene.category}`;
      if (title) title.textContent = scene.name;
      const subtitle = document.getElementById('vtour-scene-subtitle');
      if (subtitle) subtitle.textContent = scene.subtitle || siteContent?.site?.virtualDefaultSubtitle || 'Geser layar untuk melihat sekeliling • Klik titik hotspot untuk informasi';
      const image = document.getElementById('vtour-image');
      const video = document.getElementById('vtour-video');
      if (image) {
        if (scene.image) {
          image.src = scene.image;
          image.classList.remove('hidden');
        } else {
          image.removeAttribute('src');
          image.classList.add('hidden');
        }
      }
      if (video) {
        video.pause();
        if (scene.video) {
          video.src = scene.video;
          video.classList.remove('hidden');
        } else {
          video.removeAttribute('src');
          video.classList.add('hidden');
        }
      }
      syncVtourPlayback();

      VTOUR_SCENES.forEach((_, i) => {
        const btn = document.getElementById('vtour-thumb-' + i);
        if (!btn) return;
        btn.className = i === idx
          ? 'flex items-center justify-between p-3.5 rounded-2xl border-2 border-emeraldPrimary bg-emeraldDeep text-white text-left shadow-md transition'
          : 'flex items-center justify-between p-3.5 rounded-2xl border border-slate-200 bg-white text-slate-800 hover:bg-emerald-50 text-left transition';
      });

      renderVtourHotspotElements();
    }

    function renderVtourHotspotElements() {
      const layer = document.getElementById('vtour-hotspots-layer');
      if (!layer) return;
      const scene = VTOUR_SCENES[vtourSceneIdx];
      layer.replaceChildren();
      scene.hotspots.forEach((hs, idx) => {
        if (hs.type === 'nav') {
          const button = document.createElement('button');
          button.id = `vt-hs-${idx}`;
          button.className = 'pointer-events-auto absolute -translate-x-1/2 -translate-y-1/2 bg-amber-500 hover:bg-amber-400 text-slate-950 font-extrabold text-xs px-3.5 py-2 rounded-full shadow-xl border-2 border-white flex items-center gap-1.5 transition-transform hover:scale-105';
          button.addEventListener('click', () => {
            if (Number.isInteger(hs.targetScene) && hs.targetScene >= 0 && hs.targetScene < VTOUR_SCENES.length) {
              loadVtourScene(hs.targetScene);
            }
          });
          const icon = document.createElement('i');
          icon.className = 'fa-solid fa-circle-arrow-up';
          const label = document.createElement('span');
          label.textContent = hs.label;
          button.append(icon, label);
          layer.append(button);
          return;
        }
        const button = document.createElement('button');
        button.id = `vt-hs-${idx}`;
        button.className = 'pointer-events-auto absolute -translate-x-1/2 -translate-y-1/2 group flex items-center gap-2';
        button.addEventListener('click', () => openVtourInfo(idx));
        const marker = document.createElement('span');
        marker.className = 'w-9 h-9 rounded-full bg-emeraldPrimary group-hover:bg-amber-500 text-white group-hover:text-slate-950 border-2 border-white shadow-xl flex items-center justify-center animate-pulse';
        const icon = document.createElement('i');
        icon.className = 'fa-solid fa-info text-xs';
        marker.append(icon);
        const title = document.createElement('span');
        title.className = 'bg-slate-950/85 text-white text-[11px] font-bold px-2.5 py-1 rounded-lg border border-white/15 whitespace-nowrap';
        title.textContent = hs.title;
        button.append(marker, title);
        layer.append(button);
      });
    }

    function openVtourInfo(hsIdx) {
      const hs = VTOUR_SCENES[vtourSceneIdx].hotspots[hsIdx];
      if (!hs) return;
      document.getElementById('vtour-info-title').textContent = hs.title;
      document.getElementById('vtour-info-desc').textContent = hs.desc;
      document.getElementById('vtour-info-card').classList.remove('hidden');
    }

    function closeVtourInfo() {
      document.getElementById('vtour-info-card').classList.add('hidden');
    }

    function toggleAutoRotate() {
      vtourAutoRotate = !vtourAutoRotate;
      syncVtourPlayback();
    }

    function syncVtourPlayback() {
      const viewerBtn = document.getElementById('btn-autorotate-viewer');
      if (viewerBtn) {
        viewerBtn.innerHTML = vtourAutoRotate
          ? `<i class="fa-solid fa-pause text-xs"></i><span class="text-xs font-bold">${escapeHtml(siteContent?.site?.virtualPause || 'Jeda')}</span>`
          : `<i class="fa-solid fa-play text-xs"></i><span class="text-xs font-bold">${escapeHtml(siteContent?.site?.virtualPlay || 'Putar')}</span>`;
      }

      const video = document.getElementById('vtour-video');
      if (!video) return;
      if (vtourAutoRotate && video.getAttribute('src') && !video.classList.contains('hidden')) {
        video.play().catch(() => {});
      } else {
        video.pause();
      }
    }

    function pauseVtourForInteraction() {
      if (!vtourAutoRotate) return;
      vtourAutoRotate = false;
      syncVtourPlayback();
    }

    function toggleVirtualFullscreen() {
      const wrapper = document.getElementById('vtour-wrapper');
      if (!wrapper) return;
      if (!document.fullscreenElement) {
        if (wrapper.requestFullscreen) wrapper.requestFullscreen();
      } else {
        if (document.exitFullscreen) document.exitFullscreen();
      }
      setTimeout(resizeVtourCanvas, 150);
    }

    function renderVtourLoop() {
      const pageVirtual = document.getElementById('page-virtual');
      if (pageVirtual && !pageVirtual.classList.contains('hidden')) {
        if (vtourAutoRotate && !isDraggingVtour) {
          vtourYaw = normalizeAngle(vtourYaw + 0.12);
        }
        drawPanorama360();
        updateHotspotPositions();
      }
      requestAnimationFrame(renderVtourLoop);
    }

    function drawPanorama360() {
      const canvas = document.getElementById('vtour-canvas');
      if (!canvas) return;
      const ctx = canvas.getContext('2d');
      const w = canvas.width;
      const h = canvas.height;
      const scene = VTOUR_SCENES[vtourSceneIdx];
      if (scene.image || scene.video) {
        ctx.clearRect(0, 0, w, h);
        return;
      }

      const horizonY = h * 0.54 + (vtourPitch * 5);

      // 1. Langit / Plafon Panorama 360
      const skyGrad = ctx.createLinearGradient(0, 0, 0, Math.max(10, horizonY));
      skyGrad.addColorStop(0, scene.skyTop);
      skyGrad.addColorStop(1, scene.skyBottom);
      ctx.fillStyle = skyGrad;
      ctx.fillRect(0, 0, w, h);

      // 2. Lantai / Lapangan Panorama 360
      ctx.fillStyle = scene.groundColor;
      ctx.fillRect(0, horizonY, w, h - horizonY);

      // Garis perspektif lantai 360 derajat
      ctx.strokeStyle = 'rgba(255,255,255,0.12)';
      ctx.lineWidth = 1;
      for (let r = 1; r <= 5; r++) {
        const yLine = horizonY + Math.pow(r / 5, 1.5) * (h - horizonY);
        ctx.beginPath();
        ctx.moveTo(0, yLine);
        ctx.lineTo(w, yLine);
        ctx.stroke();
      }

      // 3. Proyeksi Panorama Melingkar 360° (Bangunan, Gerbang, Kubah, Pepohonan)
      const fov = 95 / vtourZoom;
      const panoWidth = (360 / fov) * w;
      const offsetX = ((-vtourYaw) / 360) * panoWidth + w * 0.5;

      // Render 2 siklus agar sambungan 360 derajat mulus tanpa putus
      for (let cycle = -1; cycle <= 1; cycle++) {
        const baseX = offsetX + cycle * panoWidth;

        // Bangunan Utama Tengah (Sudut 0°)
        const bWidth = panoWidth * 0.34;
        const bHeight = h * 0.34 * vtourZoom;
        const bX = baseX - bWidth * 0.5;
        const bY = horizonY - bHeight;

        ctx.fillStyle = scene.wallColor;
        ctx.fillRect(bX, bY, bWidth, bHeight);
        ctx.strokeStyle = scene.accentColor;
        ctx.lineWidth = 4;
        ctx.strokeRect(bX, bY, bWidth, bHeight);

        // Atap / Kubah Hijau Emas
        ctx.fillStyle = scene.accentColor;
        ctx.beginPath();
        ctx.moveTo(bX - 18, bY);
        ctx.lineTo(bX + bWidth * 0.5, bY - bHeight * 0.32);
        ctx.lineTo(bX + bWidth + 18, bY);
        ctx.closePath();
        ctx.fill();

        // Papan Nama Spanduk Gedung
        ctx.fillStyle = '#064e3b';
        ctx.fillRect(bX + bWidth * 0.12, bY + bHeight * 0.12, bWidth * 0.76, bHeight * 0.18);
        ctx.fillStyle = '#facc15';
        ctx.font = `bold ${Math.max(10, Math.round(13 * vtourZoom))}px "Plus Jakarta Sans", sans-serif`;
        ctx.textAlign = 'center';
        ctx.fillText(scene.bannerText, bX + bWidth * 0.5, bY + bHeight * 0.24);

        // Jendela & Pintu Lengkung Islami
        const cols = 4;
        for (let c = 0; c < cols; c++) {
          const winW = bWidth * 0.13;
          const winH = bHeight * 0.38;
          const winX = bX + bWidth * (0.14 + c * 0.195);
          const winY = bY + bHeight * 0.44;
          ctx.fillStyle = '#1e293b';
          ctx.fillRect(winX, winY, winW, winH);
          ctx.strokeStyle = '#eab308';
          ctx.lineWidth = 2;
          ctx.strokeRect(winX, winY, winW, winH);
        }

        // Sayap Kiri & Kanan Madrasah (Sudut -90° dan +90°)
        [-0.28, 0.28].forEach((sideOffset) => {
          const sW = panoWidth * 0.18;
          const sH = h * 0.24 * vtourZoom;
          const sX = baseX + panoWidth * sideOffset - sW * 0.5;
          const sY = horizonY - sH;
          ctx.fillStyle = scene.wallColor;
          ctx.fillRect(sX, sY, sW, sH);
          ctx.fillStyle = scene.accentColor;
          ctx.fillRect(sX - 6, sY - 12, sW + 12, 14);
        });

        // Pepohonan Hijau di Sekitar Madrasah
        [-0.42, -0.19, 0.19, 0.42].forEach((treeOffset) => {
          const tX = baseX + panoWidth * treeOffset;
          const tR = 26 * vtourZoom;
          ctx.fillStyle = '#78350f';
          ctx.fillRect(tX - 4, horizonY - tR * 1.4, 8, tR * 1.4);
          ctx.fillStyle = '#15803d';
          ctx.beginPath();
          ctx.arc(tX, horizonY - tR * 1.6, tR, 0, Math.PI * 2);
          ctx.fill();
        });
      }
    }

    function updateHotspotPositions() {
      const canvas = document.getElementById('vtour-canvas');
      if (!canvas) return;
      const w = canvas.width;
      const h = canvas.height;
      const fov = 95 / vtourZoom;
      const scene = VTOUR_SCENES[vtourSceneIdx];

      scene.hotspots.forEach((hs, idx) => {
        const el = document.getElementById('vt-hs-' + idx);
        if (!el) return;
        const diffYaw = normalizeAngle(hs.yaw - vtourYaw);
        if (Math.abs(diffYaw) > fov * 0.65) {
          el.style.display = 'none';
        } else {
          el.style.display = 'flex';
          const screenX = w * 0.5 + (diffYaw / fov) * w;
          const screenY = h * 0.5 + ((vtourPitch - hs.pitch) / 60) * h;
          el.style.left = `${screenX}px`;
          el.style.top = `${screenY}px`;
        }
      });
    }

    window.addEventListener('DOMContentLoaded', () => {
      wireInlineHandlers(document);
      const handlerObserver = new MutationObserver(mutations => {
        mutations.forEach(mutation => {
          mutation.addedNodes.forEach(node => {
            if (node.nodeType !== Node.ELEMENT_NODE) return;
            if (typeof node.matches === 'function' && node.matches('[onclick],[onchange],[onsubmit]')) {
              wireInlineHandlers(node);
            }
            if (typeof node.querySelectorAll === 'function') wireInlineHandlers(node);
          });
        });
      });
      handlerObserver.observe(document.documentElement, { childList: true, subtree: true });
      selectInstitution('ra');
      switchRaSubTab('profil');
      switchMtsSubTab('profil');
      switchPaudSubTab('profil');
      switchTpqSubTab('profil');

      const hash = (window.location.hash || '').replace('#', '');
      navigateTo(hash || 'beranda');
      loadSiteContent().catch(showContentLoadError);
      window.addEventListener('yhm:content-updated', () => {
        loadSiteContent().catch(showContentLoadError);
      });
    });
