
'use client';

import React, { useState, useMemo } from 'react';
import Link from 'next/link';
import Image from 'next/image';
import { Button } from "@/components/ui/button";
import { Card, CardHeader, CardTitle, CardDescription, CardContent } from "@/components/ui/card";
import { Home, Search, Building, HardHat, User, FileText, Paperclip, Clock, ChevronsUpDown } from 'lucide-react';
import { useReports } from '@/contexts/report-context';
import { safeFormatDate } from '@/lib/utils';
import { Skeleton } from '@/components/ui/skeleton';
import { Input } from '@/components/ui/input';
import { Collapsible, CollapsibleContent, CollapsibleTrigger } from '@/components/ui/collapsible';
import { Separator } from '@/components/ui/separator';

export default function MaintenanceHistoryPage() {
    const { reports, loading } = useReports();
    const [searchQuery, setSearchQuery] = useState('');

    const allWorkEntries = useMemo(() => {
        if (loading) return [];
        return reports.flatMap(report => 
            report.works.map((work, workIndex) => ({
                ...work,
                id: `${report.id}-${workIndex}`,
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
            work.machineName?.toLowerCase().includes(lowercasedQuery) ||
            work.engineer.firstName?.toLowerCase().includes(lowercasedQuery)
        );
    }, [allWorkEntries, searchQuery]);
    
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
                        <div className="space-y-4">
                            <Skeleton className="h-16 w-full" />
                            <Skeleton className="h-16 w-full" />
                            <Skeleton className="h-16 w-full" />
                        </div>
                    </CardContent>
                </Card>
            </main>
        );
    }
    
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
                    <h1 className="font-headline text-3xl font-semibold tracking-tight text-primary">History</h1>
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
                        placeholder="Cari berdasarkan klien, mesin, atau engineer..."
                        className="pl-8 w-full sm:w-96"
                        value={searchQuery}
                        onChange={(e) => setSearchQuery(e.target.value)}
                        />
                    </div>
                    <div className="overflow-x-auto">
                        <div className="space-y-1 min-w-[1200px]">
                            {filteredWorkEntries.length === 0 ? (
                                <div className="text-center py-12 text-muted-foreground">
                                    {searchQuery ? 'Tidak ada riwayat yang cocok.' : 'Tidak ada riwayat perawatan.'}
                                </div>
                            ) : (
                                <div className="border rounded-lg">
                                    {/* Header */}
                                    <div className="grid grid-cols-[2fr,1.5fr,1.5fr,3fr,auto] gap-4 font-semibold p-3 bg-muted text-sm text-left items-center rounded-t-lg">
                                        <div className="flex items-center gap-2"><Building className="h-4 w-4" />Perusahaan</div>
                                        <div className="flex items-center gap-2"><HardHat className="h-4 w-4" />Mesin</div>
                                        <div className="flex items-center gap-2"><User className="h-4 w-4" />Engineer</div>
                                        <div className="flex items-center gap-2"><FileText className="h-4 w-4" />Kerusakan</div>
                                        <div className="w-10"></div>
                                    </div>
                                    {filteredWorkEntries.map((work) => (
                                        <Collapsible key={work.id} className="group border-b last:border-b-0 odd:bg-white even:bg-muted/50">
                                            <div className="grid grid-cols-[2fr,1.5fr,1.5fr,3fr,auto] gap-4 text-sm items-start p-3 group-hover:bg-accent/50 transition-colors">
                                                <div className="font-medium text-foreground truncate">{work.clientName}</div>
                                                <div className="truncate">{work.machineName || 'N/A'}</div>
                                                <div className="truncate">{work.engineer.firstName} {work.engineer.lastName}</div>
                                                <div className="text-muted-foreground truncate">{work.activities[0]?.content || 'Tidak ada deskripsi.'}</div>
                                                <CollapsibleTrigger asChild>
                                                    <Button variant="ghost" size="icon" className="h-8 w-8">
                                                        <ChevronsUpDown className="h-4 w-4 shrink-0 text-muted-foreground group-data-[state=open]:rotate-180 transition-transform" />
                                                    </Button>
                                                </CollapsibleTrigger>
                                            </div>
                                            <CollapsibleContent>
                                                <div className="p-4 bg-background">
                                                    <Card className="bg-muted/30">
                                                        <CardHeader className="flex flex-row justify-between items-center">
                                                            <div>
                                                                <CardTitle className="text-lg">Detail Pekerjaan & Penanganan</CardTitle>
                                                                <CardDescription>
                                                                    Pekerjaan pada: {safeFormatDate(work.date, 'PPP')}
                                                                </CardDescription>
                                                            </div>
                                                            <Button asChild variant="outline" size="sm">
                                                                <Link href={`/report-data/${work.reportId}`}>
                                                                    <FileText className="h-4 w-4 mr-2" />Lihat Laporan Lengkap
                                                                </Link>
                                                            </Button>
                                                        </CardHeader>
                                                        <CardContent className="space-y-4">
                                                        {work.activities.map((activity, actIndex) => (
                                                            <div key={actIndex} className="p-4 border rounded-md bg-background">
                                                                <div className="flex justify-between items-center text-sm mb-2">
                                                                    <p className="font-semibold">Aktivitas #{actIndex + 1}</p>
                                                                    <div className="flex items-center gap-2 text-muted-foreground">
                                                                        <Clock className="h-4 w-4" />
                                                                        <span>{activity.startTime} - {activity.endTime} ({activity.totalTime})</span>
                                                                    </div>
                                                                </div>
                                                                <p className="whitespace-pre-wrap text-sm text-foreground/80 mb-4">{activity.content}</p>
                                                                {activity.attachments && activity.attachments.length > 0 && (
                                                                    <>
                                                                    <Separator className="my-2"/>
                                                                    <p className="text-sm font-semibold mb-2">Lampiran</p>
                                                                    <div className="flex flex-wrap gap-2">
                                                                        {activity.attachments.map((att, attIndex) => (
                                                                            <div key={attIndex} className="relative group w-24 flex-shrink-0">
                                                                                <a href={att.url} target="_blank" rel="noopener noreferrer">
                                                                                    {att.type.startsWith('image/') ? (
                                                                                        <Image src={att.url} alt={att.name} width={80} height={80} className="rounded-md object-cover border"/>
                                                                                    ) : (
                                                                                        <div className="w-20 h-20 bg-muted flex items-center justify-center rounded-md border">
                                                                                            <Paperclip className="h-8 w-8 text-muted-foreground"/>
                                                                                        </div>
                                                                                    )}
                                                                                </a>
                                                                                {att.comment && (
                                                                                    <div className="absolute bottom-0 left-0 right-0 bg-black/50 text-white text-[10px] p-1 text-center opacity-0 group-hover:opacity-100 transition-opacity rounded-b-md">
                                                                                        {att.comment}
                                                                                    </div>
                                                                                )}
                                                                            </div>
                                                                        ))}
                                                                    </div>
                                                                    </>
                                                                )}
                                                            </div>
                                                        ))}
                                                        </CardContent>
                                                    </Card>
                                                </div>
                                            </CollapsibleContent>
                                        </Collapsible>
                                    ))}
                                </div>
                            )}
                        </div>
                    </div>
                </CardContent>
            </Card>
        </main>
    );
}
