
'use client';

import { useState, useEffect } from 'react';
import { useParams } from 'next/navigation';
import Link from 'next/link';
import { Button } from "@/components/ui/button";
import { Card, CardHeader, CardTitle, CardDescription, CardContent, CardFooter } from "@/components/ui/card";
import { ArrowLeft, Loader2, Folder, FolderPlus, Archive, Trash2, Download, Delete, FileText, FolderOpen, Eye } from 'lucide-react';
import { Skeleton } from '@/components/ui/skeleton';
import { useExpenseReports } from '@/contexts/expense-report-context';
import type { ArchivedPdf, Folder as FolderType } from '@/lib/schema';
import { useToast } from '@/hooks/use-toast';
import { useFolders } from '@/contexts/folder-context';
import { FolderDialog } from '@/components/folder-dialog';
import { usePdfArchive } from '@/contexts/pdf-archive-context';
import { safeFormatDate } from '@/lib/utils';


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
                 <Link href={`/expense-report/${pdf.sourceReport.id}`} className="text-sm flex items-center gap-2 text-muted-foreground hover:text-primary transition-colors">
                    <FolderOpen className="h-4 w-4" />
                    Source: {pdf.sourceReport.title}
                </Link>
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


export default function FolderDetailPage() {
  const params = useParams();
  const folderId = params.folderId as string;
  const { pdfs, loading: pdfsLoading } = usePdfArchive();
  const { folders, getFolderById, loading: foldersLoading } = useFolders();
  const [folder, setFolder] = useState<FolderType | null>(null);
  const [isFolderDialogOpen, setIsFolderDialogOpen] = useState(false);

  const loading = pdfsLoading || foldersLoading;

  useEffect(() => {
    if (folderId && !foldersLoading) {
      const foundFolder = getFolderById(folderId);
      if (foundFolder) {
        setFolder(foundFolder);
      }
    }
  }, [folderId, getFolderById, foldersLoading]);

  const pdfsInFolder = pdfs.filter(p => p.folderId === folderId);
  const subfolders = folders.filter(f => f.parentId === folderId);

  if (loading) {
    return (
      <main className="flex-1 p-6 md:p-8">
        <Skeleton className="h-8 w-64 mb-8" />
        <Card>
          <CardHeader><Skeleton className="h-6 w-48" /></CardHeader>
          <CardContent>
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
              {[...Array(3)].map((_, i) => <Skeleton key={i} className="h-64" />)}
            </div>
          </CardContent>
        </Card>
      </main>
    );
  }

  if (!folder) {
    return (
      <main className="flex-1 p-6 md:p-8 flex flex-col items-center justify-center text-center">
        <Folder className="w-16 h-16 text-muted-foreground mb-4" />
        <h1 className="text-2xl font-bold mb-2">Folder Not Found</h1>
        <p className="text-muted-foreground mb-4">The folder you are looking for does not exist.</p>
        <Button asChild>
          <Link href="/expense-report/archive">
            <ArrowLeft className="mr-2 h-4 w-4" />
            Back to Archive
          </Link>
        </Button>
      </main>
    );
  }

  return (
    <>
      <FolderDialog isOpen={isFolderDialogOpen} onClose={() => setIsFolderDialogOpen(false)} parentId={folderId} />
      <main className="flex-1 p-6 md:p-8">
        <div className="flex items-center justify-between gap-4 mb-8">
          <div className="flex items-center gap-4">
            <Button variant="outline" size="icon" asChild>
                <Link href={folder.parentId ? `/expense-report/archive/${folder.parentId}` : "/expense-report/archive"}>
                  <ArrowLeft className="h-4 w-4" />
                  <span className="sr-only">Back</span>
                </Link>
            </Button>
            <h1 className="font-headline text-3xl font-semibold tracking-tight text-primary flex items-center gap-2">
                <Folder className="h-8 w-8" />
                {folder.name}
            </h1>
          </div>
          <Button onClick={() => setIsFolderDialogOpen(true)}>
            <FolderPlus className="mr-2 h-4 w-4" />
            New Folder
          </Button>
        </div>

        <div className="space-y-8">
            {subfolders.length > 0 && (
                <Card>
                    <CardHeader>
                        <CardTitle>Subfolders</CardTitle>
                    </CardHeader>
                    <CardContent>
                        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                            {subfolders.map((subfolder) => (
                                <FolderCard key={subfolder.id} folder={subfolder} />
                            ))}
                        </div>
                    </CardContent>
                </Card>
            )}

            <Card>
              <CardHeader>
                  <div className="flex items-center justify-between">
                    <div>
                      <CardTitle>PDFs in "{folder.name}"</CardTitle>
                      <CardDescription>
                          These PDFs are stored in this folder.
                      </CardDescription>
                    </div>
                  </div>
              </CardHeader>
              <CardContent>
                {pdfsInFolder.length === 0 && subfolders.length === 0 ? (
                  <div className="text-center py-12">
                      <Archive className="mx-auto h-12 w-12 text-muted-foreground" />
                      <h3 className="mt-4 text-lg font-medium">This Folder is Empty</h3>
                      <p className="mt-1 text-sm text-muted-foreground">Save PDFs or create a subfolder.</p>
                  </div>
                ) : pdfsInFolder.length === 0 ? (
                    <div className="text-center py-12">
                         <p className="text-muted-foreground">No PDFs in this folder.</p>
                    </div>
                ) : (
                  <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                    {pdfsInFolder.map((pdf) => (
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
