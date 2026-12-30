window.measureValley = (capture = false) => {
  if (!isTouchDevice) throw Error("Touch profile required");
  const results = [];
  for (const [view, x, z, dx, dz, dy] of [
    ["trail", 0, 11, 0, -12, -1],
    ["forest", 216, 34, 4, -12, -1],
    ["village", village.x, village.z + 12, 0, -12, 0],
    ["tower", tower.x, tower.z, 0, 12, -4],
    ["cave", -18, 485.8, -12, 0, 0],
  ]) {
    const y = floorAt(x, z) + 1.68;
    camera.position.set(x, y, z);
    camera.lookAt(x + dx, y + dy, z + dz);
    window.renderOnce();
    const { triangles, calls } = renderer.info.render;
    results.push({
      view,
      triangles,
      calls,
      image: capture ? renderer.domElement.toDataURL("image/jpeg", 0.92) : null,
    });
  }
  return results;
};
