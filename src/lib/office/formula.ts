// A small, safe spreadsheet evaluator: numbers, + - * /, ( ), cell refs (A1), ranges (A1:B3) and
// SUM, AVERAGE, MIN, MAX, COUNT. No eval; anything unknown is "#ERR".
export type Cells = Record<string, string>;

export const colName = (n: number) => {
  let s = "";
  for (n += 1; n > 0; n = Math.floor((n - 1) / 26)) s = String.fromCharCode(65 + ((n - 1) % 26)) + s;
  return s;
};
const colIndex = (s: string) => [...s].reduce((n, c) => n * 26 + c.charCodeAt(0) - 64, 0) - 1;

type Tok = { t: "num"; v: number } | { t: "ref"; v: string } | { t: "fn"; v: string } | { t: "op"; v: string };

const tokenize = (src: string): Tok[] => {
  const out: Tok[] = [];
  const re = /\s*(?:(\d+(?:\.\d+)?)|([A-Za-z]+\d+(?::[A-Za-z]+\d+)?)|([A-Za-z]+)(?=\()|([-+*/(),]))/gy;
  let m: RegExpExecArray | null;
  let end = 0;
  while ((m = re.exec(src))) {
    end = re.lastIndex;
    if (m[1]) out.push({ t: "num", v: Number(m[1]) });
    else if (m[2]) out.push({ t: "ref", v: m[2].toUpperCase() });
    else if (m[3]) out.push({ t: "fn", v: m[3].toUpperCase() });
    else out.push({ t: "op", v: m[4] });
  }
  if (src.slice(end).trim()) throw new Error("bad");
  return out;
};

export const evaluate = (cells: Cells, id: string, seen = new Set<string>()): number | string => {
  const raw = (cells[id] ?? "").trim();
  if (!raw.startsWith("=")) return raw === "" ? "" : Number.isFinite(Number(raw)) ? Number(raw) : raw;
  if (seen.has(id)) return "#LOOP";
  const path = new Set(seen).add(id);
  const num = (ref: string): number => {
    const v = evaluate(cells, ref, path);
    if (typeof v === "string" && v.startsWith("#")) throw new Error(v);
    return typeof v === "number" ? v : 0;
  };
  const expand = (ref: string): string[] => {
    if (!ref.includes(":")) return [ref];
    const [a, b] = ref.split(":").map((x) => /([A-Z]+)(\d+)/.exec(x)!);
    const ids: string[] = [];
    for (let r = Math.min(+a[2], +b[2]); r <= Math.max(+a[2], +b[2]); r++)
      for (let c = Math.min(colIndex(a[1]), colIndex(b[1])); c <= Math.max(colIndex(a[1]), colIndex(b[1])); c++)
        ids.push(colName(c) + r);
    return ids.slice(0, 5000);
  };
  try {
    const toks = tokenize(raw.slice(1));
    let i = 0;
    const peek = () => toks[i];
    const eat = (op: string) => {
      if (peek()?.t === "op" && peek().v === op) return (i++, true);
      return false;
    };
    const expr = (): number => {
      let x = term();
      for (;;) {
        if (eat("+")) x += term();
        else if (eat("-")) x -= term();
        else return x;
      }
    };
    const term = (): number => {
      let x = unary();
      for (;;) {
        if (eat("*")) x *= unary();
        else if (eat("/")) {
          const d = unary();
          if (d === 0) throw new Error("#DIV");
          x /= d;
        } else return x;
      }
    };
    const unary = (): number => (eat("-") ? -unary() : atom());
    const atom = (): number => {
      const k = toks[i++];
      if (!k) throw new Error("bad");
      if (k.t === "num") return k.v;
      if (k.t === "ref") return num(k.v);
      if (k.t === "op" && k.v === "(") {
        const x = expr();
        if (!eat(")")) throw new Error("bad");
        return x;
      }
      if (k.t === "fn") {
        if (!eat("(")) throw new Error("bad");
        const vals: number[] = [];
        do {
          const nx = peek();
          if (nx?.t === "ref") {
            i++;
            for (const r of expand(nx.v)) {
              const c = evaluate(cells, r, path);
              if (typeof c === "number") vals.push(c);
              else if (typeof c === "string" && c.startsWith("#")) throw new Error(c);
            }
          } else vals.push(expr());
        } while (eat(","));
        if (!eat(")")) throw new Error("bad");
        const sum = vals.reduce((a, b) => a + b, 0);
        switch (k.v) {
          case "SUM": return sum;
          case "AVERAGE": return vals.length ? sum / vals.length : 0;
          case "MIN": return vals.length ? Math.min(...vals) : 0;
          case "MAX": return vals.length ? Math.max(...vals) : 0;
          case "COUNT": return vals.length;
        }
      }
      throw new Error("bad");
    };
    const result = expr();
    if (i < toks.length) throw new Error("bad");
    return Math.round(result * 1e10) / 1e10;
  } catch (e) {
    const m = e instanceof Error ? e.message : "";
    return m.startsWith("#") ? m : "#ERR";
  }
};
