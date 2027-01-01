'use strict';

const { id: pluginId } = require('./plugin.json');
const root = nodebb.require('nconf').get('relative_path') + '/assets/plugins/' + pluginId + '/math';

exports.scripts = (scripts) => scripts.concat(root + '/mathjax-macros.js', root + '/typeset.js');
exports.links = (data) => {
  data.links.push({ rel: 'stylesheet', href: root + '/theorems.css' });
  return data;
};

// Keep Markdown emphasis, links and line breaks out of TeX. Emit a normal
// escaped text token so HTML contained in an equation remains inert.
exports.markdown = (md) => {
  // Composer previews, chats and saved posts all use ordinary TeX.
  // markdown-it handles fenced and inline code before these inline commands.
  const captions = {
    theorem: 'Định lý', definition: 'Định nghĩa', proposition: 'Mệnh đề', lemma: 'Bổ đề',
    corollary: 'Hệ quả', example: 'Ví dụ', remark: 'Nhận xét', problem: 'Bài toán',
    proof: 'Chứng minh', solution: 'Lời giải',
  };
  const id = label => 'nodebb-math-' + encodeURIComponent(label.trim());
  md.inline.ruler.before('escape', 'math-environments', (state, silent) => {
    if (state.src[state.pos] !== '\\') return false;
    const source = state.src.slice(state.pos, state.posMax);
    const ref = /^\\thref\{([^{}\r\n]{1,140})\}/.exec(source);
    if (ref) {
      if (!silent) {
        const token = state.push('math_environment', '', 0);
        token.content = '<a class="thref" href="#' + id(ref[1]) + '">' +
          md.utils.escapeHtml(ref[1]) + '</a>';
      }
      state.pos += ref[0].length;
      return true;
    }
    const match = /^\\(begin|end)\{([a-z]+)(\*)?\}/.exec(source);
    if (!match || !Object.hasOwn(captions, match[2])) return false;
    const [, action, kind, star] = match;
    let length = match[0].length;
    const stack = state.env.mathEnvironments ||= [];
    let html;
    if (action === 'end') {
      if (stack.at(-1) !== kind) return false;
      if (!silent) stack.pop();
      html = '</figure>';
    } else {
      const opt = /^(?:[ \t]*\[([^\]\n]*?)\])?(?:\s*\\label\{([^{}\r\n]{1,140})\})?/.exec(source.slice(length));
      length += opt[0].length;
      if (!silent) stack.push(kind);
      const name = opt[1] && md.utils.escapeHtml(opt[1]);
      const numbered = !star && kind !== 'proof' && kind !== 'solution';
      html = '<figure class="' + kind + '"><figcaption' +
        (numbered ? ' data-math-title="' + captions[kind] + '"' : ' class="unnumbered"') +
        (name ? ' data-math-name="' + name + '"' : '') + (opt[2] ? ' id="' + id(opt[2]) + '"' : '') + '>' +
        captions[kind] + (!numbered && name ? ' (' + name + ')' : '') + '</figcaption>';
    }
    if (!silent) state.push('math_environment', '', 0).content = html;
    state.pos += length;
    return true;
  });
  md.renderer.rules.math_environment = (tokens, i) => tokens[i].content;

  md.inline.ruler.before('escape', 'nodebb-math', (state, silent) => {
    const { src, pos: start, posMax } = state;
    let open, close;
    if (src[start] === '$') {
      open = close = src[start + 1] === '$' ? '$$' : '$';
    } else if (src.startsWith('\\(', start)) {
      open = '\\(';
      close = '\\)';
    } else if (src.startsWith('\\[', start)) {
      open = '\\[';
      close = '\\]';
    } else if (src.startsWith('\\begin{', start)) {
      // Theorem commands have already been handled by the preceding rule.
      const env = /^\\begin\{[a-zA-Z]+\*?\}/.exec(src.slice(start, posMax));
      if (!env) return false;
      open = env[0];
      close = open.replace('begin', 'end');
    } else {
      return false;
    }
    let end = src.indexOf(close, start + open.length);
    // Odd backslash counts escape a dollar. An even count ends with a row break.
    while (end !== -1 && open[0] === '$') {
      let i = end;
      while (i > start && src[i - 1] === '\\') i--;
      if ((end - i) % 2 === 0) break;
      end = src.indexOf(close, end + 1);
    }
    if (end <= start + open.length || end + close.length > posMax) return false;
    state.pos = end + close.length;
    if (!silent) state.push('math_tex', '', 0).content = src.slice(start, state.pos);
    return true;
  });
  md.renderer.rules.math_tex = (tokens, i) => md.utils.escapeHtml(tokens[i].content);
};
