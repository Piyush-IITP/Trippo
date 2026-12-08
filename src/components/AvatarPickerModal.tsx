'use client';

import { Upload } from 'lucide-react';
import Image from 'next/image';
import * as React from 'react';
import { getDefaultAvatarForName, PRESET_AVATARS } from '@/lib/avatars';
import { Button } from './ui/button';
import { Modal } from './ui/dialog';

interface AvatarPickerModalProps {
  open: boolean;
  onClose: () => void;
  displayName: string;
  currentAvatarData: string | null;
  onSelectPreset: (avatarUrl: string) => void;
  onTriggerFileUpload: () => void;
}

export function AvatarPickerModal({
  open,
  onClose,
  displayName,
  currentAvatarData,
  onSelectPreset,
  onTriggerFileUpload,
}: AvatarPickerModalProps) {
  const currentEffective =
    currentAvatarData || getDefaultAvatarForName(displayName || 'Trippo');

  return (
    <Modal
      open={open}
      onClose={onClose}
      title="Choose Profile Icon"
      description="Select one of the 12 illustrated avatars or upload your own photo from your device."
      maxWidthClass="max-w-md"
    >
      <div className="space-y-5">
        <div className="grid grid-cols-4 gap-3">
          {PRESET_AVATARS.map((src, i) => {
            const selected = currentEffective === src;
            return (
              <button
                key={src}
                type="button"
                onClick={() => onSelectPreset(src)}
                aria-label={`Select avatar ${i + 1}`}
                aria-pressed={selected}
                className={`group relative flex aspect-square items-center justify-center rounded-full p-0.5 transition-all hover:-translate-y-0.5 cursor-pointer ${
                  selected
                    ? 'ring-2 ring-cyan-400 shadow-[0_0_18px_rgba(34,211,238,0.55)]'
                    : 'ring-1 ring-white/20 hover:ring-cyan-300/75'
                }`}
              >
                <Image
                  src={src}
                  alt={`Avatar preset ${i + 1}`}
                  width={96}
                  height={96}
                  className="h-full w-full rounded-full object-cover"
                />
              </button>
            );
          })}
        </div>

        <div className="flex flex-wrap items-center justify-between gap-2.5 border-t border-white/15 pt-4">
          <Button
            type="button"
            onClick={onTriggerFileUpload}
            className="flex-1"
          >
            <Upload className="h-4 w-4 text-cyan-300" />
            Select from File
          </Button>
          <Button type="button" variant="ghost" onClick={onClose}>
            Done
          </Button>
        </div>
      </div>
    </Modal>
  );
}
