import test from 'node:test';
import assert from 'node:assert/strict';
import {existsSync} from 'node:fs';
import {scenes} from '../scenes.js';
import {categories, baseRules, conflicts, finalRules, matchingCells, reviewQueue} from '../policy.js';

const makeRules = choice => baseRules(Object.fromEntries(categories.map(c => [c.key, choice])));
const visits = n => scenes.map(scene => ({marks: [], answers: Object.fromEntries(scene.cues.map(c => [c.cell, n]))}));

test('Five independent pairs encode four settings each', () => {
  for (const [id, presence, detail] of [['neither',false,false],['detail_only',false,true],['presence_only',true,false],['both',true,true]]) {
    const rules = makeRules(id);
    for (const c of categories) {
      assert.equal(rules[c.key+'-presence'],presence);
      assert.equal(rules[c.key+'-detail'],detail);
    }
  }
  assert.throws(() => baseRules({}));
});

test('Six scenes cover all ten cells across 18 cues in 19 regions', () => {
  const cues = scenes.flatMap(s=>s.cues);
  const masks = cues.flatMap(c=>c.masks);
  assert.equal(scenes.length,6);
  assert.equal(cues.length,18);
  assert.equal(masks.length,19);
  assert.equal(cues.filter(c=>c.masks.length===2).length,1);
  assert.deepEqual(new Set(cues.map(c=>c.cell)),new Set(Object.keys(makeRules('both'))));
  const images = [...scenes, ...masks].map(i=>i.src).concat(Object.keys(makeRules('both')).map(k=>'assets/examples/'+k+'.webp'));
  assert.equal(new Set(images).size,35);
  for (const file of images) assert.ok(existsSync(new URL('../'+file,import.meta.url)));
});

test('A first-look hit skips the cue, an unmatched point does not', () => {
  const first = scenes[0].cues[0];
  const v = visits(2);
  v[0].marks.push({cell:undefined});
  assert.equal(reviewQueue(scenes[0],v[0].marks).length,3);
  v[0].marks.push({cell:first.cell});
  delete v[0].answers[first.cell];
  assert.equal(reviewQueue(scenes[0],v[0].marks).length,2);
  assert.deepEqual(conflicts(makeRules('neither'),scenes,v).map(x=>x.cell),[first.cell]);
  const options = [{area:0.5,cell:'a'},{area:0.1,cell:'b'}];
  assert.deepEqual(matchingCells(options),['b']);
  assert.deepEqual(matchingCells([...options,{area:0.1,cell:'c'}]),['b','c']);
});

test('Missing answers cannot silently suppress reminders', () => {
  const v=visits(1);
  delete v[0].answers[scenes[0].cues[0].cell];
  assert.throws(()=>conflicts(makeRules('both'),scenes,v));
});

test('Repeated mismatches are grouped and revisions change only the chosen cells', () => {
  const base = makeRules('neither');
  const all = conflicts(base,scenes,visits(1));
  assert.equal(all.length,10);
  assert.equal(all.reduce((n,c)=>n+c.examples.length,0),18);
  assert.equal(conflicts(makeRules('both'),scenes,visits(2)).length,10);
  for (const n of [0,1]) assert.equal(conflicts(makeRules('both'),scenes,visits(n)).length,0);
  assert.equal(conflicts(base,scenes,visits(2)).length,0);
  assert.throws(()=>finalRules(base,all,{}));
  const revised = finalRules(base,all,{...base,'children-detail':true});
  assert.deepEqual(Object.keys(revised).filter(k=>revised[k]),['children-detail']);
  assert.equal(base['children-detail'],false);
});
