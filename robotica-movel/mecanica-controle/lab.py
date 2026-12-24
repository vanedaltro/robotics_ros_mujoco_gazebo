for i in (1, 2):
    nf = 30*(.2*i)/.6
    nt = 30-nf
    print(f"normal,{i},{nf:.6f},{nt:.6f},{.5*nt:.6f}")
for f in (4, 8):
    print(f"tracao,{f},{int(f <= .5*12)}")
for mu in (.50, .25):
    limite = mu * 12
    print(f"mesmo_pedido,{mu:.2f},4,{limite:.6f},{int(4 <= limite)}")
x = v = 0.0
for n in (1, 2):
    x += .1*v
    v += .1*(1-.5*v)
    print(f"euler,{n},{x:.6f},{v:.6f}")
for mode in range(5):
    x = v = z = 0.0
    sat = last = 0
    for n in range(2000):
        ref = 3 if n < 200 else 1
        e = ref-v
        raw = (.1, .1*e, .1*e+.05*ref, .1*e+z, .1*e+z)[mode]
        sat += abs(raw) > .100000000001
        u = max(-.1, min(.1, raw))
        if mode == 3 or (mode == 4 and (raw == u or (raw-u)*e < 0)):
            z += .05*.01*e
        x += .01*v
        v += .01*(10*u-.5*v)
        if n >= 200 and abs(v-1) > .02:
            last = n+1
    print(f"controle,{mode},{x:.6f},{v:.6f},{sat},{last}")
