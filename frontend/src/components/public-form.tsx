'use client';
import GlassButton from './glass-button';
import { useState } from 'react';
import { Check, Copy } from 'lucide-react';
export default function PublicForm({ jobId, referenceId, enquiryType = 'General', jobs = [], successHeadingLevel = 3, successTitle = 'Thank you for reaching out.' }: { successTitle?: string; successHeadingLevel?: 2 | 3; jobId?: string; referenceId?: string; enquiryType?: string; jobs?: { id: string; title: string }[] }) {
  const SuccessHeading = successHeadingLevel === 2 ? 'h2' : 'h3';
  const application = Boolean(jobId || jobs.length); const [busy, setBusy] = useState(false); const [error, setError] = useState(''); const [success, setSuccess] = useState('');
  const [enquiryId, setEnquiryId] = useState('');
  const [copyState, setCopyState] = useState<'idle' | 'copied' | 'failed'>('idle');
  async function copyEnquiryId() {
    try {
      await navigator.clipboard.writeText(enquiryId);
      setCopyState('copied');
    } catch {
      setCopyState('failed');
    }
  }
  async function submit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault(); const form = event.currentTarget; const fields = new FormData(form); setBusy(true); setError('');
    const data: Record<string, string> = {};
    for (const key of ['fullName', 'email', 'mobileNumber', 'message', ...(application ? ['experience'] : ['companyName'])]) data[key] = String(fields.get(key) || '');
    async function send(url: string, init: RequestInit) { const response = await fetch(url, init); const result = await response.json(); if (!response.ok) throw new Error(result.error || 'Unable to submit.'); return result; }
    try {
      if (application) {
        data.jobId = jobId || String(fields.get('jobId'));
        const file = fields.get('resume') as File;
        if (!file || file.size > 10 * 1024 * 1024) throw new Error('Choose a PDF resume up to 10 MB.');
        const body = new FormData(); body.append('file', file);
        data.resume = (await send('/api/public/uploads/resume', { method: 'POST', body })).filename;
      } else { data.enquiryType = enquiryType; if (referenceId) data.referenceId = referenceId; }
      const result = await send(`/api/public/${application ? 'applications' : 'enquiries'}`, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(data) });
      const receivedId = String(result.data.applicationId || result.data.enquiryId);
      setEnquiryId(application ? '' : receivedId); setCopyState('idle');
      setSuccess(`Thank you. Your ${application ? 'application' : 'enquiry'} has been received. Reference: ${application ? receivedId : ''}`); form.reset();
    } catch (error) { setError((error as Error).message); } finally { setBusy(false); }
  }
  if (success) return <div role="status" className="form-success"><SuccessHeading className="heading-subsection">{successTitle}</SuccessHeading><p>{success}{enquiryId && <>{enquiryId}<button type="button" className="ml-2 inline-flex cursor-pointer items-center justify-center rounded p-1 align-middle text-current transition-opacity hover:opacity-70 focus-visible:outline-2 focus-visible:outline-offset-2" onClick={copyEnquiryId} aria-label={copyState === 'copied' ? 'Enquiry ID copied' : 'Copy enquiry ID'} title={copyState === 'copied' ? 'Copied!' : 'Copy enquiry ID'}>{copyState === 'copied' ? <Check size={16} aria-hidden="true" /> : <Copy size={16} aria-hidden="true" />}</button><span className="sr-only">{copyState === 'copied' ? 'Enquiry ID copied to clipboard.' : copyState === 'failed' ? 'Unable to copy. Please select and copy the enquiry ID.' : ''}</span></>}</p><GlassButton type="button" className="site-button" onClick={() => setSuccess('')}>Send another</GlassButton></div>;
  return <form className="public-form grid grid-cols-1 gap-[25px] min-[601px]:grid-cols-2" onSubmit={submit}>{application && !jobId && <label className="text-label text-[#555] flex flex-col gap-2.5">Job opening<select name="jobId" required>{jobs.map(job => <option key={job.id} value={job.id}>{job.title}</option>)}</select></label>}<label className="text-label text-[#555] flex flex-col gap-2.5">Full name<input name="fullName" required maxLength={500} autoComplete="name" /></label>{!application && <label className="text-label text-[#555] flex flex-col gap-2.5">Company name<input name="companyName" maxLength={500} autoComplete="organization" /></label>}<label className="text-label text-[#555] flex flex-col gap-2.5">Email address<input name="email" type="email" required autoComplete="email" /></label><label className="text-label text-[#555] flex flex-col gap-2.5">Mobile number<input name="mobileNumber" type="tel" required pattern="\+?[0-9 ()\-]{7,30}" autoComplete="tel" /></label>{application && <><label className="text-label text-[#555] flex flex-col gap-2.5">Experience<input name="experience" maxLength={500} /></label><label className="text-label text-[#555] flex flex-col gap-2.5">Resume (PDF, up to 10 MB)<input name="resume" type="file" accept="application/pdf" required /></label></>}<label className="full text-label text-[#555] flex flex-col gap-2.5">Message<textarea name="message" required={!application} maxLength={10000} /></label>{error && <p className="full form-error" role="alert">{error}</p>}<GlassButton type="submit" disabled={busy} className="site-button">{busy ? 'Submitting…' : application ? 'Submit application ↗' : 'Send enquiry ↗'}</GlassButton></form>;
}
