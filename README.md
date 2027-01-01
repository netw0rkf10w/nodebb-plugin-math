# MathJax for NodeBB

`nodebb-plugin-math` adds TeX equations, theorem environments and cross-references to NodeBB with the Markdown plugin. It loads MathJax, fonts and XyJax from the forum itself. It supports posts, composer previews, chats, topic titles and polls, including content loaded during navigation.

## Installation

Tested with NodeBB 4.17.4 and `nodebb-plugin-markdown` 13.3.1.

1. Clone this repository and run `npm pack` in its root directory.
2. From the NodeBB directory, run `npm install /path/to/nodebb-plugin-math-1.2.0.tgz` using the archive you just created.
3. Enable Markdown and MathJax for NodeBB. Disable any other copy of the math plugin or custom MathJax scripts to avoid loading two renderers.
4. Rebuild NodeBB and restart all workers. Verify a post in both the composer preview and the topic view.

## Writing math

Use ordinary TeX inside `$...$` or `\(...\)` for inline math and `$$...$$` or `\[...\]` for display math. Write a single backslash before a command such as `\frac`. A double backslash separates matrix rows. Use inline code or a fenced block to show TeX literally.

```text
Let $x \in \RR$ and $y = \frac{x}{2}$.

$$\begin{pmatrix} 1 & 2 \\ 3 & 4 \end{pmatrix}$$

\begin{theorem}[Pythagoras]\label{pythagoras}
For a right triangle with hypotenuse $c$, we have $a^2 + b^2 = c^2$.
\end{theorem}

See \thref{pythagoras}.
```

The plugin numbers theorems, definitions, propositions, lemmas, corollaries, examples, remarks and problems by type on the page. Use the singular form, such as `lemma`, as the environment name. Add a star, as in `lemma*`, to omit the number. Proofs and solutions are unnumbered. Use unique labels for references on a page.

## Customization

- [library.js](library.js) protects TeX during Markdown parsing and defines the theorem captions, which default to Vietnamese.
- [static/mathjax-macros.js](static/mathjax-macros.js) defines the TeX macros.
- [static/typeset.js](static/typeset.js) configures MathJax, numbering, dynamic previews, SVG on desktop and CHTML on mobile.
- [static/theorems.css](static/theorems.css) styles the theorem environments.

## Upgrading from an escaped import

Version 1.2 reads the same TeX syntax in posts, previews and chats. It does not look up import metadata. If an earlier converter stored doubled command backslashes, migrate those equations before switching renderers. Back up the database and compare with the original import to preserve later edits. A global replacement would damage code examples and genuine TeX line breaks.

## Bundled assets

MathJax 4.1.3 and its New Computer Modern font are bundled in [static/mathjax](static/mathjax) and [static/font](static/font) under the [Apache 2.0 license](static/mathjax/LICENSE). The [XyJax 4.0.4 extension](static/xypic.js) has its own [license file](static/XYJAX-LICENSE). When upgrading, refresh the browser files and licenses together. Updating the npm development dependencies alone leaves the bundled copies unchanged.
