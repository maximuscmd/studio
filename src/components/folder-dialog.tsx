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
import { Input } from '@/components/ui/input';
import { useFolders } from '@/contexts/folder-context';
import { useState, useEffect } from 'react';
import { Loader2 } from 'lucide-react';
import { folderSchema } from '@/lib/schema';
import { useToast } from '@/hooks/use-toast';

interface FolderDialogProps {
  isOpen: boolean;
  onClose: () => void;
  parentId?: string | null;
}

type FolderFormValues = z.infer<typeof folderSchema>;

export function FolderDialog({ isOpen, onClose, parentId = null }: FolderDialogProps) {
  const { addFolder, folders } = useFolders();
  const { toast } = useToast();
  const [isSubmitting, setIsSubmitting] = useState(false);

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

  return (
    <Dialog open={isOpen} onOpenChange={onClose}>
      <DialogContent className="max-w-md">
        <DialogHeader>
          <DialogTitle>Create New Folder</DialogTitle>
          <DialogDescription>Enter a name for the new folder below.</DialogDescription>
        </DialogHeader>
        <Form {...form}>
          <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-4">
            <FormField
              control={form.control}
              name="name"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Folder Name</FormLabel>
                   <FormControl>
                      <Input placeholder="e.g., Project Invoices" {...field} />
                   </FormControl>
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
