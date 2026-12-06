import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import vm from 'node:vm';
import ts from 'typescript';
const anchors=JSON.parse(fs.readFileSync(new URL('../src/data/thachTinhCocAnchors.json',import.meta.url)));
const source=fs.readFileSync(new URL('../src/data/battleFormation.ts',import.meta.url),'utf8');
const code=ts.transpileModule(source,{compilerOptions:{module:ts.ModuleKind.CommonJS,esModuleInterop:true}}).outputText;
const exports={}; vm.runInNewContext(code,{exports,require:()=>anchors,Set,Error});
const { BATTLE_POSITIONS,createBattleFormation,assignBattlePosition,swapBattlePositions }=exports;
const ally=(i)=>({unitId:`ally-${i}`,isEnemy:false,gridIndex:i});
test('Exactly twelve distinct projected positions: 2 front and 4 back on each team',()=>{
 assert.equal(new Set(BATTLE_POSITIONS.map(p=>p.id)).size,12);
 for(const side of ['player','enemy']){
  const ps=BATTLE_POSITIONS.filter(p=>p.side===side);
  assert.equal(ps.length,6);assert.equal(ps.filter(p=>p.row==='front').length,2);
  assert.equal(ps.filter(p=>p.row==='back').length,4);
  for(const p of ps){assert.equal(p.groundAnchor.world[2],0);assert.ok(p.groundAnchor.x>10&&p.groundAnchor.x<90);}
 }
 assert.ok(anchors.camera.angleToGround>=35&&anchors.camera.angleToGround<=45);
});
test('Empty slots stay empty and all six real members fit without wrapping',()=>{
 assert.equal(createBattleFormation([]).filter(p=>p.occupied).length,0);
 assert.equal(createBattleFormation([ally(0)]).filter(p=>!p.occupied).length,11);
 assert.equal(createBattleFormation(Array.from({length:6},(_,i)=>ally(i))).filter(p=>p.occupied).length,6);
 assert.throws(()=>createBattleFormation([ally(6)]));
 assert.throws(()=>createBattleFormation([ally(0),{...ally(1),gridIndex:0}]));
});
test('Assign, move, replace and clear are immutable and prevent duplicates',()=>{
 const a=createBattleFormation([ally(0)]),b=assignBattlePosition(a,'P6',ally(0));
 assert.equal(a[0].unitId,'ally-0');assert.equal(b[0].unitId,null);assert.equal(b[5].unitId,'ally-0');
 const c=assignBattlePosition(b,'P6',ally(2));assert.equal(c[5].unitId,'ally-2');
 assert.equal(assignBattlePosition(c,'P6',null)[5].occupied,false);
 assert.throws(()=>assignBattlePosition(c,'E1',ally(0)));
});
test('Swap moves an occupied unit to an empty row without changing anchor definitions',()=>{
 const a=createBattleFormation([ally(0)]),b=swapBattlePositions(a,'P1','P6');
 assert.equal(b[5].unitId,'ally-0');assert.equal(b[0].unitId,null);
 assert.equal(b[5].groundAnchor,a[5].groundAnchor);assert.throws(()=>swapBattlePositions(a,'P1','E1'));
});
test('Near rows project below far rows and facing is never inferred by mirroring',()=>{
 const players=BATTLE_POSITIONS.filter(p=>p.side==='player'),enemies=BATTLE_POSITIONS.filter(p=>p.side==='enemy');
 assert.ok(Math.min(...players.map(p=>p.groundAnchor.y))>Math.max(...enemies.map(p=>p.groundAnchor.y)));
 assert.ok(players.every(p=>p.facing==='back'));assert.ok(enemies.every(p=>p.facing==='front'));
});
