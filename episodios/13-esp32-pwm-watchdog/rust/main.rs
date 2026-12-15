#[derive(Clone, Copy, Default)]
struct Sample { seq: u32, q: f64, w: f64 }
#[derive(Default)]
struct Gate { last: Sample, received: i32 }

impl Gate {
    fn accept(&mut self, t: i32, s: Sample) -> bool {
        if t < self.received || s.seq <= self.last.seq || !s.q.is_finite()
            || !s.w.is_finite() || s.q.abs() > 3.2 || s.w.abs() > 20.0 {
            return false;
        }
        self.last = s;
        self.received = t;
        true
    }
    fn output(&self, t: i32) -> (&'static str, f64, u32) {
        if self.last.seq == 0 { return ("espera", 0.0, 0); }
        if t < self.received || t-self.received >= 80 { return ("vencido",0.0,0); }
        let s = self.last;
        let torque = (-2.2*s.q - 0.15*s.w + 0.44145*s.q.cos()).clamp(-0.6,0.6);
        ("ativo", torque, (1023.0*torque.abs()/0.6).round() as u32)
    }
}
fn main() {
    let mut g = Gate::default();
    println!("ms,entrada,seq_aceita,estado,torque_nm,duty");
    for t in (0..=420).step_by(10) {
        let event = match t {
            20..=100 => Some(Sample{seq:(t/10-1) as u32,q:0.10,w:0.20}),
            130 => Some(Sample{seq:9,q:-0.50,w:0.0}),
            200 => Some(Sample{seq:10,q:f64::NAN,w:0.0}),
            260 => Some(Sample{seq:11,q:0.25,w:0.20}),
            290 => Some(Sample{seq:12,q:-0.50,w:0.0}),
            _ => None,
        };
        let label = match event {
            None => "-",
            Some(s) => if g.accept(t,s) { "aceito" } else { "rejeitado" },
        };
        let (st,u,d) = g.output(t);
        println!("{t},{label},{},{st},{u:.6},{d}",g.last.seq);
    }
}
