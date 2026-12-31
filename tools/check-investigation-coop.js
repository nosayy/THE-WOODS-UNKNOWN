// Exposed solely by the local two-context investigation harness.
window.netInvestigationPlace=(id)=>{
 const site=investigationPositions.find(row=>row.id===id);
 if(!site)throw Error("Unknown investigation "+id);
 const p=site.approach;
 if(!onDeck(tower,p.x,p.z)&&isBlocked(p.x,p.z))throw Error("Blocked investigation "+id);
 camera.position.set(p.x,floorAt(p.x,p.z)+PLAYER_EYE_HEIGHT,p.z);
 camera.rotation.set(0,0,0,"YXZ");hasPreviousSnapshotPosition=false;
 return camera.position.toArray();
};
window.netInvestigationAttempt=id=>commitSharedWorldChange("pickup_collected",id);
window.netInvestigationFacts=()=>({
 selected:interactionSystem.update(camera.position,true)?.id??null,
 records:evidenceArchive.getSnapshot().discoveredEvidence.filter(id=>INVESTIGATION_IDS.includes(id)),
 visible:Object.fromEntries([...investigationArt].map(([id,node])=>[id,node.visible])),
 filed:getCampaignUnlockedAreas().includes(INVESTIGATION_FILED),
 endingDetail:journalParagraphs[2].hidden?null:journalParagraphs[2].textContent,
 post:postEndingArchive(getCampaignUnlockedAreas()).map(e=>e.title),
});
