import { useState } from 'react';
import { R } from '@/routes';
import { Link } from 'react-router-dom';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from '@/components/ui/alert-dialog';
import { Check, ChevronDown, Cloud, CloudOff, Copy, Download, FilePlus2, Loader2, Pencil, Trash2, Upload } from 'lucide-react';
import { toast } from 'sonner';
import { useResumeStore } from './ResumeStore';
import { printResume } from './PrintRoot';
import { download, fileBase, toDocx, toJson, toLatex, toPlainText } from '@/lib/resume/export';
import { ImportDialog } from './ImportDialog';

export function ResumeSwitcher() {
  const { resumes, active, setActiveId, create, duplicate, remove, update, signedIn } = useResumeStore();
  const [renaming, setRenaming] = useState(false);
  const [name, setName] = useState('');
  const [confirmDelete, setConfirmDelete] = useState(false);

  if (renaming) {
    return (
      <form
        className="flex items-center gap-1"
        onSubmit={(e) => {
          e.preventDefault();
          if (name.trim()) update((r) => void (r.label = name.trim()));
          setRenaming(false);
        }}
      >
        <Input autoFocus value={name} onChange={(e) => setName(e.target.value)} className="h-9 w-48" aria-label="Resume name" />
        <Button size="icon" type="submit" className="h-9 w-9" aria-label="Save name">
          <Check className="h-4 w-4" />
        </Button>
      </form>
    );
  }

  return (
    <>
      <DropdownMenu>
        <DropdownMenuTrigger asChild>
          <Button variant="outline" className="h-9 max-w-[16rem] justify-between gap-2" data-testid="resume-switcher">
            <span className="truncate">{active.label}</span>
            <ChevronDown className="h-4 w-4 shrink-0" />
          </Button>
        </DropdownMenuTrigger>
        <DropdownMenuContent align="start" className="w-64">
          <DropdownMenuLabel>Your resumes</DropdownMenuLabel>
          {resumes.map((r) => (
            <DropdownMenuItem key={r.id} onSelect={() => setActiveId(r.id)}>
              <Check className={`mr-2 h-4 w-4 ${r.id === active.id ? 'opacity-100' : 'opacity-0'}`} />
              <span className="truncate">{r.label}</span>
            </DropdownMenuItem>
          ))}
          <DropdownMenuSeparator />
          <DropdownMenuItem onSelect={() => create()}>
            <FilePlus2 className="mr-2 h-4 w-4" /> New blank resume
          </DropdownMenuItem>
          <DropdownMenuItem onSelect={() => duplicate(active.id)}>
            <Copy className="mr-2 h-4 w-4" /> Duplicate this one
          </DropdownMenuItem>
          <DropdownMenuItem
            onSelect={() => {
              setName(active.label);
              setRenaming(true);
            }}
          >
            <Pencil className="mr-2 h-4 w-4" /> Rename
          </DropdownMenuItem>
          <DropdownMenuItem className="text-destructive" onSelect={() => setConfirmDelete(true)}>
            <Trash2 className="mr-2 h-4 w-4" /> Delete
          </DropdownMenuItem>
        </DropdownMenuContent>
      </DropdownMenu>
      <AlertDialog open={confirmDelete} onOpenChange={setConfirmDelete}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Delete “{active.label}”?</AlertDialogTitle>
            <AlertDialogDescription>This removes it from this device{signedIn ? ' and your account' : ''}. It cannot be undone.</AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Cancel</AlertDialogCancel>
            <AlertDialogAction onClick={() => remove(active.id)}>Delete</AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </>
  );
}

export function DownloadMenu() {
  const { active } = useResumeStore();
  const [busy, setBusy] = useState(false);
  const base = fileBase(active);
  return (
    <DropdownMenu>
      <DropdownMenuTrigger asChild>
        <Button className="h-9" data-testid="download-menu">
          {busy ? <Loader2 className="mr-2 h-4 w-4 animate-spin" /> : <Download className="mr-2 h-4 w-4" />}
          Download
        </Button>
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end" className="w-60">
        <DropdownMenuItem onSelect={() => printResume(active)}>
          <div>
            <div>PDF</div>
            <div className="text-xs text-muted-foreground">Opens print; choose “Save as PDF”</div>
          </div>
        </DropdownMenuItem>
        <DropdownMenuItem
          onSelect={async () => {
            setBusy(true);
            try {
              download(`${base}.docx`, await toDocx(active));
            } catch (e) {
              toast.error('Could not create the Word file', { description: (e as Error).message });
            } finally {
              setBusy(false);
            }
          }}
        >
          Word (.docx)
        </DropdownMenuItem>
        <DropdownMenuItem onSelect={() => download(`${base}.txt`, toPlainText(active))}>Plain text (.txt)</DropdownMenuItem>
        <DropdownMenuItem onSelect={() => download(`${base}.tex`, toLatex(active), 'application/x-tex')}>LaTeX (.tex)</DropdownMenuItem>
        <DropdownMenuSeparator />
        <DropdownMenuItem onSelect={() => download(`${base}.json`, toJson(active), 'application/json')}>
          <div>
            <div>Backup (.json)</div>
            <div className="text-xs text-muted-foreground">Load it back here any time</div>
          </div>
        </DropdownMenuItem>
      </DropdownMenuContent>
    </DropdownMenu>
  );
}

export function ImportButton() {
  const [open, setOpen] = useState(false);
  return (
    <>
      <Button variant="outline" className="h-9" onClick={() => setOpen(true)} data-testid="import-button">
        <Upload className="mr-2 h-4 w-4" /> Import
      </Button>
      <ImportDialog open={open} onOpenChange={setOpen} />
    </>
  );
}

export function SyncBadge() {
  const { sync, signedIn } = useResumeStore();
  if (!signedIn) {
    return (
      <Link to={R.signIn(R.home)} className="flex items-center gap-1 text-xs text-muted-foreground hover:text-primary" title="Saved in this browser only">
        <CloudOff className="h-3.5 w-3.5" /> Saved on this device · <span className="underline">Sign in to keep it</span>
      </Link>
    );
  }
  const label = sync === 'saving' ? 'Saving…' : sync === 'error' ? 'Not saved — retrying' : 'Saved to your account';
  return (
    <span className={`flex items-center gap-1 text-xs ${sync === 'error' ? 'text-destructive' : 'text-muted-foreground'}`} data-testid="sync-state">
      {sync === 'saving' ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <Cloud className="h-3.5 w-3.5" />}
      {label}
    </span>
  );
}
