(function () {
  const DATA = window.CONTRAST_DATA;

  const modalRoot = document.getElementById('modal-root');
  const mobileDrawer = document.getElementById('mobile-nav-drawer');
  const mobileToggleBtn = document.querySelector('.mobile-menu-toggle');
  const logoBtn = document.querySelector('.brand-lockup-btn');
  const scrollDownBtn = document.querySelector('.scroll-down-btn');
  const siteHeader = document.querySelector('.site-header');
  const editorialCopy = document.querySelector('.editorial-copy');
  const navButtons = Array.from(document.querySelectorAll('[data-desk]'));
  const chapterTriggers = Array.from(document.querySelectorAll('[data-chapter]'));
  const signInBtns = Array.from(document.querySelectorAll('[data-modal-trigger="signin"]'));
  const subscribeBtns = Array.from(document.querySelectorAll('[data-modal-trigger="subscribe"]'));
  const reportCtaBtns = Array.from(document.querySelectorAll('[data-modal-trigger="report"]'));

  let activeModalState = null;
  let lastFocusedElement = null;

  /**
   * Create a DOM element with attributes, event listeners, and children safely (no innerHTML).
   */
  function createEl(tag, options, children) {
    const node = document.createElement(tag);
    if (options) {
      Object.keys(options).forEach(function (key) {
        const value = options[key];
        if (key === 'className') {
          node.className = value;
        } else if (key === 'textContent') {
          node.textContent = value;
        } else if (key.startsWith('on') && typeof value === 'function') {
          node.addEventListener(key.slice(2).toLowerCase(), value);
        } else if (value !== null && value !== undefined) {
          node.setAttribute(key, String(value));
        }
      });
    }
    if (Array.isArray(children)) {
      children.forEach(function (child) {
        if (child !== null && child !== undefined) {
          node.appendChild(
            typeof child === 'string' ? document.createTextNode(child) : child
          );
        }
      });
    }
    return node;
  }

  function setMobileMenuOpen(open) {
    if (!mobileDrawer || !mobileToggleBtn) return;
    mobileDrawer.hidden = !open;
    mobileToggleBtn.setAttribute('aria-expanded', String(open));
    mobileToggleBtn.setAttribute(
      'aria-label',
      open ? 'Close navigation menu' : 'Open navigation menu'
    );
    document.body.classList.toggle('mobile-menu-open', open);
  }

  function updateNavExpandedState(activeDesk) {
    navButtons.forEach(function (btn) {
      const desk = btn.getAttribute('data-desk');
      btn.setAttribute('aria-expanded', String(desk === activeDesk));
    });
  }

  function closeModal() {
    activeModalState = null;
    modalRoot.replaceChildren();
    document.body.classList.remove('modal-open');
    updateNavExpandedState(null);
    if (lastFocusedElement && typeof lastFocusedElement.focus === 'function') {
      lastFocusedElement.focus();
      lastFocusedElement = null;
    }
  }

  function buildModalHeader(eyebrowText, titleText, titleId) {
    return createEl('div', { className: 'modal-header' }, [
      createEl('div', null, [
        createEl('p', { className: 'modal-eyebrow', textContent: eyebrowText }),
        createEl('h2', { id: titleId, className: 'modal-title', textContent: titleText }),
      ]),
      createEl('button', {
        type: 'button',
        className: 'modal-close-btn',
        textContent: 'Close [ESC]',
        onClick: closeModal,
      }),
    ]);
  }

  function renderReportModal(chapterId) {
    const chapters = DATA.chapters;
    const activeChapter =
      chapters.find(function (c) {
        return c.id === chapterId;
      }) || chapters[0];

    const tabs = createEl(
      'div',
      { className: 'chapter-tabs', role: 'tablist', 'aria-label': 'Report chapters' },
      chapters.map(function (chapter) {
        const isSelected = chapter.id === activeChapter.id;
        return createEl('button', {
          type: 'button',
          role: 'tab',
          'aria-selected': String(isSelected),
          className: 'chapter-tab-btn' + (isSelected ? ' is-active' : ''),
          textContent: chapter.tabLabel,
          onClick: function () {
            openModal({ type: 'report', chapterId: chapter.id }, false);
          },
        });
      })
    );

    const metricBox = createEl('div', { className: 'chapter-hero-metric' }, [
      createEl('p', {
        className:
          'chapter-metric-value' +
          (activeChapter.metricVariant === 'secondary' ? ' is-secondary' : ''),
        textContent: activeChapter.metric,
      }),
      createEl('p', {
        className: 'chapter-metric-headline',
        textContent: activeChapter.headline,
      }),
    ]);

    const findingsList = createEl(
      'ul',
      { className: 'modal-body-copy' },
      activeChapter.keyFindings.map(function (finding) {
        return createEl('li', { textContent: finding });
      })
    );

    const sourceBar = createEl('div', { className: 'chapter-source-bar' }, [
      createEl('span', { textContent: 'SOURCE: ' + activeChapter.sourceLabel }),
      createEl('span', { textContent: 'CONTRAST DATA DESK' }),
    ]);

    return createEl(
      'div',
      {
        className: 'modal-panel',
        role: 'dialog',
        'aria-modal': 'true',
        'aria-labelledby': 'report-modal-title',
        onClick: function (e) {
          e.stopPropagation();
        },
      },
      [
        buildModalHeader(
          'CONTRAST MEDIA // SPECIAL ISSUE: CLIMATE WEEK',
          '2026 Climate Report',
          'report-modal-title'
        ),
        tabs,
        metricBox,
        createEl('p', { className: 'modal-body-copy', textContent: activeChapter.summary }),
        findingsList,
        sourceBar,
      ]
    );
  }

  function renderDeskModal(deskName) {
    const desk = DATA.desks[deskName];
    const articleNodes = desk.items.map(function (article) {
      return createEl('article', { className: 'desk-item' }, [
        createEl('p', {
          className: 'desk-item-meta',
          textContent: article.tag + ' · ' + article.readTime,
        }),
        createEl('h3', { className: 'desk-item-title', textContent: article.title }),
        createEl('p', { className: 'desk-item-summary', textContent: article.summary }),
      ]);
    });

    return createEl(
      'div',
      {
        className: 'modal-panel',
        role: 'dialog',
        'aria-modal': 'true',
        'aria-labelledby': 'desk-modal-title',
        onClick: function (e) {
          e.stopPropagation();
        },
      },
      [
        buildModalHeader('CONTRAST MEDIA // DESK', deskName, 'desk-modal-title'),
        createEl('p', { className: 'modal-body-copy', textContent: desk.subtitle }),
        createEl('div', { className: 'desk-list' }, articleNodes),
      ]
    );
  }

  function renderAuthModal(kind) {
    const isSignIn = kind === 'signin';
    const emailInput = createEl('input', {
      type: 'email',
      required: 'required',
      className: 'form-input',
      placeholder: 'reader@contrastmedia.org',
    });

    const fields = [
      createEl('label', { className: 'form-field' }, [
        createEl('span', { className: 'form-label', textContent: 'Email Address' }),
        emailInput,
      ]),
    ];

    if (isSignIn) {
      fields.push(
        createEl('label', { className: 'form-field' }, [
          createEl('span', { className: 'form-label', textContent: 'Password' }),
          createEl('input', {
            type: 'password',
            required: 'required',
            className: 'form-input',
            placeholder: '••••••••',
          }),
        ])
      );
    }

    fields.push(
      createEl('button', {
        type: 'submit',
        className: 'form-submit-btn',
        textContent: isSignIn ? 'Sign In →' : 'Subscribe to Climate Week →',
      })
    );

    const formContainer = createEl('div');
    const form = createEl(
      'form',
      {
        className: 'modal-form',
        onSubmit: function (event) {
          event.preventDefault();
          const trimmed = emailInput.value.trim();
          if (!trimmed) return;
          const message = isSignIn
            ? 'Signed in as ' + trimmed + '. Full 2026 archive access unlocked.'
            : 'Subscribed ' + trimmed + ' to CONTRAST Media // Climate Week & Special Issues.';
          formContainer.replaceChildren(
            createEl('div', { className: 'form-feedback', textContent: message })
          );
        },
      },
      fields
    );
    formContainer.appendChild(form);

    return createEl(
      'div',
      {
        className: 'modal-panel modal-panel-narrow',
        role: 'dialog',
        'aria-modal': 'true',
        'aria-labelledby': 'auth-modal-title',
        onClick: function (e) {
          e.stopPropagation();
        },
      },
      [
        buildModalHeader(
          'CONTRAST MEDIA',
          isSignIn ? 'Sign In' : 'Subscribe',
          'auth-modal-title'
        ),
        createEl('p', {
          className: 'modal-body-copy',
          textContent: isSignIn
            ? 'Access your CONTRAST Media account, saved dispatches, and full special-issue dossiers.'
            : 'Get CONTRAST Special Issues including the 2026 Climate Week series delivered to your inbox.',
        }),
        formContainer,
      ]
    );
  }

  function openModal(state, captureFocus) {
    if (captureFocus !== false) {
      lastFocusedElement = document.activeElement;
    }
    activeModalState = state;
    setMobileMenuOpen(false);
    updateNavExpandedState(state.type === 'desk' ? state.desk : null);
    document.body.classList.add('modal-open');

    let panel;
    if (state.type === 'report') {
      panel = renderReportModal(state.chapterId);
    } else if (state.type === 'desk') {
      panel = renderDeskModal(state.desk);
    } else {
      panel = renderAuthModal(state.type);
    }

    const existingBackdrop =
      captureFocus === false ? modalRoot.querySelector('.modal-backdrop') : null;

    if (existingBackdrop) {
      panel.classList.add('is-static');
      existingBackdrop.replaceChildren(panel);
      const activeTab = panel.querySelector('.chapter-tab-btn.is-active');
      if (activeTab) {
        activeTab.focus();
      }
      return;
    }

    const backdrop = createEl(
      'div',
      { className: 'modal-backdrop', onClick: closeModal },
      [panel]
    );

    modalRoot.replaceChildren(backdrop);

    const closeBtn = panel.querySelector('.modal-close-btn');
    if (closeBtn) {
      closeBtn.focus();
    }
  }

  // Event bindings
  if (logoBtn) {
    logoBtn.addEventListener('click', function () {
      setMobileMenuOpen(false);
      window.scrollTo({ top: 0, behavior: 'smooth' });
    });
  }

  function scrollManifestoIntoFrame() {
    if (!editorialCopy) return;
    setMobileMenuOpen(false);
    const rect = editorialCopy.getBoundingClientRect();
    const headerHeight = siteHeader ? siteHeader.getBoundingClientRect().height : 0;
    const copyTopDoc = window.scrollY + rect.top;
    const copyCenterY = copyTopDoc + rect.height / 2;
    const usableCenterY = headerHeight + (window.innerHeight - headerHeight) / 2;
    let targetTop = copyCenterY - usableCenterY;

    // On compact/short viewports where copy is taller than the unobstructed area, keep its top cleanly below the header.
    if (copyTopDoc - targetTop < headerHeight) {
      targetTop = copyTopDoc - headerHeight;
    }

    const maxScroll = Math.max(0, document.documentElement.scrollHeight - window.innerHeight);
    targetTop = Math.max(0, Math.min(targetTop, maxScroll));

    const prefersReducedMotion =
      window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    window.scrollTo({
      top: targetTop,
      behavior: prefersReducedMotion ? 'auto' : 'smooth',
    });
  }

  if (scrollDownBtn && editorialCopy) {
    scrollDownBtn.addEventListener('click', scrollManifestoIntoFrame);
  }

  if (mobileToggleBtn && mobileDrawer) {
    mobileToggleBtn.addEventListener('click', function () {
      setMobileMenuOpen(mobileDrawer.hidden);
    });
  }

  navButtons.forEach(function (btn) {
    btn.addEventListener('click', function () {
      const desk = btn.getAttribute('data-desk');
      if (desk && DATA.desks[desk]) {
        openModal({ type: 'desk', desk: desk });
      }
    });
  });

  chapterTriggers.forEach(function (trigger) {
    trigger.addEventListener('click', function () {
      const chapterId = trigger.getAttribute('data-chapter');
      openModal({ type: 'report', chapterId: chapterId || 'solar' });
    });
  });

  signInBtns.forEach(function (btn) {
    btn.addEventListener('click', function () {
      openModal({ type: 'signin' });
    });
  });

  subscribeBtns.forEach(function (btn) {
    btn.addEventListener('click', function () {
      openModal({ type: 'subscribe' });
    });
  });

  reportCtaBtns.forEach(function (btn) {
    btn.addEventListener('click', function () {
      openModal({ type: 'report', chapterId: 'solar' });
    });
  });

  function trapModalFocus(event) {
    const panel = modalRoot.querySelector('.modal-panel');
    if (!panel) return;
    const focusable = Array.from(
      panel.querySelectorAll(
        'button:not([disabled]), [href], input:not([disabled]), select:not([disabled]), textarea:not([disabled]), [tabindex]:not([tabindex="-1"])'
      )
    ).filter(function (el) {
      return !el.hidden && el.getClientRects().length > 0;
    });

    if (!focusable.length) {
      event.preventDefault();
      return;
    }

    const first = focusable[0];
    const last = focusable[focusable.length - 1];
    if (event.shiftKey) {
      if (document.activeElement === first || !panel.contains(document.activeElement)) {
        event.preventDefault();
        last.focus();
      }
    } else if (document.activeElement === last || !panel.contains(document.activeElement)) {
      event.preventDefault();
      first.focus();
    }
  }

  window.addEventListener('keydown', function (event) {
    if (event.key === 'Tab' && activeModalState) {
      trapModalFocus(event);
      return;
    }
    if (event.key !== 'Escape') return;
    if (activeModalState) {
      closeModal();
    } else if (mobileDrawer && !mobileDrawer.hidden) {
      setMobileMenuOpen(false);
      if (mobileToggleBtn) {
        mobileToggleBtn.focus();
      }
    }
  });

  const desktopMediaQuery = window.matchMedia && window.matchMedia('(min-width: 768px)');
  if (desktopMediaQuery) {
    desktopMediaQuery.addEventListener('change', function (event) {
      if (event.matches && mobileDrawer && !mobileDrawer.hidden) {
        setMobileMenuOpen(false);
      }
    });
  }

  function initScrollCrunch() {
    const prefersReducedMotion =
      window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (prefersReducedMotion || !('IntersectionObserver' in window) || !editorialCopy) return;

    editorialCopy.classList.add('is-crunch-ready');

    const observer = new IntersectionObserver(
      function (entries) {
        entries.forEach(function (entry) {
          if (!entry.isIntersecting) return;
          entry.target.classList.add('is-crunch-visible');
          observer.unobserve(entry.target);
        });
      },
      { threshold: 0.05 }
    );

    observer.observe(editorialCopy);
  }

  function predecodePhotos() {
    const photos = document.querySelectorAll(
      '.mountain-banner-img, .story-photo-img, .story-photo-img-ev'
    );
    photos.forEach(function (img) {
      if (typeof img.decode !== 'function') return;
      const runDecode = function () {
        img.decode().catch(function () {});
      };
      if (img.complete) {
        runDecode();
      } else {
        img.addEventListener('load', runDecode, { once: true });
        runDecode();
      }
    });
  }

  initScrollCrunch();
  predecodePhotos();
})();
