const mathJaxMacros = {
  // Number sets
  NN: '\\mathbb{N}',
  ZZ: '\\mathbb{Z}',
  QQ: '\\mathbb{Q}',
  RR: '\\mathbb{R}',
  CC: '\\mathbb{C}',

  // Absolute value, norm, and inner product
  abs: ['\\left\\lvert #1 \\right\\rvert', 1],
  norm: ['\\left\\lVert #1 \\right\\rVert', 1],
  inner: ['\\left\\langle #1, #2 \\right\\rangle', 2],
  ceil: ['\\left\\lceil #1 \\right\\rceil', 1],
  floor: ['\\left\\lfloor #1 \\right\\rfloor', 1],

  // Operators with limits underneath in display style
  argmin: '\\operatorname*{argmin}',
  argmax: '\\operatorname*{argmax}',

  // Operators with ordinary subscript placement
  rank: '\\operatorname{rank}',
  tr: '\\operatorname{tr}',
  diag: '\\operatorname{diag}',
  supp: '\\operatorname{supp}',
  sgn: '\\operatorname{sgn}',
  Span: '\\operatorname{span}',
  Hom: '\\operatorname{Hom}',
  End: '\\operatorname{End}',
  Aut: '\\operatorname{Aut}'
};
