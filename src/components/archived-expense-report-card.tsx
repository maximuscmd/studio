
'use client';

import { useState } from 'react';
import Link from 'next/link';
import { Button } from "@/components/ui/button";
import { Card, CardHeader, CardTitle, CardDescription, CardContent, CardFooter } from "@/components/ui/card";
import { Eye, Trash2, Loader2, RotateCw } from 'lucide-react';
import { Checkbox } from '@/components/ui/checkbox';
import type { ExpenseReport } from '@/lib/schema';
import { useExpenseReports } from '@/contexts/expense-report-context';
import { useToast } from '@/hooks/use-toast';
import { Badge } from '@/components/ui/badge';
import { formatCurrency } from '@/lib/utils';

export const ArchivedExpenseReportCard = ({ report, isSelected, onSelectionChange }: { report: ExpenseReport; isSelected: boolean; onSelectionChange: (id: string, checked: boolean) => void; }) => {
    const { deleteReport, setReportArchived } = useExpenseReports();
    const { toast } = useToast();
    const [isDeleting, setIsDeleting] = useState(false);
    const [isRestoring, setIsRestoring] = useState(false);
    
    const handleDelete = async () => {
      if (confirm(`Are you sure you want to permanently delete this report: "${report.title}"? This action cannot be undone.`)) {
        setIsDeleting(true);
        try {
          await deleteReport(report.id);
          toast({ title: 'Report Deleted', description: `Report for "${report.title}" has been permanently deleted.` });
        } catch (error) {
           console.error("Error deleting report: ", error);
           toast({ title: 'Error', description: 'Failed to delete report.', variant: 'destructive' });
        }
      }
    };
    
    const handleRestore = async () => {
        setIsRestoring(true);
        try {
          await setReportArchived(report.id, false);
          toast({ title: 'Report Restored', description: `Report "${report.title}" has been restored.` });
        } catch (error) {
           console.error("Error restoring report: ", error);
           toast({ title: 'Error', description: 'Failed to restore report.', variant: 'destructive' });
        }
    }
    
    const balance = report.transactions.reduce((acc, tx) => acc + (tx.type === 'credit' ? tx.amount : -tx.amount), 0);
    const currency = report.transactions.length > 0 ? report.transactions[0].currency : 'IDR';

    return (
        <Card className={`flex flex-col relative bg-muted/40 hover:bg-muted/60 transition-colors ${isSelected ? 'ring-2 ring-primary' : ''}`}>
          <div className="absolute top-3 left-3 z-10">
            <Checkbox
              checked={isSelected}
              onCheckedChange={(checked) => onSelectionChange(report.id, !!checked)}
              aria-label={`Select report ${report.title}`}
              className="bg-background"
            />
          </div>
          <CardHeader className="pt-8">
            <Link href={`/expense-report/${report.id}`} className="hover:underline">
              <CardTitle>{report.title || 'Report'}</CardTitle>
            </Link>
            {report.reportId && <CardDescription>Report Code: {report.reportId}</CardDescription>}
          </CardHeader>
           <CardContent className="flex-grow space-y-4 text-sm">
             <div className="flex justify-between items-center pt-2 border-t">
                <span className="font-semibold">Balance</span>
                <Badge variant={balance >= 0 ? 'secondary' : 'destructive'} className="text-base font-bold">
                    {formatCurrency(balance, currency)}
                </Badge>
            </div>
          </CardContent>
           <CardFooter className="flex flex-wrap justify-end gap-2 !p-3 !pt-0 mt-4">
              <Button variant="outline" size="icon" asChild>
                <Link href={`/expense-report/${report.id}`}>
                    <Eye className="h-4 w-4" />
                    <span className="sr-only">Preview</span>
                </Link>
              </Button>
              <Button variant="secondary" size="icon" onClick={handleRestore} disabled={isRestoring}>
                 {isRestoring ? <Loader2 className="h-4 w-4 animate-spin" /> : <RotateCw className="h-4 w-4" />}
                 <span className="sr-only">Restore</span>
              </Button>
              <Button variant="destructive" size="icon" onClick={handleDelete} disabled={isDeleting}>
                {isDeleting ? <Loader2 className="h-4 w-4 animate-spin" /> : <Trash2 className="h-4 w-4" />}
                <span className="sr-only">Delete</span>
              </Button>
           </CardFooter>
        </Card>
    );
}
