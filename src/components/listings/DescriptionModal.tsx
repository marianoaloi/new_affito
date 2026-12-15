import { useState } from 'react';
import { useAppDispatch } from '../../app/hooks';
import { useUpdateDescriptionMutation } from '../../features/listings/listingsApi';
import { recordDescriptionUpdate } from '../../features/decisions/decisionsSlice';
import { addToast } from '../../features/ui/uiSlice';
import {
  ModalOverlay,
  ModalBox,
  ModalHeader,
  ModalCloseBtn,
  ModalLabel,
  ModalTextarea,
  ModalActions,
} from './DescriptionModal.styled';

interface DescriptionModalProps {
  listingId: number;
  currentDescription: string;
  onClose: () => void;
}

export default function DescriptionModal({
  listingId,
  currentDescription,
  onClose,
}: DescriptionModalProps) {
  const dispatch = useAppDispatch();
  const [text, setText] = useState(currentDescription);
  const [updateDescription, { isLoading }] = useUpdateDescriptionMutation();

  const isDirty = text !== currentDescription;

  const handleClose = () => {
    if (isDirty && !window.confirm('Modifiche non salvate. Chiudere comunque?')) {
      return;
    }
    onClose();
  };

  const handleSave = async () => {
    try {
      await updateDescription({ id: listingId, description: text }).unwrap();
      dispatch(recordDescriptionUpdate({ id: listingId, description: text }));
      dispatch(addToast({ message: 'Note salvate', type: 'success' }));
      onClose();
    } catch {
      dispatch(addToast({ message: 'Errore nel salvataggio', type: 'error' }));
    }
  };

  return (
    <ModalOverlay onMouseDown={handleClose}>
      <ModalBox onMouseDown={(e) => e.stopPropagation()}>
        <ModalHeader>
          <h3>Note personali</h3>
          <ModalCloseBtn onClick={handleClose} aria-label="Chiudi">
            ×
          </ModalCloseBtn>
        </ModalHeader>
        <ModalLabel htmlFor="description-text">Note personali</ModalLabel>
        <ModalTextarea
          id="description-text"
          value={text}
          onChange={(e) => setText(e.target.value)}
          rows={6}
          disabled={isLoading}
        />
        <ModalActions>
          {/* Annulla is an explicit discard: close without saving and without asking. */}
          <button className="btn btn-secondary" onClick={onClose} disabled={isLoading}>
            Annulla
          </button>
          <button className="btn btn-primary" onClick={() => void handleSave()} disabled={isLoading}>
            {isLoading ? 'Salvataggio…' : 'Salva'}
          </button>
        </ModalActions>
      </ModalBox>
    </ModalOverlay>
  );
}
