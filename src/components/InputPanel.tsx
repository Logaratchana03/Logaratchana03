import { useState } from 'react';
import { Play, Sparkles } from 'lucide-react';
import { JURISDICTIONS, FRAMEWORKS } from '@/lib/corpus';
import { ALL_ACTIVITIES, INDUSTRIES, DEMO_INPUT } from '@/lib/demo';
import type { AnalysisInput } from '@/lib/types';
import { Card, SectionTitle } from './ui';

interface Props {
  onRun: (input: AnalysisInput) => void;
  running: boolean;
}

export function InputPanel({ onRun, running }: Props) {
  const [input, setInput] = useState<AnalysisInput>({ ...DEMO_INPUT });

  const toggle = (key: 'jurisdictions' | 'frameworks' | 'activities', value: string) => {
    setInput((prev) => {
      const list = prev[key];
      return {
        ...prev,
        [key]: list.includes(value) ? list.filter((v) => v !== value) : [...list, value],
      };
    });
  };

  const valid = input.productName.trim() && input.jurisdictions.length >= 2 && input.frameworks.length >= 2;

  return (
    <Card className="p-5">
      <SectionTitle
        icon={<Sparkles size={18} />}
        title="Analysis Input"
        subtitle="Describe the product, choose jurisdictions and frameworks, then launch the seven-agent pipeline."
      />

      <div className="mt-4 grid gap-4">
        <div>
          <label className="text-xs font-medium text-slate-300">Product / business feature</label>
          <input
            value={input.productName}
            onChange={(e) => setInput((p) => ({ ...p, productName: e.target.value }))}
            className="mt-1.5 w-full rounded-lg border border-slate-700 bg-ink-900 px-3 py-2 text-sm text-slate-100 outline-none focus:border-lex-500"
            placeholder="e.g. Cloud customer analytics platform"
          />
        </div>

        <div>
          <label className="text-xs font-medium text-slate-300">Feature description</label>
          <textarea
            value={input.feature}
            onChange={(e) => setInput((p) => ({ ...p, feature: e.target.value }))}
            rows={2}
            className="mt-1.5 w-full rounded-lg border border-slate-700 bg-ink-900 px-3 py-2 text-sm text-slate-100 outline-none focus:border-lex-500"
            placeholder="What does this feature do?"
          />
        </div>

        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <div>
            <label className="text-xs font-medium text-slate-300">Industry</label>
            <select
              value={input.industry}
              onChange={(e) => setInput((p) => ({ ...p, industry: e.target.value }))}
              className="mt-1.5 w-full rounded-lg border border-slate-700 bg-ink-900 px-3 py-2 text-sm text-slate-100 outline-none focus:border-lex-500"
            >
              {INDUSTRIES.map((i) => (
                <option key={i} value={i}>{i}</option>
              ))}
            </select>
          </div>
          <div>
            <label className="text-xs font-medium text-slate-300">Data processing activities</label>
            <div className="mt-1.5 flex flex-wrap gap-1.5">
              {ALL_ACTIVITIES.map((a) => (
                <button
                  key={a.id}
                  onClick={() => toggle('activities', a.id)}
                  className={`rounded-full border px-2.5 py-1 text-[11px] transition-colors ${
                    input.activities.includes(a.id)
                      ? 'border-lex-500 bg-lex-500/15 text-lex-300'
                      : 'border-slate-700 text-slate-400 hover:border-slate-600'
                  }`}
                >
                  {a.label}
                </button>
              ))}
            </div>
          </div>
        </div>

        <div>
          <label className="text-xs font-medium text-slate-300">
            Jurisdictions <span className="text-slate-500">(pick at least 2)</span>
          </label>
          <div className="mt-1.5 grid grid-cols-2 gap-1.5 sm:grid-cols-4">
            {JURISDICTIONS.map((j) => (
              <button
                key={j.id}
                onClick={() => toggle('jurisdictions', j.id)}
                className={`rounded-lg border px-2.5 py-1.5 text-left text-xs transition-colors ${
                  input.jurisdictions.includes(j.id)
                    ? 'border-lex-500 bg-lex-500/15 text-lex-300'
                    : 'border-slate-700 text-slate-400 hover:border-slate-600'
                }`}
              >
                <span className="mr-1.5">{j.flag}</span>{j.name}
              </button>
            ))}
          </div>
        </div>

        <div>
          <label className="text-xs font-medium text-slate-300">
            Applicable regulatory frameworks <span className="text-slate-500">(pick at least 2)</span>
          </label>
          <div className="mt-1.5 flex flex-wrap gap-1.5">
            {FRAMEWORKS.map((f) => (
              <button
                key={f.id}
                onClick={() => toggle('frameworks', f.id)}
                className={`rounded-full border px-2.5 py-1 text-[11px] transition-colors ${
                  input.frameworks.includes(f.id)
                    ? 'border-gold-400 bg-gold-400/10 text-gold-300'
                    : 'border-slate-700 text-slate-400 hover:border-slate-600'
                }`}
              >
                {f.short}
              </button>
            ))}
          </div>
        </div>
      </div>

      <div className="mt-5 flex flex-wrap items-center gap-3">
        <button
          disabled={running || !valid}
          onClick={() => onRun(input)}
          className="inline-flex items-center gap-2 rounded-lg bg-lex-500 px-4 py-2 text-sm font-semibold text-ink-950 shadow-glow transition hover:bg-lex-400 disabled:cursor-not-allowed disabled:opacity-40"
        >
          <Play size={15} />
          {running ? 'Agents working…' : 'Run analysis'}
        </button>
        <button
          onClick={() => setInput({ ...DEMO_INPUT })}
          className="rounded-lg border border-slate-700 px-3 py-2 text-xs text-slate-400 transition hover:border-slate-600 hover:text-slate-300"
        >
          Reset to demo scenario
        </button>
        {!valid && (
          <span className="text-xs text-slate-500">Select at least 2 jurisdictions and 2 frameworks to run.</span>
        )}
      </div>
    </Card>
  );
}
