use std::f64::consts::PI;
use std::io::{self, BufRead, Write};

fn main() -> io::Result<()> {
    let mut out = io::BufWriter::new(io::stdout().lock());
    for line in io::stdin().lock().lines() {
        let line = line?;
        let fields: Vec<_> = line.split_whitespace().collect();
        if fields.is_empty() {
            continue;
        }
        assert_eq!(fields.len(), 6, "esperava seis campos");
        let val = |i: usize| fields[i].parse::<f64>().expect("número inválido");
        let q = val(0);
        let w = val(1);
        let reference = val(2);
        let action = val(3);
        let prev: i32 = fields[4].parse().expect("contador inválido");
        let step: i32 = fields[5].parse().expect("passo inválido");
        let e = q - reference;
        let dwell = if e.abs() <= PI / 90.0 && w.abs() <= 0.20 {
            prev + 1
        } else {
            0
        };
        let fail = q.abs() > PI / 3.0;
        let success = dwell >= 15 && !fail;
        let terminated = success || fail;
        let truncated = step >= 200 && !terminated;
        let r = -(e * e + 0.03 * w * w + 0.04 * action * action)
            + 2.0 * (success as u8 as f64) - 2.0 * (fail as u8 as f64);
        writeln!(out, "{r:.12} {dwell} {} {} {} {}", success as u8, fail as u8,
            terminated as u8, truncated as u8)?;
    }
    out.flush()
}
