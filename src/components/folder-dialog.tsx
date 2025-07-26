
'use client';

import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogFooter,
  DialogClose,
  DialogDescription,
} from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { Form, FormField, FormItem, FormLabel, FormControl, FormMessage } from '@/components/ui/form';
import { useFolders } from '@/contexts/folder-context';
import { useState, useEffect } from 'react';
import { Loader2, Check, ChevronsUpDown } from 'lucide-react';
import { folderSchema } from '@/lib/schema';
import { Popover, PopoverTrigger, PopoverContent } from './ui/popover';
import { Command, CommandInput, CommandEmpty, CommandGroup, CommandItem, CommandList } from './ui/command';
import { useClients } from '@/contexts/client-context';
import { cn } from '@/lib/utils';
import { useToast } from '@/hooks/use-toast';

interface FolderDialogProps {
  isOpen: boolean;
  onClose: () => void;
  parentId?: string | null;
}

type FolderFormValues = z.infer<typeof folderSchema>;

export function FolderDialog({ isOpen, onClose, parentId = null }: FolderDialogProps) {
  const { addFolder, folders } = useFolders();
  const { clients, loading: clientsLoading } = useClients();
  const { toast } = useToast();
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [isPopoverOpen, setIsPopoverOpen] = useState(false);

  const form = useForm<FolderFormValues>({
    resolver: zodResolver(folderSchema),
    defaultValues: {
      name: '',
    },
  });

  useEffect(() => {
    if (!isOpen) {
      form.reset({ name: '' });
    }
  }, [isOpen, form]);

  const onSubmit = async (data: FolderFormValues) => {
    setIsSubmitting(true);
    
    // Check for duplicate folder name in the same directory
    const siblingFolders = folders.filter(f => f.parentId === parentId);
    if (siblingFolders.some(f => f.name.toLowerCase() === data.name.toLowerCase())) {
        toast({
            title: 'Duplicate Folder',
            description: `A folder named "${data.name}" already exists in this location.`,
            variant: 'destructive',
        });
        setIsSubmitting(false);
        return;
    }

    try {
      await addFolder(data.name, parentId);
      form.reset();
      onClose();
    } catch (error) {
      console.error(error);
    } finally {
      setIsSubmitting(false);
    }
  };
  
  const currentFolderCode = form.watch('name');
  const clientsWithCode = clients.filter(c => c.code && c.code.trim() !== '');

  return (
    <Dialog open={isOpen} onOpenChange={onClose}>
      <DialogContent className="max-w-md">
        <DialogHeader>
          <DialogTitle>Create New Folder</DialogTitle>
          <DialogDescription>Select a client code to create a corresponding folder.</DialogDescription>
        </DialogHeader>
        <Form {...form}>
          <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-4">
            <FormField
              control={form.control}
              name="name"
              render={({ field }) => (
                <FormItem className="flex flex-col">
                  <FormLabel>Client Code</FormLabel>
                   <Popover open={isPopoverOpen} onOpenChange={setIsPopoverOpen}>
                      <PopoverTrigger asChild>
                        <FormControl>
                          <Button
                            variant="outline"
                            role="combobox"
                            disabled={clientsLoading}
                            className={cn('w-full justify-between', !field.value && 'text-muted-foreground')}
                          >
                            {field.value
                              ? (clientsWithCode.find((client) => client.code === field.value)?.name || field.value)
                              : 'Select a client...'}
                            <ChevronsUpDown className="ml-2 h-4 w-4 shrink-0 opacity-50" />
                          </Button>
                        </FormControl>
                      </PopoverTrigger>
                      <PopoverContent className="w-[--radix-popover-trigger-width] p-0">
                        <Command>
                          <CommandInput placeholder="Search client..." />
                          <CommandList>
                            <CommandEmpty>No client with a code found.</CommandEmpty>
                            <CommandGroup>
                              {clientsWithCode.map((client) => (
                                <CommandItem
                                  value={client.name}
                                  key={client.id}
                                  onSelect={() => {
                                    form.setValue('name', client.code!);
                                    setIsPopoverOpen(false);
                                  }}
                                >
                                  <Check className={cn('mr-2 h-4 w-4', client.code === field.value ? 'opacity-100' : 'opacity-0')} />
                                  <span>{client.name} <span className="text-muted-foreground">({client.code})</span></span>
                                </CommandItem>
                              ))}
                            </CommandGroup>
                          </CommandList>
                        </Command>
                      </PopoverContent>
                    </Popover>
                  <FormMessage />
                </FormItem>
              )}
            />
            <DialogFooter>
              <DialogClose asChild>
                <Button type="button" variant="secondary">
                  Cancel
                </Button>
              </DialogClose>
              <Button type="submit" disabled={isSubmitting}>
                {isSubmitting && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
                Create Folder
              </Button>
            </DialogFooter>
          </form>
        </Form>
      </DialogContent>
    </Dialog>
  );
}
