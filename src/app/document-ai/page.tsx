
'use client';

import { useState, useRef, useCallback, useMemo } from 'react';
import Link from 'next/link';
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Home, FileUp, Loader2, FileText, FileSpreadsheet, FileType2, BrainCircuit, AlertTriangle, Eye, List } from 'lucide-react';
import { useToast } from '@/hooks/use-toast';
import * as xlsx from 'xlsx';

import { extractFromPdf } from '@/ai/flows/extract-from-pdf-flow';
import { extractTransactionsFromExcel } from '@/ai/flows/extract-transactions-from-excel-flow';
import { extractFromWord } from '@/ai/flows/extract-from-word-flow';

import type { ExtractTransactionsOutput } from '@/ai/flows/extract-transactions-from-excel-flow';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { Badge } from '@/components/ui/badge';
import { getCategoryName, getCurrencyLabel } from '@/lib/categories';
import { safeFormatDate } from '@/lib/utils';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription, DialogTrigger } from '@/components/ui/dialog';

type Transaction = ExtractTransactionsOutput['transactions'][0];

const fileToDataUri = (file: File): Promise<string> => {
    return new Promise((resolve, reject) => {
        const reader = new FileReader();
        reader.onload = () => resolve(reader.result as string);
        reader.onerror = reject;
        reader.readAsDataURL(file);
    });
};

const getFileIcon = (type: string) => {    
    if (type.includes('pdf')) return <FileText className="h-10 w-10 text-destructive" />;
    if (type.includes('spreadsheet') || type.includes('excel')) return <FileSpreadsheet className="h-10 w-10 text-green-600" />;
    if (type.includes('word')) return <FileType2 className="h-10 w-10 text-blue-600" />;
    return <FileText className="h-10 w-10 text-muted-foreground" />;
}

export default function DocumentAiPage() {
    const fileInputRef = useRef<HTMLInputElement>(null);
    const [isProcessing, setIsProcessing] = useState(false);
    const [extractedData, setExtractedData] = useState<ExtractTransactionsOutput | null>(null);
    const [error, setError] = useState<string | null>(null);
    const [currentFile, setCurrentFile] = useState<File | null>(null);
    const { toast } = useToast();

    const handleFileSelect = () => {
        setExtractedData(null);
        setError(null);
        setCurrentFile(null);
        fileInputRef.current?.click();
    };

    const handleFileChange = async (event: React.ChangeEvent<HTMLInputElement>) => {
        const file = event.target.files?.[0];
        if (!file) return;

        setCurrentFile(file);
        setIsProcessing(true);
        setError(null);
        setExtractedData(null);

        try {
            let result: ExtractTransactionsOutput;
            const fileType = file.type;

            if (fileType.includes('pdf')) {
                const pdfDataUri = await fileToDataUri(file);
                result = await extractFromPdf({ pdfDataUri });
            } else if (fileType.includes('spreadsheet') || fileType.includes('excel') || file.name.endsWith('.xlsx') || file.name.endsWith('.xls')) {
                const data = await file.arrayBuffer();
                const workbook = xlsx.read(data, { type: 'buffer' });
                const sheetName = workbook.SheetNames[0];
                const worksheet = workbook.Sheets[sheetName];
                const json = xlsx.utils.sheet_to_json(worksheet);
                result = await extractTransactionsFromExcel({ excelData: JSON.stringify(json) });
            } else if (fileType.includes('word') || file.name.endsWith('.docx')) {
                const wordDataUri = await fileToDataUri(file);
                result = await extractFromWord({ wordDataUri });
            } else {
                throw new Error(`Unsupported file type: ${fileType}. Please upload a PDF, Excel, or Word document.`);
            }

            setExtractedData(result);
            toast({
                title: "Extraction Successful",
                description: `Found ${result.transactions.length} transactions in the document.`,
            });

        } catch (e: any) {
            console.error("Extraction failed:", e);
            setError(e.message || "An unknown error occurred during processing.");
            toast({
                title: "Extraction Failed",
                description: e.message || "Could not process the uploaded file.",
                variant: "destructive",
            });
        } finally {
            setIsProcessing(false);
            // Reset file input to allow re-uploading the same file
            if (fileInputRef.current) {
                fileInputRef.current.value = "";
            }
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
                    <h1 className="font-headline text-3xl font-semibold tracking-tight text-primary flex items-center gap-2">
                       <BrainCircuit className="h-8 w-8" /> Document AI
                    </h1>
                </div>
            </div>

            <Card>
                <CardHeader>
                    <CardTitle>Automated Data Extraction</CardTitle>
                    <CardDescription>Upload a PDF, Excel, or Word document containing financial transactions, and the AI will attempt to extract them into a structured format.</CardDescription>
                </CardHeader>
                <CardContent className="space-y-6">
                    <input
                        type="file"
                        ref={fileInputRef}
                        className="hidden"
                        onChange={handleFileChange}
                        accept=".pdf,.xlsx,.xls,.doc,.docx,application/pdf,application/vnd.ms-excel,application/vnd.openxmlformats-officedocument.spreadsheetml.sheet,application/msword,application/vnd.openxmlformats-officedocument.wordprocessingml.document"
                    />
                    <div className="border-2 border-dashed border-muted-foreground/30 rounded-lg p-8 flex flex-col items-center justify-center text-center space-y-4">
                        {isProcessing ? (
                            <>
                                <Loader2 className="h-12 w-12 animate-spin text-primary" />
                                <h3 className="text-lg font-semibold">Processing Document...</h3>
                                <p className="text-sm text-muted-foreground">The AI is analyzing your file. This may take a moment.</p>
                            </>
                        ) : (
                            <>
                                <FileUp className="h-12 w-12 text-muted-foreground" />
                                <h3 className="text-lg font-semibold">Upload Your Document</h3>
                                <p className="text-sm text-muted-foreground">Drag and drop your file here or click to select.</p>
                                <Button onClick={handleFileSelect}>
                                    Select File
                                </Button>
                            </>
                        )}
                    </div>

                    {error && (
                        <div className="bg-destructive/10 border border-destructive/20 text-destructive p-4 rounded-lg flex items-start gap-4">
                            <AlertTriangle className="h-5 w-5 mt-0.5" />
                            <div>
                                <h4 className="font-semibold">Processing Error</h4>
                                <p className="text-sm">{error}</p>
                            </div>
                        </div>
                    )}
                    
                    {currentFile && !isProcessing && (
                         <Card className="bg-muted/50">
                            <CardHeader>
                                <div className="flex items-center gap-4">
                                    {getFileIcon(currentFile.type)}
                                    <div>
                                        <CardTitle className="text-lg">{currentFile.name}</CardTitle>
                                        <CardDescription>
                                            Type: {currentFile.type} | Size: {(currentFile.size / 1024).toFixed(2)} KB
                                        </CardDescription>
                                    </div>
                                </div>
                            </CardHeader>
                        </Card>
                    )}

                    {extractedData && extractedData.transactions.length > 0 && (
                        <div>
                            <h3 className="text-xl font-semibold mb-4">Extracted Transactions</h3>
                             <div className="border rounded-lg">
                                <Table>
                                    <TableHeader>
                                        <TableRow>
                                            <TableHead>Title</TableHead>
                                            <TableHead>Date</TableHead>
                                            <TableHead>Amount</TableHead>
                                            <TableHead>Type</TableHead>
                                            <TableHead>Category</TableHead>
                                        </TableRow>
                                    </TableHeader>
                                    <TableBody>
                                        {extractedData.transactions.map((tx, index) => (
                                            <TableRow key={index}>
                                                <TableCell className="font-medium">{tx.title}</TableCell>
                                                <TableCell>{safeFormatDate(tx.date, 'dd MMM yyyy')}</TableCell>
                                                <TableCell>{getCurrencyLabel(tx.currency || 'IDR')} {tx.amount.toLocaleString()}</TableCell>
                                                <TableCell>
                                                    <Badge variant={tx.type === 'credit' ? 'secondary' : 'destructive'} className="capitalize">{tx.type}</Badge>
                                                </TableCell>
                                                <TableCell>{getCategoryName(tx.categoryId)}</TableCell>
                                            </TableRow>
                                        ))}
                                    </TableBody>
                                </Table>
                            </div>
                        </div>
                    )}

                    {extractedData && extractedData.transactions.length === 0 && !error && (
                         <div className="text-center py-12 text-muted-foreground">
                            <List className="mx-auto h-12 w-12" />
                            <h3 className="mt-4 text-lg font-medium">No Transactions Found</h3>
                            <p className="mt-1 text-sm">The AI could not find any transactions in the document.</p>
                        </div>
                    )}
                </CardContent>
            </Card>
        </main>
    );
}
