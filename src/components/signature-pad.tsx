
'use client';

import React, { useRef } from 'react';
import SignatureCanvas from 'react-signature-canvas';
import { Button } from './ui/button';
import { Eraser } from 'lucide-react';
import { cn } from '@/lib/utils';

interface SignaturePadProps {
  value?: string;
  onChange: (dataUrl: string) => void;
  className?: string;
}

const SignaturePad: React.FC<SignaturePadProps> = ({ value, onChange, className }) => {
  const sigPadRef = useRef<SignatureCanvas>(null);

  const handleClear = () => {
    sigPadRef.current?.clear();
    onChange('');
  };

  const handleEnd = () => {
    if (sigPadRef.current) {
      const dataUrl = sigPadRef.current.toDataURL();
      onChange(dataUrl);
    }
  };

  React.useEffect(() => {
    if (value && sigPadRef.current) {
        // Only set if the pad is empty to avoid overwriting user input
        if (sigPadRef.current.isEmpty()) {
             sigPadRef.current.fromDataURL(value);
        }
    }
  }, [value]);

  return (
    <div className={cn("relative", className)}>
      <div className="rounded-md border border-input bg-background relative w-full h-48">
        <SignatureCanvas
          ref={sigPadRef}
          penColor="black"
          canvasProps={{ className: 'w-full h-full' }}
          onEnd={handleEnd}
        />
      </div>
      <Button
        type="button"
        variant="ghost"
        size="sm"
        onClick={handleClear}
        className="absolute top-2 right-2"
      >
        <Eraser className="mr-2 h-4 w-4" />
        Clear
      </Button>
    </div>
  );
};

export default SignaturePad;
