import test from 'node:test';
import assert from 'node:assert/strict';
import {showRecoveryPanel,hideRecoveryPanel} from './recovery-panel.js';
function fixture(){
  const nodes=Object.fromEntries(['#recovery-title','#recovery-detail','#recovery-retry','#recovery-acknowledge'].map(id=>[id,{hidden:false,textContent:'',focus(){this.focused=true;}}]));
  const panel={hidden:true,querySelector:id=>nodes[id]},intro={inert:false},pause={inert:true};
  panel.parentElement={children:[intro,pause,panel]};
  return {root:{querySelector:()=>panel},panel,intro,pause,nodes};
}
test('recovery panel disables background inputs and restores previous inert states after acknowledgement',()=>{
  const {root,panel,intro,pause,nodes}=fixture();
  showRecoveryPanel('lost',{root,reload:()=>{}});
  assert.equal(panel.hidden,false);
  assert.equal(intro.inert,true);
  assert.equal(pause.inert,true);
  assert.equal(nodes['#recovery-acknowledge'].hidden,true);
  showRecoveryPanel('restored',{root,onAcknowledge:()=>{}});
  assert.equal(nodes['#recovery-acknowledge'].hidden,false);
  hideRecoveryPanel(root);
  assert.equal(panel.hidden,true);
  assert.equal(intro.inert,false);
  assert.equal(pause.inert,true);
});
