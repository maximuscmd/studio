
'use client';

import { useRef, useState, useEffect } from 'react';
import Link from 'next/link';
import Image from 'next/image';
import { Button } from "@/components/ui/button";
import { Card, CardHeader, CardTitle, CardDescription, CardContent } from "@/components/ui/card";
import { Home, Upload, FileText, FileSpreadsheet, FileCode, FileType2 } from 'lucide-react';
import { useToast } from '@/hooks/use-toast';

interface ImportedFile {
  name: string;
  type: string;
  url: string;
  isImage: boolean;
}

const getFileIcon = (fileType: string): React.ReactNode => {
    if (fileType.startsWith('image/')) {
        return null; // Images will be rendered directly
    }
    if (fileType === 'application/pdf') {
        return <FileType2 className="h-12 w-12 text-destructive" />;
    }
    if (fileType === 'application/vnd.openxmlformats-officedocument.wordprocessingml.document' || fileType === 'application/msword') {
        return <FileCode className="h-12 w-12 text-blue-600" />;
    }
    if (fileType === 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet' || fileType === 'application/vnd.ms-excel') {
        return <FileSpreadsheet className="h-12 w-12 text-green-600" />;
    }
    return <FileText className="h-12 w-12 text-muted-foreground" />;
}

export default function GalleryPage() {
  const fileInputRef = useRef<HTMLInputElement>(null);
  const { toast } = useToast();
  const [importedFiles, setImportedFiles] = useState<ImportedFile[]>([]);

  const handleImportClick = () => {
    fileInputRef.current?.click();
  };

  const handleFileChange = (event: React.ChangeEvent<HTMLInputElement>) => {
    const files = event.target.files;
    if (files && files.length > 0) {
      const newFiles: ImportedFile[] = Array.from(files).map(file => ({
        name: file.name,
        type: file.type,
        url: URL.createObjectURL(file),
        isImage: file.type.startsWith('image/'),
      }));
      setImportedFiles(prevFiles => [...prevFiles, ...newFiles]);

      toast({
        title: "Files Imported",
        description: `${files.length} file(s) have been successfully imported and are now displayed.`,
      });
    }
    if (event.target) {
      event.target.value = '';
    }
  };
  
  // Cleanup object URLs when the component unmounts
  useEffect(() => {
    return () => {
      importedFiles.forEach(file => URL.revokeObjectURL(file.url));
    };
  }, [importedFiles]);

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
              accept="*"
            />
            <Button onClick={handleImportClick}>
                <Upload className="mr-2 h-4 w-4" />
                Import Document
            </Button>
         </div>
      </div>

      <Card>
        <CardHeader>
          <CardTitle>General Collection</CardTitle>
          <CardDescription>A collection of memorable moments and documents.</CardDescription>
        </CardHeader>
        <CardContent>
          {importedFiles.length > 0 ? (
            <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 xl:grid-cols-6 gap-4">
              {importedFiles.map((file, index) => (
                <a 
                    key={index}
                    href={file.url}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="group relative flex flex-col items-center justify-center border rounded-lg p-2 gap-2 text-center aspect-square hover:bg-accent transition-colors"
                >
                  <div className="flex-grow flex items-center justify-center">
                    {file.isImage ? (
                      <Image 
                        src={file.url}
                        alt={file.name} 
                        width={150}
                        height={150}
                        className="max-h-full max-w-full object-contain rounded-md"
                      />
                    ) : (
                      getFileIcon(file.type)
                    )}
                  </div>
                  <p className="text-xs text-muted-foreground w-full truncate" title={file.name}>
                    {file.name}
                  </p>
                </a>
              ))}
            </div>
          ) : (
             <div className="text-center py-12 text-muted-foreground">
                <Upload className="mx-auto h-12 w-12" />
                <p className="mt-4">No documents imported yet.</p>
                <p className="text-sm">Click "Import Document" to add files.</p>
            </div>
          )}
        </CardContent>
      </Card>
    </main>
  );
}
