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
  const modalTriggers = Array.from(document.querySelectorAll('[data-modal-trigger]'));

  let activeModalState = null;
  let lastFocusedElement = null;

  function prefersReducedMotion() {
    return Boolean(
      window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches
    );
  }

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

  function updateNavActiveState(activeDesk) {
    navButtons.forEach(function (btn) {
      const desk = btn.getAttribute('data-desk');
      btn.classList.toggle('is-active', Boolean(activeDesk && desk === activeDesk));
    });
  }

  function closeModal() {
    if (!modalRoot) return;
    activeModalState = null;
    modalRoot.replaceChildren();
    document.body.classList.remove('modal-open');
    updateNavActiveState(null);
    if (
      lastFocusedElement &&
      lastFocusedElement.isConnected &&
      lastFocusedElement.getClientRects().length > 0 &&
      typeof lastFocusedElement.focus === 'function'
    ) {
      lastFocusedElement.focus();
    }
    lastFocusedElement = null;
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

  function buildModalPanel(options) {
    return createEl(
      'div',
      {
        className: 'modal-panel' + (options.narrow ? ' modal-panel-narrow' : ''),
        role: 'dialog',
        'aria-modal': 'true',
        'aria-labelledby': options.titleId,
        onClick: function (e) {
          e.stopPropagation();
        },
      },
      [buildModalHeader(options.eyebrow, options.title, options.titleId)].concat(options.children)
    );
  }

  function buildChapterContent(chapter) {
    const metricBox = createEl('div', { className: 'chapter-hero-metric' }, [
      createEl('p', {
        className:
          'chapter-metric-value' +
          (chapter.metricVariant === 'secondary' ? ' is-secondary' : ''),
        textContent: chapter.metric,
      }),
      createEl('p', {
        className: 'chapter-metric-headline',
        textContent: chapter.headline,
      }),
    ]);

    const findingsList = createEl(
      'ul',
      { className: 'modal-body-copy' },
      chapter.keyFindings.map(function (finding) {
        return createEl('li', { textContent: finding });
      })
    );

    const sourceBar = createEl('div', { className: 'chapter-source-bar' }, [
      createEl('span', { textContent: 'SOURCE: ' + chapter.sourceLabel }),
      createEl('span', { textContent: 'CONTRAST DATA DESK' }),
    ]);

    return createEl(
      'div',
      {
        id: 'chapter-tabpanel',
        role: 'tabpanel',
        'aria-labelledby': 'chapter-tab-' + chapter.id,
        tabindex: '0',
      },
      [
        metricBox,
        createEl('p', { className: 'modal-body-copy', textContent: chapter.summary }),
        findingsList,
        sourceBar,
      ]
    );
  }

  function renderReportModal(chapterId) {
    if (!DATA || !Array.isArray(DATA.chapters) || !DATA.chapters.length) return null;
    const chapters = DATA.chapters;
    const activeChapter =
      chapters.find(function (c) {
        return c.id === chapterId;
      }) || chapters[0];

    const tabPanelHost = createEl('div', null, [buildChapterContent(activeChapter)]);
    let tabButtons = [];

    function selectChapter(nextId, focusTab) {
      const nextChapter = chapters.find(function (c) {
        return c.id === nextId;
      });
      if (!nextChapter) return;
      activeModalState = { type: 'report', chapterId: nextChapter.id };

      tabButtons.forEach(function (tabBtn, index) {
        const isSelected = chapters[index].id === nextChapter.id;
        tabBtn.setAttribute('aria-selected', String(isSelected));
        tabBtn.setAttribute('tabindex', isSelected ? '0' : '-1');
        tabBtn.classList.toggle('is-active', isSelected);
        if (isSelected && focusTab) {
          tabBtn.focus();
        }
      });

      tabPanelHost.replaceChildren(buildChapterContent(nextChapter));
    }

    tabButtons = chapters.map(function (chapter, index) {
      const isSelected = chapter.id === activeChapter.id;
      return createEl('button', {
        type: 'button',
        id: 'chapter-tab-' + chapter.id,
        role: 'tab',
        'aria-controls': 'chapter-tabpanel',
        'aria-selected': String(isSelected),
        tabindex: isSelected ? '0' : '-1',
        className: 'chapter-tab-btn' + (isSelected ? ' is-active' : ''),
        textContent: chapter.tabLabel,
        onClick: function () {
          selectChapter(chapter.id, false);
        },
        onKeydown: function (event) {
          let nextIndex = -1;
          if (event.key === 'ArrowRight') {
            nextIndex = (index + 1) % chapters.length;
          } else if (event.key === 'ArrowLeft') {
            nextIndex = (index - 1 + chapters.length) % chapters.length;
          } else if (event.key === 'Home') {
            nextIndex = 0;
          } else if (event.key === 'End') {
            nextIndex = chapters.length - 1;
          }
          if (nextIndex !== -1) {
            event.preventDefault();
            selectChapter(chapters[nextIndex].id, true);
          }
        },
      });
    });

    const tabs = createEl(
      'div',
      { className: 'chapter-tabs', role: 'tablist', 'aria-label': 'Report chapters' },
      tabButtons
    );

    return buildModalPanel({
      eyebrow: 'CONTRAST MEDIA // SPECIAL ISSUE: CLIMATE WEEK',
      title: '2026 Climate Report',
      titleId: 'report-modal-title',
      children: [tabs, tabPanelHost],
    });
  }

  function renderDeskModal(deskName) {
    if (!DATA || !DATA.desks || !DATA.desks[deskName]) return null;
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

    return buildModalPanel({
      eyebrow: 'CONTRAST MEDIA // DESK',
      title: deskName,
      titleId: 'desk-modal-title',
      children: [
        createEl('p', { className: 'modal-body-copy', textContent: desk.subtitle }),
        createEl('div', { className: 'desk-list' }, articleNodes),
      ],
    });
  }

  function renderAuthModal(kind) {
    const isSignIn = kind === 'signin';
    const emailInput = createEl('input', {
      type: 'email',
      required: 'required',
      autocomplete: 'email',
      className: 'form-input',
      placeholder: 'reader@contrastmedia.org',
    });

    let passwordInput = null;
    const fields = [
      createEl('label', { className: 'form-field' }, [
        createEl('span', { className: 'form-label', textContent: 'Email Address' }),
        emailInput,
      ]),
    ];

    if (isSignIn) {
      passwordInput = createEl('input', {
        type: 'password',
        required: 'required',
        autocomplete: 'current-password',
        className: 'form-input',
        placeholder: '••••••••',
      });
      fields.push(
        createEl('label', { className: 'form-field' }, [
          createEl('span', { className: 'form-label', textContent: 'Password' }),
          passwordInput,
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
          const trimmedEmail = emailInput.value.trim();
          const trimmedPassword = passwordInput ? passwordInput.value.trim() : '';
          if (!trimmedEmail || (isSignIn && !trimmedPassword)) return;
          const message = isSignIn
            ? 'Signed in as ' + trimmedEmail + '. Full 2026 archive access unlocked.'
            : 'Subscribed ' + trimmedEmail + ' to CONTRAST Media // Climate Week & Special Issues.';
          const feedback = createEl('div', {
            className: 'form-feedback',
            role: 'status',
            'aria-live': 'polite',
            tabindex: '-1',
            textContent: message,
          });
          formContainer.replaceChildren(feedback);
          feedback.focus();
        },
      },
      fields
    );
    formContainer.appendChild(form);

    return buildModalPanel({
      eyebrow: 'CONTRAST MEDIA',
      title: isSignIn ? 'Sign In' : 'Subscribe',
      titleId: 'auth-modal-title',
      narrow: true,
      children: [
        createEl('p', {
          className: 'modal-body-copy',
          textContent: isSignIn
            ? 'Access your CONTRAST Media account, saved dispatches, and full special-issue dossiers.'
            : 'Get CONTRAST Special Issues including the 2026 Climate Week series delivered to your inbox.',
        }),
        formContainer,
      ],
    });
  }

  function openModal(state) {
    if (!modalRoot) return;

    let panel;
    if (state.type === 'report') {
      panel = renderReportModal(state.chapterId);
    } else if (state.type === 'desk') {
      panel = renderDeskModal(state.desk);
    } else {
      panel = renderAuthModal(state.type);
    }

    if (!panel) return;

    const triggerEl = document.activeElement;
    if (mobileDrawer && triggerEl && mobileDrawer.contains(triggerEl) && mobileToggleBtn) {
      lastFocusedElement = mobileToggleBtn;
    } else {
      lastFocusedElement = triggerEl;
    }

    activeModalState = state;
    setMobileMenuOpen(false);
    updateNavActiveState(state.type === 'desk' ? state.desk : null);
    document.body.classList.add('modal-open');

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
      window.scrollTo({ top: 0, behavior: prefersReducedMotion() ? 'auto' : 'smooth' });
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

    window.scrollTo({
      top: targetTop,
      behavior: prefersReducedMotion() ? 'auto' : 'smooth',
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
      if (desk && DATA && DATA.desks && DATA.desks[desk]) {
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

  modalTriggers.forEach(function (btn) {
    btn.addEventListener('click', function () {
      const triggerType = btn.getAttribute('data-modal-trigger');
      if (triggerType === 'report') {
        openModal({ type: 'report', chapterId: 'solar' });
      } else if (triggerType === 'signin' || triggerType === 'subscribe') {
        openModal({ type: triggerType });
      }
    });
  });

  function getFocusableElements(container) {
    if (!container) return [];
    return Array.from(
      container.querySelectorAll(
        'button:not([disabled]), [href], input:not([disabled]), select:not([disabled]), textarea:not([disabled]), [tabindex]:not([tabindex="-1"])'
      )
    ).filter(function (el) {
      return !el.hidden && el.getClientRects().length > 0;
    });
  }

  function trapFocusInList(event, focusable, isInsideFn) {
    if (!focusable.length) {
      event.preventDefault();
      return;
    }

    const first = focusable[0];
    const last = focusable[focusable.length - 1];
    const isInside = isInsideFn(document.activeElement);

    if (event.shiftKey) {
      if (document.activeElement === first || !isInside) {
        event.preventDefault();
        last.focus();
      }
    } else if (document.activeElement === last || !isInside) {
      event.preventDefault();
      first.focus();
    }
  }

  window.addEventListener('keydown', function (event) {
    if (event.key === 'Tab') {
      if (activeModalState && modalRoot) {
        const panel = modalRoot.querySelector('.modal-panel');
        if (panel) {
          trapFocusInList(event, getFocusableElements(panel), function (el) {
            return panel.contains(el);
          });
        }
        return;
      }
      if (mobileDrawer && !mobileDrawer.hidden) {
        const drawerFocusables = (mobileToggleBtn ? [mobileToggleBtn] : []).concat(
          getFocusableElements(mobileDrawer)
        );
        trapFocusInList(event, drawerFocusables, function (el) {
          return el === mobileToggleBtn || mobileDrawer.contains(el);
        });
        return;
      }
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
    if (!editorialCopy) return;
    if (prefersReducedMotion() || !('IntersectionObserver' in window)) {
      editorialCopy.classList.add('is-crunch-visible');
      return;
    }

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

  initScrollCrunch();
})();
