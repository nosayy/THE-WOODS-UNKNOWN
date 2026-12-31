import test from 'node:test';
import assert from 'node:assert/strict';
import {naturalWeatherSurface,wetSurfaceResponse} from './natural-surface-wetness.js';
test('only exposed natural stone, bark and weathered structural wood receive visual rain sheen',()=>{
 for(const category of ['stone','bark','root','timber','deck'])assert.ok(naturalWeatherSurface(category),category);
 for(const category of ['cloth','old-furniture','medical','lamp','metal','paper'])assert.equal(naturalWeatherSurface(category),false,category);
});
test('weathered natural surfaces darken softly and remain rough rather than becoming polished plastic',()=>{
 assert.deepEqual(wetSurfaceResponse('stone',0),{roughness:.92,darken:1});
 assert.deepEqual(wetSurfaceResponse('cloth',1),{roughness:.92,darken:1});
 const rock=wetSurfaceResponse('stone',1);assert.ok(rock.roughness>=.52&&rock.roughness<=.67);assert.ok(rock.darken>=.73&&rock.darken<1);
 assert.ok(wetSurfaceResponse('bark',1).roughness>.62);
});
