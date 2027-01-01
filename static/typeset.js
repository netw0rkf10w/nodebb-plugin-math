(() => {
  'use strict';
  const base = new URL('.', document.currentScript.src).href;
  const mobile = /iPhone|iPad|iPod|Android/i.test(navigator.userAgent);
  const selector = '[component="post/content"], [component="chat/message/body"], .chat-message .message-body, .composer .preview, .composer .preview-container, [component="topic/title"], h3[component="topic/header"] a[href*="/topic/"], .poll-view, .poll-entry';
  function numberCaptions() {
    const counts = new Map();
    for (const caption of document.querySelectorAll('figcaption[data-math-title]:not(blockquote figcaption)')) {
      const { mathTitle: title, mathName: name } = caption.dataset;
      const number = (counts.get(title) || 0) + 1;
      counts.set(title, number);
      const text = title + ' ' + number + (name ? ' (' + name + ')' : '');
      if (text !== caption.textContent) caption.textContent = text;
    }
    for (const link of document.querySelectorAll('a.thref[href^="#"]')) {
      const caption = document.getElementById(link.hash.slice(1));
      if (caption?.matches('figcaption') && link.textContent !== caption.textContent) link.textContent = caption.textContent;
    }
  }

  window.MathJax = {
    loader: {
      load: ['[tex]/color', '[custom]/xypic.js', 'ui/safe'],
      paths: { mathjax: base + 'mathjax', custom: base.slice(0, -1), 'mathjax-newcm': base + 'font' },
    },
    startup: { typeset: false },
    tex: {
      inlineMath: [['$', '$'], ['\\(', '\\)']],
      tags: 'ams',
      packages: { '[+]': ['color', 'xypic'] },
      macros: mathJaxMacros,
      preFilters: [({math}) => {
        if (!math.display && !math.math.startsWith('\\displaystyle ')) math.math = '\\displaystyle ' + math.math;
      }],
    },
    svg: { fontCache: 'global' },
    options: { skipHtmlTags: { '[+]': ['textarea', 'button', 'input'] } },
  };

  function start() {
    const mj = window.MathJax;
    const pending = new Set();
    const removed = new Set();
    let timer;
    function schedule() {
      if (!timer) timer = setTimeout(render, 35);
    }
    function collect(node) {
      if (node.nodeType !== Node.ELEMENT_NODE || node.closest('mjx-container, pre, code, textarea, script, style, [contenteditable=true]')) return;
      const root = node.closest(selector);
      if (root) pending.add(root);
      for (const el of node.querySelectorAll(selector)) pending.add(el);
      if (pending.size) schedule();
    }
    function render() {
      timer = null;
      const targets = Array.from(pending).filter(el => el.isConnected && !el.closest('mjx-container'));
      pending.clear();
      if (removed.size) {
        mj.typesetClear(Array.from(removed));
        removed.clear();
      }
      if (!targets.length) return;
      numberCaptions();
      for (const el of targets) {
        for (const quote of el.querySelectorAll('blockquote')) {
          const walker = document.createTreeWalker(quote, NodeFilter.SHOW_TEXT);
          while (walker.nextNode()) {
            const node = walker.currentNode;
            if (node.data.includes('\\label{') && !node.parentElement.closest('pre,code,mjx-container')) {
              node.data = node.data.replace(/\\label\{([^{}]+)\}/g, '\\tag{\\ref{$1}}');
            }
          }
        }
      }
      mj.typesetPromise(targets).catch(error => console.warn('MathJax', error.message));
    }
    const observer = new MutationObserver(changes => {
      for (const change of changes) {
        if (change.target.closest?.('mjx-container, mjx-assistive-mml, script, style, head, svg')) continue;
        for (const old of change.removedNodes) {
          if (old.nodeType === 1 && (old.matches('mjx-container') || old.querySelector('mjx-container'))) {
            removed.add(old);
            schedule();
          }
        }
        for (const node of change.addedNodes) {
          if (node.nodeType === 3 && node.parentElement?.closest(selector) && /[$\\]/.test(node.data)) collect(node.parentElement);
          else collect(node);
        }
      }
    });
    observer.observe(document.body, { childList: true, subtree: true });
    if (window.require) window.require(['hooks'], hooks => {
      hooks.on('action:ajaxify.start', () => {
        mj.typesetClear();
        mj.texReset();
      });
      hooks.on('action:ajaxify.end', () => collect(document.body));
    });
    collect(document.body);
  }

  const script = document.createElement('script');
  script.id = 'MathJax-script';
  script.src = base + 'mathjax/tex-' + (mobile ? 'chtml' : 'svg') + '.js';
  script.onload = () => window.MathJax.startup.promise.then(start).catch(error => console.error('MathJax startup', error.message));
  document.head.appendChild(script);
})();
