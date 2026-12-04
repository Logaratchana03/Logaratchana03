import { supabase } from './supabaseClient';
import type { AnalysisInput, AnalysisResult, StoredAnalysis } from './types';

function titleFor(input: AnalysisInput): string {
  return `${input.productName} — ${input.jurisdictions.length} jurisdictions`;
}

export async function saveAnalysis(input: AnalysisInput, result: AnalysisResult): Promise<StoredAnalysis> {
  const title = titleFor(input);
  const { data, error } = await supabase
    .from('analyses')
    .insert({ title, input, result })
    .select()
    .maybeSingle();
  if (error) throw error;
  return data as StoredAnalysis;
}

export async function listAnalyses(): Promise<StoredAnalysis[]> {
  const { data, error } = await supabase
    .from('analyses')
    .select('id, title, input, result, created_at')
    .order('created_at', { ascending: false })
    .limit(25);
  if (error) throw error;
  return (data ?? []) as StoredAnalysis[];
}

export async function deleteAnalysis(id: string): Promise<void> {
  const { error } = await supabase.from('analyses').delete().eq('id', id);
  if (error) throw error;
}
