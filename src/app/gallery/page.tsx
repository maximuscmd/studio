
'use client';

import { useRef } from 'react';
import Link from 'next/link';
import Image from 'next/image';
import { Button } from "@/components/ui/button";
import { Card, CardHeader, CardTitle, CardDescription, CardContent } from "@/components/ui/card";
import { Home, Upload } from 'lucide-react';
import { useToast } from '@/hooks/use-toast';

export default function GalleryPage() {
  const fileInputRef = useRef<HTMLInputElement>(null);
  const { toast } = useToast();

  const handleImportClick = () => {
    fileInputRef.current?.click();
  };

  const handleFileChange = (event: React.ChangeEvent<HTMLInputElement>) => {
    const files = event.target.files;
    if (files && files.length > 0) {
      toast({
        title: "Files Selected",
        description: `${files.length} file(s) ready for import. Processing logic to be implemented.`,
      });
      // Here you would typically handle the file upload and processing
      console.log(files);
    }
     // Reset file input to allow selecting the same file again
    if(event.target) {
      event.target.value = '';
    }
  };

  return (
    <main className="flex-1 p-6 md:p-8">
       <div className="flex items-center justify-between gap-4 mb-8">
         <div className="flex items-center gap-4">
            <Link href="/" passHref>
              <Button variant="outline" size="icon">
                <Home className="h-4 w-4" />
                <span className="sr-only">Home</span>
              </Button>
            </Link>
            <h1 className="font-headline text-3xl font-semibold tracking-tight text-primary">General Collection</h1>
         </div>
         <div>
            <input
              type="file"
              ref={fileInputRef}
              onChange={handleFileChange}
              className="hidden"
              multiple
              accept=".pdf,.doc,.docx,.xls,.xlsx,image/*"
            />
            <Button onClick={handleImportClick}>
                <Upload className="mr-2 h-4 w-4" />
                Import Data
            </Button>
         </div>
      </div>

      <Card>
        <CardHeader>
          <CardTitle>General Collection</CardTitle>
          <CardDescription>A collection of memorable moments.</CardDescription>
        </CardHeader>
        <CardContent>
          <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-4">
            <div className="relative aspect-square">
                <Image 
                    src="https://placehold.co/600x600.png"
                    alt="Placeholder image" 
                    fill
                    className="rounded-md object-cover"
                    data-ai-hint="gallery photo"
                />
            </div>
            <div className="relative aspect-square">
                <Image 
                    src="https://placehold.co/600x600.png"
                    alt="Placeholder image" 
                    fill
                    className="rounded-md object-cover"
                    data-ai-hint="company event"
                />
            </div>
             <div className="relative aspect-square">
                <Image 
                    src="https://placehold.co/600x600.png"
                    alt="Placeholder image" 
                    fill
                    className="rounded-md object-cover"
                    data-ai-hint="team picture"
                />
            </div>
             <div className="relative aspect-square">
                <Image 
                    src="https://placehold.co/600x600.png"
                    alt="Placeholder image" 
                    fill
                    className="rounded-md object-cover"
                    data-ai-hint="office workspace"
                />
            </div>
          </div>
        </CardContent>
      </Card>
    </main>
  );
}
