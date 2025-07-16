
'use client';

import { forwardRef, useImperativeHandle, useRef } from 'react';
import SignatureCanvas from 'react-signature-canvas';
import { Button } from './ui/button';
import { Eraser } from 'lucide-react';

export type SignaturePadRef = {
  isPadEmpty: () => boolean;
  getSignatureData: () => string;
};

const SignaturePad = forwardRef<SignaturePadRef, {}>((props, ref) => {
  const sigCanvas = useRef<SignatureCanvas>(null);

  useImperativeHandle(ref, () => ({
    isPadEmpty: () => sigCanvas.current?.isEmpty() || false,
    getSignatureData: () => sigCanvas.current?.toDataURL() || '',
  }));

  const clearPad = () => {
    sigCanvas.current?.clear();
  };

  return (
    <div className="relative rounded-lg border">
      <SignatureCanvas
        ref={sigCanvas}
        penColor='black'
        canvasProps={{ className: 'w-full h-[200px] rounded-lg' }}
      />
      <Button
        type="button"
        variant="ghost"
        size="icon"
        onClick={clearPad}
        className="absolute top-2 right-2"
        aria-label="Clear signature"
      >
        <Eraser className="h-4 w-4" />
      </Button>
    </div>
  );
});

SignaturePad.displayName = 'SignaturePad';

export default SignaturePad;


    