'use client';

import { useFormStatus } from 'react-dom';
import { useActionState } from 'react';
import { suggestFontsAction } from '@/lib/actions';
import { Input } from '@/components/ui/input';
import { Button } from '@/components/ui/button';
import { useEffect } from 'react';
import { useToast } from '@/hooks/use-toast';
import { Loader2 } from 'lucide-react';

const initialState = {
  message: '',
  fonts: null,
  error: null,
};

function SubmitButton() {
  const { pending } = useFormStatus();
  return (
    <Button type="submit" aria-disabled={pending} disabled={pending} className="w-32">
       {pending && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
      Suggest
    </Button>
  );
}

export function FontSuggester() {
  const [state, formAction] = useActionState(suggestFontsAction, initialState);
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
          placeholder="e.g. elegant, playful"
          required
        />
        <SubmitButton />
      </form>
      {state.fonts && (
        <div className="mt-4 space-y-2">
          <h4 className="font-medium font-headline">Suggested Fonts:</h4>
          <div>
            <p><span className="font-semibold">Header:</span> {state.fonts.headerFont}</p>
            <p><span className="font-semibold">Body:</span> {state.fonts.bodyFont}</p>
          </div>
        </div>
      )}
    </div>
  );
}
