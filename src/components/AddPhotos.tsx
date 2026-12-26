import { useEffect, useRef, useState } from 'react';
import Glass from './Glass.tsx';

interface Props {
  onAdd: (files: File[], withAI: boolean) => void;
}

/** The "Add photos" button, whole-page drop target, and the question about using AI. */
export default function AddPhotos({ onAdd }: Props) {
  const input = useRef<HTMLInputElement>(null);
  const dialog = useRef<HTMLDialogElement>(null);
  const [files, setFiles] = useState<File[]>([]);
  const [dragging, setDragging] = useState(false);

  const choose = (list: FileList | null | undefined) => {
    const images = [...(list ?? [])].filter((f) => f.type.startsWith('image/')).slice(0, 10);
    if (images.length === 0) return;
    setFiles(images);
    dialog.current?.showModal();
  };

  const finish = (withAI: boolean) => {
    dialog.current?.close();
    onAdd(files, withAI);
  };

  useEffect(() => {
    const hasFiles = (e: DragEvent) => e.dataTransfer?.types.includes('Files');
    const over = (e: DragEvent) => {
      if (!hasFiles(e)) return;
      e.preventDefault();
      setDragging(true);
    };
    const leave = (e: DragEvent) => {
      if (!e.relatedTarget) setDragging(false);
    };
    const drop = (e: DragEvent) => {
      if (!hasFiles(e)) return;
      e.preventDefault();
      setDragging(false);
      choose(e.dataTransfer?.files);
    };
    window.addEventListener('dragover', over);
    window.addEventListener('dragleave', leave);
    window.addEventListener('drop', drop);
    return () => {
      window.removeEventListener('dragover', over);
      window.removeEventListener('dragleave', leave);
      window.removeEventListener('drop', drop);
    };
  }, []);

  const count = files.length === 1 ? 'this photo' : `these ${files.length} photos`;

  return (
    <>
      <button type="button" className="solid" onClick={() => input.current?.click()}>
        Add photos
      </button>
      <input
        ref={input}
        type="file"
        accept="image/*"
        multiple
        hidden
        onChange={(e) => {
          choose(e.target.files);
          e.target.value = '';
        }}
      />
      {dragging && <div className="drop">Drop photos to add them</div>}

      <dialog ref={dialog} className="ask" aria-labelledby="ask-title">
        <Glass className="ask-pane thick">
          <h2 id="ask-title">Describe {count} with AI?</h2>
          <p>
            Your photos stay in this browser. To write descriptions, a small copy of each one is sent to
            Google Gemini. Google may keep it, and people there may look at it, so don’t include
            anything private.
          </p>
          <p>Without AI, you can still search by colour.</p>
          <div className="ask-actions">
            <button type="button" className="solid" onClick={() => finish(true)}>
              Describe with AI
            </button>
            <button type="button" onClick={() => finish(false)}>
              Add without AI
            </button>
            <button type="button" onClick={() => dialog.current?.close()}>
              Cancel
            </button>
          </div>
        </Glass>
      </dialog>
    </>
  );
}
