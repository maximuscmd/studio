
'use client';

import { useEffect, useState } from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { Button } from '@/components/ui/button';
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogFooter,
  DialogDescription,
  DialogTrigger,
} from '@/components/ui/dialog';
import { Form, FormField, FormItem, FormLabel, FormControl, FormMessage } from '@/components/ui/form';
import { Input } from '@/components/ui/input';
import { Slider } from '@/components/ui/slider';
import { useBranding, type BrandingSettings } from '@/contexts/branding-context';
import { useToast } from '@/hooks/use-toast';
import { RotateCcw, Check } from 'lucide-react';
import { Command, CommandInput, CommandList, CommandEmpty, CommandGroup, CommandItem } from '@/components/ui/command';
import { cn } from '@/lib/utils';
import { ScrollArea } from './ui/scroll-area';

const brandingSchema = z.object({
  text: z.string().min(1, "Text cannot be empty.").max(20, "Text is too long."),
  color: z.string().regex(/^#[0-9a-fA-F]{6}$/, "Must be a valid hex color code."),
  fontSize: z.number().min(12).max(72),
  fontFamily: z.string(),
});

type BrandingFormValues = z.infer<typeof brandingSchema>;

const fontCategories = {
    'Sans Serif': [
        { name: 'Inter', value: 'Inter' },
        { name: 'Roboto', value: 'Roboto' },
        { name: 'Lato', value: 'Lato' },
        { name: 'Open Sans', value: 'Open Sans' },
        { name: 'Montserrat', value: 'Montserrat' },
        { name: 'Oswald', value: 'Oswald' },
        { name: 'Raleway', value: 'Raleway' },
        { name: 'Poppins', value: 'Poppins' },
        { name: 'Nunito', value: 'Nunito' },
    ],
    'Serif': [
        { name: 'Playfair Display', value: 'Playfair Display' },
        { name: 'Merriweather', value: 'Merriweather' },
        { name: 'Lora', value: 'Lora' },
        { name: 'PT Serif', value: 'PT Serif' },
        { name: 'Cormorant Garamond', value: 'Cormorant Garamond' },
    ],
    'Display': [
        { name: 'Lobster', value: 'Lobster' },
        { name: 'Pacifico', value: 'Pacifico' },
        { name: 'Alfa Slab One', value: 'Alfa Slab One' },
        { name: 'Bebas Neue', value: 'Bebas Neue' },
    ],
    'Handwriting': [
        { name: 'Dancing Script', value: 'Dancing Script' },
        { name: 'Indie Flower', value: 'Indie Flower' },
        { name: 'Caveat', value: 'Caveat' },
    ],
    'Monospace': [
        { name: 'Roboto Mono', value: 'Roboto Mono' },
        { name: 'Space Grotesk', value: 'Space Grotesk' },
        { name: 'Space Mono', value: 'Space Mono' },
        { name: 'Inconsolata', value: 'Inconsolata' },
    ],
};

const allFonts = Object.values(fontCategories).flat();

export function BrandingDialog({ isOpen, onClose }: { isOpen: boolean, onClose: () => void }) {
  const { branding, updateBranding, resetBranding } = useBranding();
  const { toast } = useToast();
  const [isFontDialogOpen, setIsFontDialogOpen] = useState(false);

  const form = useForm<BrandingFormValues>({
    resolver: zodResolver(brandingSchema),
    defaultValues: branding,
  });

  useEffect(() => {
    if (isOpen) {
      form.reset(branding);
    }
  }, [branding, isOpen, form]);

  const onSubmit = (data: BrandingFormValues) => {
    updateBranding(data);
    toast({
      title: 'Branding Updated',
      description: 'Your new branding settings have been saved.',
    });
    onClose();
  };
  
  const watchedValues = form.watch();
  const selectedFont = allFonts.find(f => f.value === watchedValues.fontFamily);

  return (
    <Dialog open={isOpen} onOpenChange={onClose}>
      <DialogContent className="max-w-md">
        <DialogHeader>
          <DialogTitle>Customize Branding</DialogTitle>
          <DialogDescription>
            Change the appearance of your company name across the app.
          </DialogDescription>
        </DialogHeader>
        <Form {...form}>
          <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-6">
            <div className="my-6 flex items-center justify-center rounded-md bg-muted p-8">
              <h1 
                style={{
                  fontSize: `${watchedValues.fontSize || 36}px`,
                  color: watchedValues.color || '#000000',
                  fontFamily: `'${watchedValues.fontFamily}', sans-serif`,
                  transition: 'all 0.2s ease-in-out',
                }}
              >
                {watchedValues.text || 'Text'}
              </h1>
            </div>

            <FormField
              control={form.control}
              name="text"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Text</FormLabel>
                  <FormControl>
                    <Input placeholder="e.g., SOLNA" {...field} />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />
            
            <Dialog open={isFontDialogOpen} onOpenChange={setIsFontDialogOpen}>
              <DialogTrigger asChild>
                <FormItem>
                  <FormLabel>Font</FormLabel>
                  <Button variant="outline" className="w-full justify-start font-normal">
                    {selectedFont ? selectedFont.name : 'Select Font'}
                  </Button>
                </FormItem>
              </DialogTrigger>
              <DialogContent className="h-[60vh] flex flex-col">
                <DialogHeader>
                  <DialogTitle>Select Font</DialogTitle>
                </DialogHeader>
                <Command>
                  <CommandInput placeholder="Search font..." />
                  <ScrollArea className="flex-grow">
                    <CommandList>
                      <CommandEmpty>No font found.</CommandEmpty>
                       {Object.entries(fontCategories).map(([category, fonts]) => (
                         <CommandGroup key={category} heading={category}>
                          {fonts.map((font) => (
                            <CommandItem
                              key={font.value}
                              value={font.name}
                              onSelect={() => {
                                form.setValue('fontFamily', font.value);
                                setIsFontDialogOpen(false);
                              }}
                            >
                              <Check className={cn("mr-2 h-4 w-4", watchedValues.fontFamily === font.value ? "opacity-100" : "opacity-0")} />
                               <span style={{fontFamily: `'${font.value}', sans-serif`}}>{font.name}</span>
                            </CommandItem>
                          ))}
                        </CommandGroup>
                       ))}
                    </CommandList>
                  </ScrollArea>
                </Command>
              </DialogContent>
            </Dialog>

            <div className="grid grid-cols-2 gap-4">
                <FormField
                control={form.control}
                name="color"
                render={({ field }) => (
                    <FormItem>
                    <FormLabel>Color</FormLabel>
                    <FormControl>
                        <div className="relative">
                        <Input type="text" placeholder="#2563eb" {...field} className="pr-10" />
                        <Input 
                            type="color" 
                            className="absolute right-1 top-1/2 -translate-y-1/2 h-8 w-8 p-1 bg-transparent border-none cursor-pointer"
                            value={field.value}
                            onChange={(e) => field.onChange(e.target.value)}
                        />
                        </div>
                    </FormControl>
                    <FormMessage />
                    </FormItem>
                )}
                />

                <FormField
                control={form.control}
                name="fontSize"
                render={({ field }) => (
                    <FormItem>
                    <FormLabel>Font Size: {field.value}px</FormLabel>
                    <FormControl>
                        <Slider
                        min={12}
                        max={72}
                        step={1}
                        value={[field.value]}
                        onValueChange={(value) => field.onChange(value[0])}
                        />
                    </FormControl>
                    <FormMessage />
                    </FormItem>
                )}
                />
            </div>
            
            <DialogFooter className="sm:justify-between pt-4">
                <Button type="button" variant="ghost" onClick={resetBranding}>
                    <RotateCcw className="mr-2 h-4 w-4" /> Reset to Default
                </Button>
                <div className="flex gap-2">
                    <Button type="button" variant="secondary" onClick={onClose}>
                        Cancel
                    </Button>
                    <Button type="submit">Save Changes</Button>
                </div>
            </DialogFooter>
          </form>
        </Form>
      </DialogContent>
    </Dialog>
  );
}
