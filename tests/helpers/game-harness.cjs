'use strict';

const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');

const ROOT = path.resolve(__dirname, '../..');
const START_TIME = Date.UTC(2026, 11, 3, 12, 0, 0);

function scriptList(){
  const html = fs.readFileSync(path.join(ROOT, 'index.html'), 'utf8');
  return [...html.matchAll(/<script\s+src="(js\/[^"?]+)/g)].map(match => match[1]);
}

function expandScripts(names){
  const all = scriptList().map(file => file.replace(/^js\//, ''));
  return names.flatMap(name => {
    const base = name.replace(/\.js$/, '');
    return all.filter(file => file === name || file.startsWith(base + '-'));
  });
}

function readScripts(...names){
  const files = names.length ? expandScripts(names) : scriptList().map(file => file.replace(/^js\//, ''));
  return files.map(file => fs.readFileSync(path.join(ROOT, 'js', file), 'utf8')).join('\n');
}

function readStyles(){
  const html = fs.readFileSync(path.join(ROOT, 'index.html'), 'utf8');
  return [...html.matchAll(/<link rel="stylesheet" href="([^"?]+)/g)]
    .map(match => fs.readFileSync(path.join(ROOT, match[1]), 'utf8')).join('\n');
}

function seededRandom(seed){
  let state = seed >>> 0;
  return () => {
    state = (state + 0x6D2B79F5) >>> 0;
    let t = state;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function createContext2d(canvasElement){
  const state = {
    canvas: canvasElement || { width: 1280, height: 720 }
  };
  return new Proxy(state, {
    get(target, key){
      if(key in target) return target[key];
      if(key === 'measureText') return text => ({ width: String(text).length * 6 });
      if(key === 'createLinearGradient' || key === 'createRadialGradient' || key === 'createPattern') return () => ({ addColorStop(){} });
      if(key === 'getImageData') return (x, y, w, h) => ({ data: new Uint8ClampedArray(Math.max(1, w * h * 4)), width: w, height: h });
      return () => {};
    },
    set(target, key, value){ target[key] = value; return true; }
  });
}

function createElement(tag, id){
  const classes = new Set();
  const attributes = new Map();
  const listeners = new Map();
  const base = {
    tagName: String(tag || 'div').toUpperCase(), id: id || '', style: {}, dataset: {}, children: [], childNodes: [],
    textContent: '', innerHTML: '', value: '', checked: false, disabled: false, hidden: false, className: '',
    width: 1280, height: 720, clientWidth: 1280, clientHeight: 720, offsetWidth: 1280, offsetHeight: 720,
    scrollTop: 0, scrollHeight: 0,
    classList: {
      add: (...names) => names.forEach(name => classes.add(name)),
      remove: (...names) => names.forEach(name => classes.delete(name)),
      toggle: (name, force) => { const on = force === undefined ? !classes.has(name) : !!force; on ? classes.add(name) : classes.delete(name); return on; },
      contains: name => classes.has(name)
    },
    setAttribute: (name, value) => attributes.set(name, String(value)),
    getAttribute: name => attributes.has(name) ? attributes.get(name) : null,
    removeAttribute: name => attributes.delete(name),
    hasAttribute: name => attributes.has(name),
    addEventListener: (type, callback) => { if(!listeners.has(type)) listeners.set(type, []); listeners.get(type).push(callback); },
    removeEventListener(){},
    appendChild(child){ base.children.push(child); return child; },
    append(...nodes){ base.children.push(...nodes); },
    prepend(...nodes){ base.children.unshift(...nodes); },
    insertBefore(child){ base.children.push(child); return child; },
    removeChild(child){ return child; },
    remove(){},
    replaceChildren(){ base.children = []; },
    querySelector: () => null,
    querySelectorAll: () => [],
    closest: () => null,
    contains: () => false,
    getContext: () => createContext2d(base),
    getBoundingClientRect: () => ({ left: 0, top: 0, right: 1280, bottom: 720, width: 1280, height: 720, x: 0, y: 0 }),
    focus(){}, blur(){}, click(){}, scrollIntoView(){},
    toDataURL: () => 'data:image/png;base64,',
    dispatchEvent(){ return true; }
  };
  return base;
}

function createGame(options = {}){
  const { worldId = null, seed = 1, bot = false } = options;
  const storage = new Map();
  const errors = [];
  const elements = new Map();
  const noop = () => {};
  const clock = { ms: START_TIME };
  const FakeDate = class extends Date {
    constructor(...args){ super(...(args.length ? args : [clock.ms])); }
    static now(){ return clock.ms; }
  };

  const body = createElement('body');
  const document = {
    body, documentElement: createElement('html'), hidden: false, readyState: 'complete', title: '',
    getElementById(id){ if(!elements.has(id)) elements.set(id, createElement('div', id)); return elements.get(id); },
    createElement: tag => createElement(tag),
    createElementNS: (ns, tag) => createElement(tag),
    createTextNode: text => ({ textContent: String(text) }),
    querySelector: () => null,
    querySelectorAll: () => [],
    addEventListener: noop, removeEventListener: noop
  };

  const context = vm.createContext({
    console: { log: noop, info: noop, warn: noop, error: (...args) => errors.push(args.map(String).join(' ')) },
    URL, URLSearchParams, TextEncoder, TextDecoder, structuredClone, setTimeout, clearTimeout,
    setInterval: () => 0, clearInterval: noop,
    document,
    location: { search: bot ? '?bot=1' : '', href: 'http://localhost/', origin: 'http://localhost', hash: '', pathname: '/' },
    navigator: { userAgent: 'node-test', language: 'sk', languages: ['sk'], maxTouchPoints: 0, getGamepads: () => [], vibrate: () => true },
    localStorage: {
      getItem: key => storage.has(key) ? storage.get(key) : null,
      setItem: (key, value) => { storage.set(key, String(value)); },
      removeItem: key => { storage.delete(key); },
      clear: () => storage.clear()
    },
    performance: { now: () => clock.ms - START_TIME + 1000 },
    Date: FakeDate,
    requestAnimationFrame: () => 1, cancelAnimationFrame: noop,
    matchMedia: () => ({ matches: false, addEventListener: noop, removeEventListener: noop, addListener: noop }),
    Image: class { set src(value){ this.complete = true; } },
    innerWidth: 1280, innerHeight: 720, devicePixelRatio: 1,
    addEventListener: noop, removeEventListener: noop
  });
  context.window = context;
  context.self = context;
  context.globalThis = context;
  vm.runInContext(`Math.random = (${seededRandom.toString()})(${Number(seed) | 0});`, context);

  scriptList().forEach(file => {
    vm.runInContext(fs.readFileSync(path.join(ROOT, file), 'utf8'), context, { filename: file });
  });

  const run = code => vm.runInContext(code, context);

  run('if(G) delete G._menuPreview;');
  if(bot) run('window.__debugStep(0)');
  if(worldId !== null){
    run(`G.S.unlockedWorlds = WORLD_DEFS.map(() => 1); G.S.worldId = ${Number(worldId)};
      resetWorldEntities(${Number(worldId)}); clearVisualCache();`);
  }

  function advance(dt = 0.05, steps = 1){
    for(let i = 0; i < steps; i++){
      clock.ms += dt * 1000;
      run(`if(window.__debugStep) window.__debugStep(${dt}); sim(${dt});`);
    }
  }

  return { context, storage, errors, run, advance };
}

module.exports = { createGame, expandScripts, readScripts, readStyles };
