import { Template, Submission, MergedResult } from '../types';

const KEYS = {
  TEMPLATES: 'app_templates',
  SUBMISSIONS: 'app_submissions',
  RESULTS: 'app_merged_results'
};

// Templates
export const getTemplates = (): Template[] => {
  const data = localStorage.getItem(KEYS.TEMPLATES);
  return data ? JSON.parse(data) : [];
};

export const saveTemplate = (template: Template): void => {
  const current = getTemplates();
  localStorage.setItem(KEYS.TEMPLATES, JSON.stringify([...current, template]));
};

export const deleteTemplate = (id: string): void => {
  const current = getTemplates();
  localStorage.setItem(KEYS.TEMPLATES, JSON.stringify(current.filter(t => t.id !== id)));
};

// Submissions
export const getSubmissions = (): Submission[] => {
  const data = localStorage.getItem(KEYS.SUBMISSIONS);
  return data ? JSON.parse(data) : [];
};

export const getSubmissionsByTemplateId = (templateId: string): Submission[] => {
  return getSubmissions().filter(s => s.templateId === templateId);
};

export const saveSubmission = (submission: Submission): void => {
  const current = getSubmissions();
  // Simple upsert logic could go here, but we will just append for now
  localStorage.setItem(KEYS.SUBMISSIONS, JSON.stringify([...current, submission]));
};

// Merged Results
export const saveMergedResult = (result: MergedResult): void => {
  const current = getAllMergedResults();
  const filtered = current.filter(r => r.templateId !== result.templateId); // Replace old merge
  localStorage.setItem(KEYS.RESULTS, JSON.stringify([...filtered, result]));
};

export const getMergedResult = (templateId: string): MergedResult | undefined => {
  const data = localStorage.getItem(KEYS.RESULTS);
  if (!data) return undefined;
  const results: MergedResult[] = JSON.parse(data);
  return results.find(r => r.templateId === templateId);
};

const getAllMergedResults = (): MergedResult[] => {
  const data = localStorage.getItem(KEYS.RESULTS);
  return data ? JSON.parse(data) : [];
};