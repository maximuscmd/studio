
'use client';

import { useState } from 'react';
import Link from 'next/link';
import { Button } from "@/components/ui/button";
import { Card, CardHeader, CardTitle, CardDescription, CardContent, CardFooter } from "@/components/ui/card";
import { ArrowLeft, Archive, FolderPlus, Folder, Trash2, Loader2, Download, Eye, FileText, FolderOpen, Delete } from 'lucide-react';
import { Skeleton } from '@/components/ui/skeleton';
import type { Folder as FolderType, ArchivedPdf } from '@/lib/schema';
import { useToast } from '@/hooks/use-toast';
import { useFolders } from '@/contexts/folder-context';
import { FolderDialog } from '@/components/folder-dialog';
import { usePdfArchive } from '@/contexts/pdf-archive-context';
import { safeFormatDate } from '@/lib/utils';
import { MoveToFolderDialog } from '@/components/move-to-folder-dialog';


const FolderCard = ({ folder }: { folder: FolderType }) => {
  const { deleteFolder } = useFolders();
  const { pdfs } = usePdfArchive();
  const { toast } = useToast();
  const [isDeleting, setIsDeleting] = useState(false);

  const pdfCount = pdfs.filter(p => p.folderId === folder.id).length;

  const handleDelete = async (e: React.MouseEvent) => {
    e.stopPropagation(); 
    e.preventDefault();
    if (confirm(`Are you sure you want to delete the folder "${folder.name}"? PDFs inside will not be deleted.`)) {
      setIsDeleting(true);
      try {
        await deleteFolder(folder.id);
        toast({ title: 'Folder Deleted', description: `Folder "${folder.name}" has been successfully deleted.` });
      } catch (error) {
        console.error("Error deleting folder: ", error);
        toast({ title: 'Error', description: 'Failed to delete folder.', variant: 'destructive' });
      } finally {
        setIsDeleting(false);
      }
    }
  };

  return (
    <Card className="flex flex-col relative hover:shadow-lg transition-shadow">
      <Link href={`/expense-report/archive/${folder.id}`} className="flex flex-col flex-grow cursor-pointer">
        <CardHeader className="flex-row items-center gap-4 space-y-0">
          <Folder className="w-8 h-8 text-primary" />
          <CardTitle>{folder.name}</CardTitle>
        </CardHeader>
        <CardContent className="flex-grow">
          <p className="text-sm text-muted-foreground">{pdfCount} PDF(s)</p>
        </CardContent>
      </Link>
      <CardFooter className="flex justify-end !p-3 !pt-0 mt-4">
        <Button variant="ghost" size="icon" className="text-muted-foreground hover:text-destructive" onClick={handleDelete} disabled={isDeleting}>
          {isDeleting ? <Loader2 className="h-4 w-4 animate-spin" /> : <Trash2 className="h-4 w-4" />}
        </Button>
      </CardFooter>
    </Card>
  );
};

const PdfCard = ({ pdf }: { pdf: ArchivedPdf }) => {
    const { deletePdf } = usePdfArchive();
    const { toast } = useToast();
    const [isDeleting, setIsDeleting] = useState(false);

    const handleDelete = async () => {
        if (confirm(`Are you sure you want to delete the PDF "${pdf.name}"?`)) {
            setIsDeleting(true);
            try {
                await deletePdf(pdf.id);
                toast({ title: "PDF Deleted" });
            } catch (error) {
                toast({ title: "Error", description: "Failed to delete PDF.", variant: "destructive" });
            } finally {
                setIsDeleting(false);
            }
        }
    };
    
    return (
        <Card className="flex flex-col group">
            <CardHeader>
                <div className="flex items-start gap-2">
                    <FileText className="h-6 w-6 text-muted-foreground mt-1" />
                    <div className="flex-1">
                        <CardTitle className="text-base break-words">{pdf.name}</CardTitle>
                        <CardDescription>Saved: {safeFormatDate(pdf.createdAt)}</CardDescription>
                    </div>
                </div>
            </CardHeader>
            <CardContent className="flex-grow">
                 {pdf.sourceReport ? (
                    <Link href={`/expense-report/${pdf.sourceReport.id}`} className="text-sm flex items-center gap-2 text-muted-foreground hover:text-primary transition-colors">
                        <FolderOpen className="h-4 w-4" />
                        Source: {pdf.sourceReport.title}
                    </Link>
                 ) : (
                    <span className="text-sm flex items-center gap-2 text-muted-foreground italic">No source report linked</span>
                 )}
            </CardContent>
            <CardFooter className="flex justify-end gap-2">
                <Button variant="secondary" size="sm" asChild>
                  <a href={pdf.dataUrl} target="_blank" rel="noopener noreferrer">
                    <Eye className="mr-2 h-4 w-4" /> Preview
                  </a>
                </Button>
                <Button variant="outline" size="sm" asChild>
                  <a href={pdf.dataUrl} download={pdf.name}>
                    <Download className="mr-2 h-4 w-4" /> Download
                  </a>
                </Button>
                <Button variant="destructive" size="sm" onClick={handleDelete} disabled={isDeleting}>
                  {isDeleting ? <Loader2 className="mr-2 h-4 w-4 animate-spin" /> : <Delete className="mr-2 h-4 w-4" />}
                  Delete
                </Button>
            </CardFooter>
        </Card>
    );
};


export default function ExpensePdfArchivePage() {
  const { pdfs, loading: pdfsLoading } = usePdfArchive();
  const { folders, loading: foldersLoading } = useFolders();
  const [isFolderDialogOpen, setIsFolderDialogOpen] = useState(false);
  
  const loading = pdfsLoading || foldersLoading;

  const renderLoadingSkeleton = () => (
    <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
      {[...Array(6)].map((_, i) => (
        <Card key={i}>
          <CardHeader>
            <Skeleton className="h-6 w-3/4" />
            <Skeleton className="h-4 w-1/2" />
          </CardHeader>
          <CardContent className="space-y-2">
            <Skeleton className="h-4 w-full" />
            <Skeleton className="h-4 w-5/6" />
          </CardContent>
           <CardFooter>
             <Skeleton className="h-8 w-full" />
          </CardFooter>
        </Card>
      ))}
    </div>
  );
  
  const pdfsNotInFolders = pdfs.filter(p => !p.folderId);
  const rootFolders = folders.filter(f => !f.parentId);

  return (
    <>
    <FolderDialog isOpen={isFolderDialogOpen} onClose={() => setIsFolderDialogOpen(false)} />
    <main className="flex-1 p-6 md:p-8">
       <div className="flex items-center justify-between gap-4 mb-8">
         <div className="flex items-center gap-4">
            <Button variant="outline" size="icon" asChild>
                <Link href="/expense-report">
                  <ArrowLeft className="h-4 w-4" />
                  <span className="sr-only">Back to Expense Report</span>
                </Link>
            </Button>
            <h1 className="font-headline text-3xl font-semibold tracking-tight text-primary">Expense PDF Archive</h1>
         </div>
         <Button onClick={() => setIsFolderDialogOpen(true)}>
            <FolderPlus className="mr-2 h-4 w-4" />
            New Folder
         </Button>
      </div>
      
      <div className="space-y-8">
        <Card>
          <CardHeader>
              <CardTitle>Folders</CardTitle>
              <CardDescription>Organize your archived PDFs into folders.</CardDescription>
          </CardHeader>
          <CardContent>
            {loading && folders.length === 0 ? (
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                {[...Array(3)].map((_, i) => (
                  <Card key={i}>
                    <CardHeader className="flex-row items-center gap-4 space-y-0">
                      <Skeleton className="h-8 w-8 rounded-md" />
                      <Skeleton className="h-6 w-3/4" />
                    </CardHeader>
                    <CardContent>
                      <Skeleton className="h-4 w-1/2" />
                    </CardContent>
                  </Card>
                ))}
              </div>
            ) : rootFolders.length === 0 ? (
              <div className="text-center py-12">
                  <Folder className="mx-auto h-12 w-12 text-muted-foreground" />
                  <h3 className="mt-4 text-lg font-medium">No Folders Created</h3>
                  <p className="mt-1 text-sm text-muted-foreground">Click "New Folder" to get started.</p>
              </div>
            ) : (
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                {rootFolders.map((folder) => (
                    <FolderCard key={folder.id} folder={folder} />
                ))}
              </div>
            )}
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <div className="flex items-center justify-between">
              <div>
                <CardTitle>Unfiled PDFs</CardTitle>
                <CardDescription>These PDFs are archived and not in any folder.</CardDescription>
              </div>
            </div>
          </CardHeader>
          <CardContent>
            {loading && pdfs.length === 0 ? (
              renderLoadingSkeleton()
            ) : pdfsNotInFolders.length === 0 ? (
              <div className="text-center py-12">
                  <Archive className="mx-auto h-12 w-12 text-muted-foreground" />
                  <h3 className="mt-4 text-lg font-medium">No Unfiled PDFs</h3>
                  <p className="mt-1 text-sm text-muted-foreground">All archived PDFs are in folders, or the archive is empty.</p>
              </div>
            ) : (
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                {pdfsNotInFolders.map((pdf) => (
                    <PdfCard key={pdf.id} pdf={pdf} />
                ))}
              </div>
            )}
          </CardContent>
        </Card>
      </div>
    </main>
    </>
  );
}
