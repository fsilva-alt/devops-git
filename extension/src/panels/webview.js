// @ts-check
'use strict';
/**
 * Shared webview page: strict Content-Security-Policy (only our nonce'd script, local
 * styles and images), course colours as CSS variables.
 */

const vscode = require('vscode');
const crypto = require('crypto');

/**
 * @param {import('vscode').Webview} webview
 * @param {{ extensionUri: import('vscode').Uri, title: string, styles: string[], script: string,
 *           courseStyles?: import('vscode').Uri[], accent: string, accentDark: string, bodyClass?: string }} o
 */
function page(webview, o) {
  const nonce = crypto.randomBytes(16).toString('base64');
  const media = (f) => webview.asWebviewUri(vscode.Uri.joinPath(o.extensionUri, 'media', f));
  const css = [...o.styles.map(media), ...(o.courseStyles || []).map((u) => webview.asWebviewUri(u))]
    .map((u) => `<link rel="stylesheet" href="${u}">`).join('\n');
  const csp = [
    "default-src 'none'",
    `style-src ${webview.cspSource} 'unsafe-inline'`,
    `img-src ${webview.cspSource} https: data:`,
    `font-src ${webview.cspSource}`,
    `script-src 'nonce-${nonce}'`,
  ].join('; ');
  return `<!DOCTYPE html>
<html lang="pt-BR">
<head>
<meta charset="UTF-8">
<meta http-equiv="Content-Security-Policy" content="${csp}">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>${o.title}</title>
<style>:root{--course-accent:${o.accent};--course-accent-dark:${o.accentDark};}</style>
${css}
</head>
<body class="${o.bodyClass || ''}">
<div id="app" aria-live="polite"></div>
<script nonce="${nonce}" src="${media(o.script)}"></script>
</body>
</html>`;
}

module.exports = { page };
