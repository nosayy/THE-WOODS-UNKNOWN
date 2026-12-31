// Fabric is elliptical and irregular: folds run obliquely rather than forming
// concentric plastic rings. Units follow the existing metre-scale player model.
export function sleeveSection(t,angle) {
  const x=Math.max(0,Math.min(1,t));
  const radius=.073-.026*x;
  const compression=Math.exp(-(((x-.83)/.18)**2));
  const twist=angle+2.3*x;
  const folds=.0034*Math.sin(24*x+1.6*Math.cos(twist))*(.5+.5*compression)
    +.004*compression*Math.sin(55*x+2.2*Math.cos(angle-.7))
    +.0026*Math.cos(3*twist-9*x);
  const r=radius+folds;
  return [r*Math.cos(angle),x,r*.86*Math.sin(angle)];
}
