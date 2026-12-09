import { createPortal } from 'react-dom';
import type { Resume } from '@/lib/resume/types';
import { ResumeDocument } from './ResumeDocument';
import { fileBase } from '@/lib/resume/export';

/** Hidden copy of the resume that only shows when printing. */
export function PrintRoot({ resume }: { resume: Resume }) {
  return createPortal(
    <div id="resume-print-root">
      <ResumeDocument resume={resume} print />
    </div>,
    document.body,
  );
}

/** Opens the browser's print dialog with only the resume; "Save as PDF" gives a text-based PDF. */
export function printResume(resume: Resume) {
  const html = document.documentElement;
  const prevTitle = document.title;
  document.title = fileBase(resume); // becomes the suggested PDF file name
  html.classList.add('printing-resume');
  const done = () => {
    html.classList.remove('printing-resume');
    document.title = prevTitle;
    window.removeEventListener('afterprint', done);
  };
  window.addEventListener('afterprint', done);
  // let the class apply before the dialog opens
  setTimeout(() => {
    window.print();
    // Some browsers do not fire afterprint; clean up anyway.
    setTimeout(done, 1000);
  }, 50);
}
