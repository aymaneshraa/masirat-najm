import assert from 'node:assert/strict';
import fs from 'node:fs';
import vm from 'node:vm';

class FakeClassList {
  constructor() { this.items = new Set(); }
  add(v) { this.items.add(v); }
  remove(v) { this.items.delete(v); }
  toggle(v, force) { if (force === undefined ? !this.items.has(v) : force) this.items.add(v); else this.items.delete(v); return this.items.has(v); }
  contains(v) { return this.items.has(v); }
}
class FakeElement {
  constructor(tag='div') { this.tagName = tag.toUpperCase(); this.children=[]; this.style={}; this.dataset={}; this.classList=new FakeClassList(); this.listeners={}; this.attributes={}; this.textContent=''; this.disabled=false; this.id=''; }
  appendChild(n) { this.children.push(n); n.parentNode=this; return n; }
  insertBefore(n, before) { const i=this.children.indexOf(before); if(i<0) return this.appendChild(n); this.children.splice(i,0,n); n.parentNode=this; return n; }
  addEventListener(type, fn) { (this.listeners[type] ||= []).push(fn); }
  setAttribute(k,v) { this.attributes[k]=String(v); }
  querySelector(sel) { if(sel === ':scope > .pcard') return card; return null; }
}
const pause = new FakeElement('div');
const card = new FakeElement('div');
const map = new Map([['pause', pause]]);
const document = {
  readyState: 'complete',
  head: new FakeElement('head'),
  getElementById(id) { return map.get(id) || null; },
  createElement(tag) { return new FakeElement(tag); },
  createTextNode(text) { return { textContent: text }; },
  addEventListener() {}
};
pause.querySelector = (sel) => sel === ':scope > .pcard' ? card : null;
const window = { App: null, addEventListener() {}, toast() {} };
const context = { window, document, App: null, console, setInterval: () => 1, clearInterval() {}, setTimeout, Number, String, Array, Object, Math, isFinite };
vm.runInNewContext(fs.readFileSync(new URL('../www/js/v137-pause-cleanup-side-switch.js', import.meta.url), 'utf8'), context);

function appFor({ appMode='quick', matchMode='quick', comp='ماتش ودي', quick=true, career=false, training=false }={}) {
  const match = { human:{team:0}, t:[{},{}], mode:matchMode, comp };
  return { mode:appMode, quick, c:career ? {} : null, match };
}

window.App = appFor();
assert.equal(window.__V137Pause.isFriendlyQuick(), true, 'friendly quick match is allowed');
window.App = appFor({ comp:'مباراة كأس', matchMode:'cup' });
assert.equal(window.__V137Pause.isFriendlyQuick(), false, 'cup mode is blocked');
window.App = appFor({ comp:'ماتش ودي', appMode:'coach', matchMode:'coach' });
assert.equal(window.__V137Pause.isFriendlyQuick(), false, 'coach mode is blocked even if comp label is misleading');
window.App = appFor({ comp:'ماتش ودي', appMode:'career', matchMode:'career', career:true });
assert.equal(window.__V137Pause.isFriendlyQuick(), false, 'career / legend path is blocked');
window.MNTrain = { state:{ on:true } };
window.App = appFor({ comp:'ماتش ودي' });
assert.equal(window.__V137Pause.isFriendlyQuick(), false, 'training flag blocks side selection');
window.MNTrain.state.on = false;
window.App = appFor({ comp:'ماتش ودي', quick:false });
assert.equal(window.__V137Pause.isFriendlyQuick(), true, 'explicit quick mode and friendly comp label are sufficient even if legacy quick boolean is false');
window.App = appFor({ comp:'ودية تجريبية', matchMode:'quick', appMode:'quick' });
assert.equal(window.__V137Pause.isFriendlyQuick(), true, 'friendly Arabic label variant is allowed');

console.log('V137 mode-guard runtime tests passed: friendly quick matches only; cup, coach, career/legend and training are blocked.');
