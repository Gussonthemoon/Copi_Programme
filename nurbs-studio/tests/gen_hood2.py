import math, sys
# Hood v2, the way a surfacing modeller builds it: few control points, two clean patches.
#  - centre panel (raised "power dome"), y = 0 .. crease, mirrored live about y = 0
#  - side panel, crease .. fender edge, following the centre panel in G1 along the crease (a soft style line)
# Sections are control-point curves (Curve) lofted in "loose" style, so nothing is forced through points: no ripples.
def sstep(a, b, x):
    t = min(1, max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t)
# stations from the windscreen (rear) to the front edge: x, half width, crease y, centre height, dome height
ST = [(0.62, .74, .25, .085, .042),
      (0.22, .73, .265, .068, .040),
      (-0.20, .705, .285, .030, .024),
      (-0.48, .675, .30, -.012, .003),
      (-0.58, .655, .305, -.075, 0.0)]   # front edge, rolled down
def base(zc, w, y, front):
    s = y / w
    z = zc - 0.05 * s * s - 0.07 * max(0, (s - 0.78) / 0.22) ** 2
    return z
def xat(x0, w, y, i):
    # the front edge is an arc in plan: its sides sit further back
    return x0 + (0.085 if i == len(ST) - 1 else 0.07 if i == len(ST) - 2 else 0) * (y / w) ** 2
f = lambda q: ','.join(f'{v:.4f}' for v in q)
centre, side = [], []
for i, (x0, w, yc, zc, h) in enumerate(ST):
    cy = [0, yc / 3, 2 * yc / 3, yc]
    centre.append([(xat(x0, w, y, i), y, base(zc, w, y, 0)) for y in cy])
    ze = base(zc, w, yc, 0)
    sy = [yc, yc + 0.045, yc + 0.09] + [yc + 0.09 + (w - yc - 0.09) * f for f in (0.3, 0.62, 0.86)] + [w]  # evenly spread
    pts = []
    for k, y in enumerate(sy):
        z = base(zc, w, y, 0) - h * sstep(yc, yc + 0.06, y) - (0.002 if k == 2 else 0)
        if k == 1: z = ze + (ze - centre[-1][2][2]) * 0.045 / (yc / 3)  # carries on the centre slope (G1 fixes it exactly)
        pts.append((xat(x0, w, y, i), y, z))
    side.append(pts)
L = ['# Capot (méthode « surfaceur ») : peu de points de contrôle, deux surfaces propres', 'New', '4View']
L += ['# 1. Panneau central (le bossage) : 5 sections de 4 points de contrôle, de l’arrière vers le bord avant']
for c in centre: L += ['Curve'] + [f(q) for q in c] + ['Enter']
L += ['ZoomExtents', '# Lissage lâche : les sections servent de points de contrôle, la surface reste tendue',
      'SelCrv', 'Loft', 'Set loftMode loose', 'OK', 'SelLast', 'Symmetry',
      '# La symétrie live garde le milieu sans pli (bord vert au plan y = 0)', 'SelCrv', 'Hide']
L += ['# 2. Panneau latéral : du bossage jusqu’à l’aile, 7 points par section']
for c in side: L += ['Curve'] + [f(q) for q in c] + ['Enter']
L += ['SelCrv', 'Loft', 'Set loftMode loose', 'OK', 'SelLast', 'Symmetry', 'SelCrv', 'Hide']
mid = 2
yc = ST[mid][2]; zc = ST[mid][3]; w = ST[mid][1]; x0 = ST[mid][0]
ze = base(zc, w, yc, 0)
L += ['# 3. Raccorder : le panneau latéral suit le bossage en G1 le long de l’arête de style (raccord maintenu)', 'SelNone', 'Raccorder',
      f((x0, yc + 0.03, ze - 0.004)), f((x0, yc - 0.03, ze + 0.001)), 'G1',
      '# Bord jaune = G1 voulu : la ligne de style accroche la lumière, sans cassure']
L += ['# 4. Apprêt gris mat, comme la pièce de la photo (Propriétés)', 'SelSrf', 'Set pCol #8a9096', 'Set pMat matte', 'Set pRcol #7a8086', 'SelNone',
      '# 5. Contrôle : Perspective, zébrures', 'Perspective', 'ZoomExtents', 'Zebra', '# Zébrures : bandes continues = surfaces sans ondulation', 'Wait 2500', 'ZebraOff', 'Rendered', '# Rendu', 'Wait 300']
open(sys.argv[1] if len(sys.argv) > 1 else 'hood2.txt', 'w').write('\n'.join(L) + '\n'); print(len(L))
