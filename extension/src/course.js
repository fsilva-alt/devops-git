// @ts-check
'use strict';
/**
 * Loads the course from disk:
 *
 *   course.yml                     course settings (title, colours, GitHub app …)
 *   chapters/<part>/_part.yml      part title, the theme only ("Branches")
 *   chapters/<part>/<NN-name>.md   one module: front matter (manifest) + slides
 *   docs/gabarito.md               answers, one "## Desafio N — …" section per exercise
 *
 * A module is split into slides at top-level `<p class="eyebrow">…</p>` lines and `## `
 * headings. Everything before the first section (lead, command chips, "Onde"/"Ficha"
 * cards) is the cover slide. The section whose eyebrow starts with "Desafio" (or whose
 * heading is "O desafio") is the exercise slide.
 */

const fs = require('fs');
const path = require('path');
const yaml = require('../vendor/js-yaml.min.js');
const markdown = require('./markdown');

/** @typedef {{ title: string, eyebrow: string, heading: string, source: string, isExercise: boolean, ids: string[] }} Slide */
/**
 * @typedef {object} Module
 * @property {string} id
 * @property {number} order
 * @property {string} part
 * @property {string} title
 * @property {string} file
 * @property {string} dir
 * @property {string|null} exercise     two-digit number used by check.sh, or null for lesson-only modules
 * @property {string|null} folder       lab folder name inside the labs dir, or null
 * @property {string[]} open            files opened when the exercise starts (relative to the folder)
 * @property {boolean} openGitConfig    open the course's global gitconfig when the exercise starts
 * @property {boolean} graph            show the Git graph automatically
 * @property {boolean} requiresInternet
 * @property {boolean} optional         can be assigned after class
 * @property {string} question          short discussion prompt after verification
 * @property {boolean} github           exercise publishes to GitHub (shows the GitHub connect button)
 * @property {boolean} colleague        exercise has a simulated colleague (colega.sh)
 * @property {'auto'|'none'} check
 * @property {string} lead              objective, plain text
 * @property {number|null} duration
 * @property {Slide[]} slides
 * @property {number} exerciseSlide     index of the exercise slide, or -1
 * @property {string|null} answer       Markdown from the gabarito, or null
 */

function readText(file) {
  return fs.readFileSync(file, 'utf8').replace(/^﻿/, '');
}

/** Splits "---\nyaml\n---\nbody" into [data, body]. */
function frontMatter(text) {
  const m = /^---\r?\n([\s\S]*?)\r?\n---\r?\n?/.exec(text);
  if (!m) return [{}, text];
  const data = yaml.load(m[1]) || {};
  return [typeof data === 'object' ? data : {}, text.slice(m[0].length)];
}

function stripTags(html) {
  return String(html).replace(/<[^>]+>/g, '').replace(/\s+/g, ' ').trim();
}

/**
 * Splits a chapter body into its title and sections (slides), at top level only:
 * fenced code and ::: containers are never split.
 */
function splitSections(body) {
  const lines = body.split(/\r?\n/);
  /** @type {{lines: string[], eyebrow?: string, heading?: string}[]} */
  const sections = [];
  let cur = { lines: /** @type {string[]} */ ([]) };
  let fence = null;
  let depth = 0;
  let title = '';
  for (const line of lines) {
    if (fence) {
      cur.lines.push(line);
      if (line.trim().startsWith(fence) && line.trim().replace(/[`~]/g, '') === '') fence = null;
      continue;
    }
    const f = /^\s*(`{3,}|~{3,})/.exec(line);
    if (f) {
      fence = f[1];
      cur.lines.push(line);
      continue;
    }
    if (/^:{3,}\s*$/.test(line)) {
      depth = Math.max(0, depth - 1);
      cur.lines.push(line);
      continue;
    }
    if (/^:{3,}\s*\S/.test(line)) {
      depth++;
      cur.lines.push(line);
      continue;
    }
    if (depth === 0) {
      if (!title && /^# /.test(line)) {
        title = line.slice(2).trim();
        continue;
      }
      const eyebrow = /^<p class="eyebrow">(.*?)<\/p>\s*$/.exec(line);
      if (eyebrow) {
        sections.push(cur);
        cur = { lines: [line], eyebrow: stripTags(eyebrow[1]) };
        continue;
      }
      if (/^## /.test(line)) {
        if (cur.heading || (!cur.eyebrow && cur.lines.some((l) => l.trim()))) {
          sections.push(cur);
          cur = { lines: [] };
        }
        cur.heading = line.slice(3).trim();
        cur.lines.push(line);
        continue;
      }
    }
    cur.lines.push(line);
  }
  sections.push(cur);
  return { title, sections: sections.filter((s) => s.lines.some((l) => l.trim())) };
}

/** First paragraph marked {.lead}, as plain text. */
function findLead(body) {
  const m = /^\{\.lead\}\s*\n([\s\S]*?)(?:\n\s*\n|$)/m.exec(body);
  return m ? stripTags(m[1].replace(/\[([^\]]+)\]\([^)]+\)/g, '$1').replace(/\*\*|`|\*/g, '')).trim() : '';
}

/** Parses docs/gabarito.md into { "03": "markdown…" }. */
function parseAnswers(text) {
  /** @type {Record<string, string>} */
  const out = {};
  const re = /^## Desafio (\d+)\b[^\n]*$/gm;
  const heads = [];
  let m;
  while ((m = re.exec(text))) heads.push({ n: m[1].padStart(2, '0'), start: m.index, bodyStart: m.index + m[0].length });
  heads.forEach((h, i) => {
    const end = i + 1 < heads.length ? heads[i + 1].start : text.length;
    out[h.n] = text.slice(h.bodyStart, end).trim();
  });
  return out;
}

function asList(v) {
  if (v === undefined || v === null || v === '') return [];
  return Array.isArray(v) ? v.map(String) : [String(v)];
}

function asBool(v, def) {
  return v === undefined || v === null ? def : v === true || v === 'true' || v === 'yes';
}

/**
 * Loads the whole course.
 * @param {string} root course directory (contains course.yml and chapters/)
 */
function loadCourse(root) {
  const configFile = path.join(root, 'course.yml');
  const config = fs.existsSync(configFile) ? /** @type {any} */ (yaml.load(readText(configFile))) || {} : {};
  const chaptersDir = path.join(root, 'chapters');
  const answersFile = path.join(root, 'docs', 'gabarito.md');
  const answers = fs.existsSync(answersFile) ? parseAnswers(readText(answersFile)) : {};

  /** @type {Module[]} */
  const modules = [];
  const problems = [];
  const parts = fs.readdirSync(chaptersDir, { withFileTypes: true })
    .filter((d) => d.isDirectory()).map((d) => d.name).sort();
  for (const partName of parts) {
    const partDir = path.join(chaptersDir, partName);
    const partFile = path.join(partDir, '_part.yml');
    const partData = fs.existsSync(partFile) ? /** @type {any} */ (yaml.load(readText(partFile))) || {} : {};
    const partTitle = String(partData.title || partName);
    const files = fs.readdirSync(partDir).filter((f) => f.endsWith('.md')).sort();
    for (const fileName of files) {
      const file = path.join(partDir, fileName);
      let data;
      let body;
      try {
        [data, body] = frontMatter(readText(file));
      } catch (err) {
        problems.push(`${partName}/${fileName}: ${err.message}`);
        continue;
      }
      const { title, sections } = splitSections(body);
      const exercise = data.exercise === undefined || data.exercise === null ? null : String(data.exercise).padStart(2, '0');
      const id = String(data.id || fileName.replace(/\.md$/, '').replace(/^\d+-/, exercise ? `${exercise}-` : ''));
      /** @type {Slide[]} */
      const slides = sections.map((s, i) => ({
        title: s.heading ? stripTags(markdown.render(s.heading)) : (i === 0 ? 'Apresentação' : title),
        eyebrow: s.eyebrow || '',
        heading: s.heading || '',
        source: s.lines.join('\n'),
        isExercise: /^desafio\b/i.test(s.eyebrow || '') || /^o desafio$/i.test(s.heading || ''),
        ids: [],
      }));
      let exerciseSlide = slides.findIndex((s) => s.isExercise);
      if (exercise && exerciseSlide < 0) exerciseSlide = slides.length - 1;
      modules.push({
        id,
        order: modules.length,
        part: partTitle,
        title: title || fileName,
        file,
        dir: partDir,
        exercise,
        folder: data.folder ? String(data.folder) : null,
        open: asList(data.open),
        openGitConfig: asBool(data.openGitConfig, false),
        graph: asBool(data.graph, false),
        requiresInternet: asBool(data.requiresInternet, false),
        optional: asBool(data.optional, false),
        question: String(data.question || ''),
        github: asBool(data.github, false),
        colleague: asBool(data.colleague, false),
        check: exercise && data.check !== 'none' ? 'auto' : 'none',
        lead: findLead(body),
        duration: typeof data.duration === 'number' ? data.duration : null,
        slides,
        exerciseSlide,
        answer: exercise ? answers[exercise] || null : null,
      });
    }
  }
  return {
    root,
    title: String(config.title || 'Curso de Git'),
    subtitle: String(config.subtitle || ''),
    version: String(config.version || '1.0.0'),
    accent: String(config.accent || '#0b7285'),
    accentDark: String(config.accent_dark || config.accent || '#3ed6e4'),
    styles: asList(config.styles).map((s) => path.join(root, s)),
    github: {
      clientId: String((config.github && config.github.client_id) || ''),
      scope: String((config.github && config.github.scope) || 'public_repo'),
      sessionHours: Number((config.github && config.github.session_hours) || 24),
    },
    modules,
    problems,
  };
}

/**
 * Renders the slides of a module to HTML.
 * @param {Module} mod
 * @param {(src: string, baseDir: string) => string} resolveAsset
 */
function renderSlides(mod, resolveAsset) {
  const ids = new Set();
  return mod.slides.map((slide, index) => {
    const before = new Set(ids);
    const example = !slide.isExercise && (mod.exercise || index !== 0);
    const html = markdown.render(slide.source, { ids, example: !!example, resolveAsset: (src) => resolveAsset(src, mod.dir) });
    slide.ids = [...ids].filter((id) => !before.has(id));
    return { title: slide.title, eyebrow: slide.eyebrow, isExercise: slide.isExercise, html, ids: slide.ids };
  });
}

module.exports = { loadCourse, renderSlides, splitSections, parseAnswers, frontMatter, findLead };
