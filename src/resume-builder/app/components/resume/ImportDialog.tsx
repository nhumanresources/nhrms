import { useRef, useState } from 'react';
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { Textarea } from '@/components/ui/textarea';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { FileUp, Loader2 } from 'lucide-react';
import { toast } from 'sonner';
import { ACCEPTED_TYPES, extractText } from '@/lib/resume/fileText';
import { parseResume } from '@/lib/resume/ai';
import { normalizeResume, uid } from '@/lib/resume/factory';
import type { Resume } from '@/lib/resume/types';
import { useResumeStore } from './ResumeStore';

interface Props {
  open: boolean;
  onOpenChange: (o: boolean) => void;
}

export function ImportDialog({ open, onOpenChange }: Props) {
  const { add, replaceActive, signedIn, active } = useResumeStore();
  const [busy, setBusy] = useState(false);
  const [paste, setPaste] = useState('');
  const [result, setResult] = useState<{ resume: Resume; via: 'ai' | 'local' | 'json'; source: string } | null>(null);
  const fileRef = useRef<HTMLInputElement>(null);

  const reset = () => {
    setResult(null);
    setPaste('');
    setBusy(false);
  };

  const handleText = async (text: string, source: string) => {
    const { resume, via, note } = await parseResume(text, signedIn);
    if (note) toast.message('Read on this device instead', { description: note });
    setResult({ resume, via, source });
  };

  const onFile = async (file: File) => {
    setBusy(true);
    try {
      const { text, kind } = await extractText(file);
      if (kind === 'json') {
        const data = JSON.parse(text);
        const resume = normalizeResume({ ...(data.resume ?? data), id: uid() });
        setResult({ resume, via: 'json', source: file.name });
      } else {
        await handleText(text, file.name);
      }
    } catch (e) {
      toast.error('Could not read that file', { description: (e as Error).message });
    } finally {
      setBusy(false);
      if (fileRef.current) fileRef.current.value = '';
    }
  };

  const summary = (r: Resume) => {
    const parts = [
      r.basics.name && `name “${r.basics.name}”`,
      r.experience.length && `${r.experience.length} role${r.experience.length > 1 ? 's' : ''}`,
      r.education.length && `${r.education.length} education entr${r.education.length > 1 ? 'ies' : 'y'}`,
      r.skills.reduce((n, g) => n + g.items.length, 0) && `${r.skills.reduce((n, g) => n + g.items.length, 0)} skills`,
      r.projects.length && `${r.projects.length} project${r.projects.length > 1 ? 's' : ''}`,
      r.certifications.length && `${r.certifications.length} certification${r.certifications.length > 1 ? 's' : ''}`,
    ].filter(Boolean);
    return parts.length ? `Found ${parts.join(', ')}.` : 'We could not find much in that text.';
  };

  return (
    <Dialog
      open={open}
      onOpenChange={(o) => {
        if (!o) reset();
        onOpenChange(o);
      }}
    >
      <DialogContent className="sm:max-w-lg">
        <DialogHeader>
          <DialogTitle>Bring in your resume</DialogTitle>
          <DialogDescription>
            PDF, Word (.docx), text, LaTeX or a JSON file saved from here. The file is read in your browser.
            {signedIn ? ' Text is then sent to our AI reader to pick out each section.' : ' Sign in to use the more accurate AI reader.'}
          </DialogDescription>
        </DialogHeader>

        {!result ? (
          <Tabs defaultValue="file">
            <TabsList className="grid w-full grid-cols-2">
              <TabsTrigger value="file">Upload a file</TabsTrigger>
              <TabsTrigger value="paste">Paste text</TabsTrigger>
            </TabsList>
            <TabsContent value="file">
              <label
                className="flex cursor-pointer flex-col items-center justify-center gap-2 rounded-lg border-2 border-dashed p-8 text-center hover:bg-muted/50"
                onDragOver={(e) => e.preventDefault()}
                onDrop={(e) => {
                  e.preventDefault();
                  const f = e.dataTransfer.files?.[0];
                  if (f) void onFile(f);
                }}
              >
                {busy ? <Loader2 className="h-8 w-8 animate-spin text-primary" /> : <FileUp className="h-8 w-8 text-primary" />}
                <span className="text-sm font-medium">{busy ? 'Reading…' : 'Choose a file or drop it here'}</span>
                <span className="text-xs text-muted-foreground">Up to 8 MB</span>
                <input
                  ref={fileRef}
                  type="file"
                  accept={ACCEPTED_TYPES}
                  className="sr-only"
                  data-testid="import-file"
                  disabled={busy}
                  onChange={(e) => {
                    const f = e.target.files?.[0];
                    if (f) void onFile(f);
                  }}
                />
              </label>
            </TabsContent>
            <TabsContent value="paste" className="space-y-2">
              <Textarea rows={10} value={paste} onChange={(e) => setPaste(e.target.value)} placeholder="Paste the text of your resume" data-testid="import-paste" />
              <Button
                className="w-full"
                disabled={busy || paste.trim().length < 20}
                onClick={async () => {
                  setBusy(true);
                  try {
                    await handleText(paste, 'pasted text');
                  } finally {
                    setBusy(false);
                  }
                }}
              >
                {busy && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}Read it
              </Button>
            </TabsContent>
          </Tabs>
        ) : (
          <div className="space-y-2 text-sm" data-testid="import-result">
            <p>{summary(result.resume)}</p>
            <p className="text-muted-foreground">
              {result.via === 'ai'
                ? 'Read with AI. Check each line before you use it.'
                : result.via === 'json'
                  ? 'Loaded from a saved file.'
                  : 'Read on this device. Some lines may land in the wrong place; check each section.'}
            </p>
          </div>
        )}

        {result && (
          <DialogFooter className="gap-2 sm:gap-0">
            <Button variant="outline" onClick={reset}>
              Back
            </Button>
            <Button
              variant="outline"
              onClick={() => {
                replaceActive({ ...result.resume, settings: active.settings });
                toast.success('Your resume was replaced');
                reset();
                onOpenChange(false);
              }}
            >
              Replace “{active.label}”
            </Button>
            <Button
              onClick={() => {
                add({ ...result.resume, label: result.resume.basics.name ? `${result.resume.basics.name} – imported` : 'Imported resume' });
                toast.success('Added as a new resume');
                reset();
                onOpenChange(false);
              }}
            >
              Add as new resume
            </Button>
          </DialogFooter>
        )}
      </DialogContent>
    </Dialog>
  );
}
