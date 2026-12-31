// The highest tier uses the measured headroom for a single useful dynamic
// shadow pass, never two. Rain/reflections do not alter gameplay visibility.
export function cinematicLightingPolicy({high=false,torch=false,outside=false}={}){
 if(!high)return {torchShadow:false,moonShadow:false,environment:outside?.045:.032};
 return {torchShadow:Boolean(torch),moonShadow:!torch&&Boolean(outside),environment:outside?.045:.032};
}
