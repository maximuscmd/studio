'use client';

import { useFormStatus } from 'react-dom';
import { useActionState } from 'react';
import { generateColorPaletteAction } from '@/lib/actions';
import { Input } from '@/components/ui/input';
import { Button } from '@/components/ui/button';
import { useEffect } from 'react';
import { useToast } from '@/hooks/use-toast';
import { Loader2 } from 'lucide-react';

const initialState = {
  message: '',
  colors: null,
  error: null,
};

function SubmitButton() {
  const { pending } = useFormStatus();
  return (
    <Button type="submit" aria-disabled={pending} disabled={pending} className="w-32">
       {pending ? <Loader2 className="mr-2 h-4 w-4 animate-spin" /> : null}
      Generate
    </Button>
  );
}

export function ColorPaletteGenerator() {
  const [state, formAction] = useActionState(generateColorPaletteAction, initialState);
  const { toast } = useToast();

  useEffect(() => {
    if (state.error) {
      toast({
        title: 'Error',
        description: state.error,
        variant: 'destructive',
      });
    }
  }, [state, toast]);

  return (
    <div className="space-y-4">
      <form action={formAction} className="flex gap-2">
        <Input
          id="theme"
          name="theme"
          type="text"
          placeholder="e.g. futuristic, modern"
          required
          defaultValue="technical and futuristic"
        />
        <SubmitButton />
      </form>

      {state.colors && (
        <div className="mt-4 space-y-2">
            <h4 className="font-medium font-headline">Generated Palette:</h4>
            <div className="grid grid-cols-3 sm:grid-cols-5 gap-2">
                {Object.entries(state.colors).map(([name, color]) => (
                    <div key={name} className="flex flex-col items-center gap-1 text-center">
                        <div
                            className="w-full h-16 rounded-md border border-border"
                            style={{ backgroundColor: color as string }}
                        ></div>
                        <p className="text-xs text-muted-foreground capitalize">{name.replace(/([A-Z])/g, ' $1').trim()}</p>
                        <p className="text-xs font-mono">{color as string}</p>
                    </div>
                ))}
            </div>
        </div>
      )}
    </div>
  );
}
