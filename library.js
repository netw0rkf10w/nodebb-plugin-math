'use strict';

const { id: pluginId } = require('./plugin.json');
const root = nodebb.require('nconf').get('relative_path') + '/assets/plugins/' + pluginId + '/math';

exports.scripts = (scripts) => scripts.concat(root + '/mathjax-macros.js', root + '/typeset.js');
exports.links = (data) => {
  data.links.push({ rel: 'stylesheet', href: root + '/theorems.css' });
  return data;
};

// NodeBB caches both full posts and summaries by pid. A summary can omit
// plugin-specific fields, so recover the source flag before populating that cache.
exports.source = async (payload) => {
  const post = payload.data.postData;
  let imported = post?.ipboardId;
  if (imported === undefined && /^\d+$/.test(post?.pid) && /\\(?:\\|[_*[\]])/.test(post.content)) {
    imported = await nodebb.require('./src/database').getObjectField('post:' + post.pid, 'ipboardId');
  }
  payload.env.ipboard = Boolean(imported);
  return payload;
};

// Keep Markdown emphasis, links and line breaks out of TeX. Emit a normal
// escaped text token so HTML contained in an equation remains inert.
exports.markdown = (md) => {
  // Match both new TeX input and the escaped Markdown stored by the importer.
  // markdown-it handles fenced and inline code before these inline commands.
  const captions = {
    theorem: 'Định lý', definition: 'Định nghĩa', proposition: 'Mệnh đề', lemma: 'Bổ đề',
    corollary: 'Hệ quả', example: 'Ví dụ', remark: 'Nhận xét', problem: 'Bài toán',
    proof: 'Chứng minh', solution: 'Lời giải',
  };
  const id = label => 'nodebb-math-' + encodeURIComponent(md.utils.unescapeAll(label.trim()));
  md.inline.ruler.before('escape', 'math-environments', (state, silent) => {
    if (state.src[state.pos] !== '\\') return false;
    const source = state.src.slice(state.pos, state.posMax);
    const ref = /^\\{1,2}thref\{([^{}\r\n]{1,140})\}/.exec(source);
    if (ref) {
      if (!silent) {
        const token = state.push('math_environment', '', 0);
        token.content = '<a class="thref" href="#' + id(ref[1]) + '">' +
          md.utils.escapeHtml(md.utils.unescapeAll(ref[1])) + '</a>';
      }
      state.pos += ref[0].length;
      return true;
    }
    const match = /^\\{1,2}(begin|end)\{([a-z]+)(\\?\*)?\}/.exec(source);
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
      const opt = /^(?:[ \t]*\\?\[([^\]\n]*?)\\?\])?(?:\s*\\{1,2}label\{([^{}\r\n]{1,140})\})?/.exec(source.slice(length));
      length += opt[0].length;
      if (!silent) stack.push(kind);
      const name = opt[1] && md.utils.escapeHtml(md.utils.unescapeAll(opt[1]));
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
    const start = state.pos;
    const ch = state.src[start];
    if (ch !== '$' && ch !== '\\') return false;
    const src = state.src;
    // NodeBB passes chats and composer previews through parse.raw without a post ID.
    const rawInput = state.env.ipboard === undefined;
    const escaped = state.env.ipboard || (rawInput && /^\\\\(?:\(|\\\[)/.test(src.slice(start, start + 4)));
    const slash = escaped ? '\\\\' : '\\';
    let open, close;
    if (ch === '$') {
      open = close = src[start + 1] === '$' ? '$$' : '$';
    } else if (src.startsWith(slash + '(', start)) {
      open = slash + '(';
      close = slash + ')';
    } else if (src.startsWith(slash + (escaped ? '\\[' : '['), start)) {
      open = slash + (escaped ? '\\[' : '[');
      close = slash + (escaped ? '\\]' : ']');
    } else {
      return false;
    }
    let end = src.indexOf(close, start + open.length);
    while (end !== -1 && ch === '$' && src[end - 1] === '\\' && src[end - 2] !== '\\') {
      end = src.indexOf(close, end + 1);
    }
    if (end <= start + open.length || end + close.length > state.posMax) return false;
    state.pos = end + close.length;
    if (!silent) {
      const raw = src.slice(start, state.pos);
      const token = state.push('math_tex', '', 0);
      const converted = escaped || (rawInput && /\\\\[a-zA-Z]{2,}|\\_/.test(raw) && !/(?<!\\)\\[a-zA-Z]/.test(raw));
      token.content = converted ? md.utils.unescapeAll(raw) : raw;
    }
    return true;
  });
  md.renderer.rules.math_tex = (tokens, i) => md.utils.escapeHtml(tokens[i].content);
};
