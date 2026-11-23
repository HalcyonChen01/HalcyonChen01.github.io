// Integrate the paper's tangent along its length, preserving its arc length.
// As the sheet lifts, the curl winds tighter and travels toward the binding.
const clamp = x => Math.max(0, Math.min(1, x));
const smooth = (a, b, x) => { const t = clamp((x-a)/(b-a)); return t*t*(3-2*t); };

export function writePaperShape(out, base, nx, ny, height, progress, dragCurl = 0, corner = 1) {
 const p = clamp(progress);
 const hinge = 1.85 * smooth(.14, 1, p);
 const envelope = smooth(.025,.94,p);
 const bendStart = .9 * (1-smooth(.04,.97,p));
 const bendAmount = 20 * envelope;
 const ds = height / ny;
 for (let col=0; col<=nx; col++) {
  const u = col/nx;
  const cornerWeight = corner >= 0 ? u : 1-u;
  const start = Math.max(0,bendStart-.08*envelope*(cornerWeight-.5));
  let y=0, z=0;
  for (let row=0; row<=ny; row++) {
   if (row) {
    const t=(row-.5)/ny;
    const bend=Math.max(0,(t-start)/(1-start));
    const natural=.15*(1-envelope)*smooth(.78, 1, t);
    const cornerLift=dragCurl*Math.pow(t, 4)*(.3+.7*cornerWeight);
    const angle=hinge+bendAmount*bend*(1+.22*bend)+natural+cornerLift;
    y-=ds*Math.cos(angle);
    z+=ds*Math.sin(angle);
   }
   const k=(row*(nx+1)+col)*3;
   out[k]=base[k]; out[k+1]=y; out[k+2]=z;
  }
 }
}
