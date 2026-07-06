"use client";

import { useEffect, useState } from "react";
import { FiCopy, FiCheck, FiDownload, FiRepeat } from "react-icons/fi";

interface Props { locale?: string; }
type Dir = "csv2json" | "json2csv";

function parseCsv(text: string): string[][] {
  const rows: string[][] = [];
  let row: string[] = [], field = "", inQuotes = false;
  for (let i = 0; i < text.length; i++) {
    const c = text[i];
    if (inQuotes) {
      if (c === '"') { if (text[i + 1] === '"') { field += '"'; i++; } else inQuotes = false; }
      else field += c;
    } else if (c === '"') inQuotes = true;
    else if (c === ",") { row.push(field); field = ""; }
    else if (c === "\n") { row.push(field); rows.push(row); row = []; field = ""; }
    else if (c === "\r") { /* skip */ }
    else field += c;
  }
  if (field.length > 0 || row.length > 0) { row.push(field); rows.push(row); }
  return rows.filter((r) => r.some((f) => f.trim() !== ""));
}

function csvToJson(text: string): string {
  const rows = parseCsv(text);
  if (rows.length === 0) return "[]";
  const headers = rows[0];
  const out = rows.slice(1).map((r) => {
    const obj: Record<string, string | number> = {};
    headers.forEach((h, i) => {
      const v = r[i] ?? "";
      const n = Number(v);
      obj[h] = v !== "" && !isNaN(n) ? n : v;
    });
    return obj;
  });
  return JSON.stringify(out, null, 2);
}

function jsonToCsv(text: string): string {
  const data = JSON.parse(text);
  const arr: Record<string, unknown>[] = Array.isArray(data) ? data : [data];
  if (arr.length === 0) return "";
  const headers = [...new Set(arr.flatMap((o) => Object.keys(o)))];
  const esc = (v: unknown) => {
    const s = v == null ? "" : typeof v === "object" ? JSON.stringify(v) : String(v);
    return /[",\n]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s;
  };
  return [headers.join(","), ...arr.map((o) => headers.map((h) => esc(o[h])).join(","))].join("\n");
}

export default function CsvJsonConverter({ locale = "es" }: Props) {
  const isEs = locale === "es";
  const [dir, setDir] = useState<Dir>("csv2json");
  const [input, setInput] = useState("");
  const [output, setOutput] = useState("");
  const [error, setError] = useState("");
  const [copied, setCopied] = useState(false);

  // Live conversion as you type or change direction.
  useEffect(() => {
    if (!input.trim()) { setOutput(""); setError(""); return; }
    try {
      setOutput(dir === "csv2json" ? csvToJson(input) : jsonToCsv(input));
      setError("");
    } catch (e) {
      setOutput("");
      setError(e instanceof Error ? e.message : "Error");
    }
  }, [input, dir]);

  const swap = () => { setDir((d) => (d === "csv2json" ? "json2csv" : "csv2json")); setInput(output); };

  const copy = async () => { await navigator.clipboard.writeText(output); setCopied(true); setTimeout(() => setCopied(false), 1500); };
  const download = () => {
    const ext = dir === "csv2json" ? "json" : "csv";
    const blob = new Blob([output], { type: "text/plain" });
    const a = document.createElement("a"); a.href = URL.createObjectURL(blob); a.download = `output.${ext}`; a.click(); URL.revokeObjectURL(a.href);
  };

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-center gap-2">
        <button onClick={() => setDir("csv2json")} className={`rounded-lg border px-3 py-1.5 text-sm font-medium ${dir === "csv2json" ? "border-primary/50 bg-primary/15 text-primary" : "border-border/30 bg-surface/40 text-text-muted"}`}>CSV → JSON</button>
        <button onClick={swap} title={isEs ? "Intercambiar" : "Swap"} className="rounded-lg border border-border/30 bg-surface/40 p-2 text-text-muted hover:text-primary"><FiRepeat /></button>
        <button onClick={() => setDir("json2csv")} className={`rounded-lg border px-3 py-1.5 text-sm font-medium ${dir === "json2csv" ? "border-primary/50 bg-primary/15 text-primary" : "border-border/30 bg-surface/40 text-text-muted"}`}>JSON → CSV</button>
      </div>
      <div className="grid gap-4 md:grid-cols-2">
        <div>
          <p className="mb-1.5 text-xs font-semibold uppercase tracking-wide text-text-muted/60">{dir === "csv2json" ? "CSV" : "JSON"}</p>
          <textarea value={input} onChange={(e) => setInput(e.target.value)} placeholder={dir === "csv2json" ? "name,age\nAna,30\nLuis,25" : '[{"name":"Ana","age":30}]'}
            className="h-64 w-full resize-none rounded-xl border border-border/30 bg-surface/60 p-3 font-mono text-xs text-text outline-none focus:border-primary/50" />
        </div>
        <div>
          <p className="mb-1.5 text-xs font-semibold uppercase tracking-wide text-text-muted/60">{dir === "csv2json" ? "JSON" : "CSV"}</p>
          <textarea value={output} readOnly placeholder={isEs ? "Resultado…" : "Result…"}
            className="h-64 w-full resize-none rounded-xl border border-border/30 bg-surface/40 p-3 font-mono text-xs text-text outline-none" />
        </div>
      </div>
      {error && <p className="text-xs text-red-400">{error}</p>}
      <div className="flex flex-wrap gap-3">
        {output && <>
          <button onClick={copy} className="flex items-center gap-1.5 rounded-xl border border-border/30 bg-surface/40 px-4 py-2.5 text-sm text-text-muted hover:text-text">{copied ? <FiCheck className="text-green-400" /> : <FiCopy />} {isEs ? "Copiar" : "Copy"}</button>
          <button onClick={download} className="flex items-center gap-1.5 rounded-xl border border-border/30 bg-surface/40 px-4 py-2.5 text-sm text-text-muted hover:text-text"><FiDownload /> {isEs ? "Descargar" : "Download"}</button>
        </>}
      </div>
    </div>
  );
}
