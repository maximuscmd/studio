
'use client';

import React, { useState, useMemo } from 'react';
import Link from 'next/link';
import Image from 'next/image';
import { Button } from "@/components/ui/button";
import { Card, CardHeader, CardTitle, CardDescription, CardContent } from "@/components/ui/card";
import { ArrowLeft, History, Search, Building, HardHat, Calendar, User, Eye, ChevronsUpDown, FileText, Paperclip, Clock, Info } from 'lucide-react';
import { useReports } from '@/contexts/report-context';
import { safeFormatDate } from '@/lib/utils';
import { Skeleton } from '@/components/ui/skeleton';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Input } from '@/components/ui/input';
import { Collapsible, CollapsibleContent, CollapsibleTrigger } from '@/components/ui/collapsible';
import { ScrollArea } from '@/components/ui/scroll-area';
import { Separator } from '@/components/ui/separator';

export default function MaintenanceHistoryPage() {
    const { reports, loading } = useReports();
    const [searchQuery, setSearchQuery] = useState('');
    const [openCollapsibles, setOpenCollapsibles] = useState<Record<string, boolean>>({});

    const allWorkEntries = useMemo(() => {
        if (loading) return [];
        return reports.flatMap(report => 
            report.works.map(work => ({
                ...work,
                reportId: report.id,
                reportTitle: report.title,
                clientName: report.clientName,
            }))
        ).sort((a, b) => new Date(b.date).getTime() - new Date(a.date).getTime());
    }, [reports, loading]);

    const filteredWorkEntries = useMemo(() => {
        if (!searchQuery) return allWorkEntries;
        const lowercasedQuery = searchQuery.toLowerCase();
        return allWorkEntries.filter(work => 
            work.clientName?.toLowerCase().includes(lowercasedQuery) ||
            work.machineName?.toLowerCase().includes(lowercasedQuery)
        );
    }, [allWorkEntries, searchQuery]);
    
    const toggleCollapsible = (id: string) => {
        setOpenCollapsibles(prev => ({...prev, [id]: !prev[id]}));
    };

    if (loading) {
        return (
            <main className="flex-1 p-6 md:p-8">
                 <div className="flex items-center gap-4 mb-8">
                    <Skeleton className="h-10 w-10" />
                    <Skeleton className="h-8 w-64" />
                </div>
                <Card>
                    <CardHeader>
                        <Skeleton className="h-6 w-48" />
                        <Skeleton className="h-4 w-72" />
                    </CardHeader>
                    <CardContent>
                        <Skeleton className="h-10 w-full mb-4" />
                        <Skeleton className="h-40 w-full" />
                    </CardContent>
                </Card>
            </main>
        );
    }
    
    return (
        <main className="flex-1 p-6 md:p-8">
            <div className="flex items-center justify-between gap-4 mb-8">
                <div className="flex items-center gap-4">
                    <Link href="/maintenance" passHref>
                        <Button variant="outline" size="icon">
                            <ArrowLeft className="h-4 w-4" />
                            <span className="sr-only">Back</span>
                        </Button>
                    </Link>
                    <h1 className="font-headline text-3xl font-semibold tracking-tight text-primary">Riwayat Perawatan</h1>
                </div>
            </div>
            <Card>
                <CardHeader>
                    <CardTitle>Riwayat Pekerjaan & Kerusakan</CardTitle>
                    <CardDescription>
                       Daftar semua pekerjaan perbaikan dan perawatan yang tercatat di dalam Job Report.
                    </CardDescription>
                </CardHeader>
                <CardContent>
                    <div className="relative mb-6">
                        <Search className="absolute left-2.5 top-2.5 h-4 w-4 text-muted-foreground" />
                        <Input
                        type="text"
                        placeholder="Cari berdasarkan nama klien atau mesin..."
                        className="pl-8 w-full sm:w-96"
                        value={searchQuery}
                        onChange={(e) => setSearchQuery(e.target.value)}
                        />
                    </div>

                    <div className="border rounded-md">
                        <Table>
                            <TableHeader>
                                <TableRow>
                                    <TableHead>Klien</TableHead>
                                    <TableHead>Mesin</TableHead>
                                    <TableHead>Tanggal</TableHead>
                                    <TableHead>Teknisi</TableHead>
                                    <TableHead className="text-right">Aksi</TableHead>
                                </TableRow>
                            </TableHeader>
                            <TableBody>
                                {filteredWorkEntries.length === 0 ? (
                                    <TableRow>
                                        <TableCell colSpan={5} className="h-24 text-center text-muted-foreground">
                                            {searchQuery ? 'Tidak ada riwayat yang cocok.' : 'Tidak ada riwayat perawatan.'}
                                        </TableCell>
                                    </TableRow>
                                ) : (
                                    filteredWorkEntries.map((work, index) => {
                                        const collapsibleId = `${work.reportId}-${index}`;
                                        return (
                                            <React.Fragment key={collapsibleId}>
                                                <TableRow>
                                                    <TableCell className="font-medium flex items-center gap-2"><Building className="h-4 w-4 text-muted-foreground" />{work.clientName}</TableCell>
                                                    <TableCell><HardHat className="h-4 w-4 text-muted-foreground inline mr-2" />{work.machineName || 'N/A'}</TableCell>
                                                    <TableCell><Calendar className="h-4 w-4 text-muted-foreground inline mr-2" />{safeFormatDate(work.date, 'dd MMM yyyy')}</TableCell>
                                                    <TableCell><User className="h-4 w-4 text-muted-foreground inline mr-2" />{work.engineer.firstName}</TableCell>
                                                    <TableCell className="text-right">
                                                        <Collapsible
                                                            open={openCollapsibles[collapsibleId] || false}
                                                            onOpenChange={() => toggleCollapsible(collapsibleId)}
                                                        >
                                                            <CollapsibleTrigger asChild>
                                                                <Button variant="ghost" size="sm">
                                                                    Detail
                                                                    <ChevronsUpDown className="h-4 w-4 ml-2" />
                                                                </Button>
                                                            </CollapsibleTrigger>
                                                        </Collapsible>
                                                    </TableCell>
                                                </TableRow>
                                                <Collapsible
                                                    asChild
                                                    open={openCollapsibles[collapsibleId] || false}
                                                    onOpenChange={() => toggleCollapsible(collapsibleId)}
                                                >
                                                     <TableRow>
                                                        <TableCell colSpan={5} className="p-0 border-none">
                                                             <CollapsibleContent>
                                                                <div className="p-4 bg-muted/50 space-y-4">
                                                                    <div className="flex justify-between items-center">
                                                                        <h4 className="font-semibold">Detail Pekerjaan & Penanganan</h4>
                                                                        <Button asChild variant="outline" size="sm">
                                                                            <Link href={`/report-data/${work.reportId}`}>
                                                                                <FileText className="h-4 w-4 mr-2" />Lihat Laporan Lengkap
                                                                            </Link>
                                                                        </Button>
                                                                    </div>
                                                                    {work.activities.map((activity, actIndex) => (
                                                                        <div key={actIndex} className="p-4 border rounded-md bg-background">
                                                                            <div className="flex justify-between items-center text-sm mb-2">
                                                                                <p className="font-semibold">Aktivitas #{actIndex + 1}</p>
                                                                                <div className="flex items-center gap-2 text-muted-foreground">
                                                                                    <Clock className="h-4 w-4" />
                                                                                    <span>{activity.startTime} - {activity.endTime} ({activity.totalTime})</span>
                                                                                </div>
                                                                            </div>
                                                                            <p className="whitespace-pre-wrap text-sm text-muted-foreground mb-4">{activity.content}</p>
                                                                            {activity.attachments && activity.attachments.length > 0 && (
                                                                                <>
                                                                                <Separator className="my-2"/>
                                                                                <p className="text-sm font-semibold mb-2">Lampiran</p>
                                                                                <div className="flex flex-wrap gap-2">
                                                                                    {activity.attachments.map((att, attIndex) => (
                                                                                        <a key={attIndex} href={att.url} target="_blank" rel="noopener noreferrer" className="relative group">
                                                                                            {att.type.startsWith('image/') ? (
                                                                                                <Image src={att.url} alt={att.name} width={80} height={80} className="rounded-md object-cover border"/>
                                                                                            ) : (
                                                                                                <div className="w-20 h-20 bg-muted flex items-center justify-center rounded-md border">
                                                                                                    <Paperclip className="h-8 w-8 text-muted-foreground"/>
                                                                                                </div>
                                                                                            )}
                                                                                            {att.comment && (
                                                                                                <div className="absolute bottom-0 left-0 right-0 bg-black/50 text-white text-[10px] p-1 text-center opacity-0 group-hover:opacity-100 transition-opacity rounded-b-md">
                                                                                                    {att.comment}
                                                                                                </div>
                                                                                            )}
                                                                                        </a>
                                                                                    ))}
                                                                                </div>
                                                                                </>
                                                                            )}
                                                                        </div>
                                                                    ))}
                                                                </div>
                                                             </CollapsibleContent>
                                                        </TableCell>
                                                    </TableRow>
                                                </Collapsible>
                                            </React.Fragment>
                                        )
                                    })
                                )}
                            </TableBody>
                        </Table>
                    </div>
                </CardContent>
            </Card>
        </main>
    );
}
